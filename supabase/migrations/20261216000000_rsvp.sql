-- The RSVP: src/lib/rsvp/supabase.ts calls the two functions at the end of this file
-- (`rsvp_lookup`, `rsvp_submit`), and nothing else.
--
-- Security, in short:
-- - The tables live in `private`, which the API does not expose, with row-level security on and
--   no policies: `anon` cannot read or write them directly.
-- - `anon` may execute exactly the two functions. They take typed arguments and run fixed
--   statements: there is no query text to inject into.
-- - Every reply is checked again here by the rules of src/lib/rsvp/validate.ts (keep the two in
--   step), wrong codes are limited per client, and replies stop at the deadline.
-- - Invitations are found only by their code: 8 characters, about 10^12 of them. No real
--   invitation belongs in this file: the repository is public. Add them from the dashboard.
--
-- Day to day, from the Supabase dashboard's SQL editor:
--   add an invitation:     select private.add_party('The Santos Family', array['Ana Santos', 'Ben Santos'], false);
--                          (returns the invitation's code; `true` at the end allows a plus-one)
--   the guest list:        select * from private.rsvp_guest_list;    -- one row per person, export as CSV
--   by invitation:         select * from private.rsvp_invitations;
--   a note for logistics:  update private.parties set notes = '…' where code = '…';
--   a reply given by phone: update private.guests set attending = true, meal = 'fish' where party_code = '…' and name = '…';
--   move the deadline:     update private.settings set rsvp_deadline = '2027-05-31 23:59:59+08';

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- One row of settings. Keep the deadline, the meal ids and the dietary ids in step with
-- `wedding.rsvp` in src/content/wedding.ts: the database only accepts what is listed here.
create table if not exists private.settings (
  id boolean primary key default true check (id),
  rsvp_deadline timestamptz not null,
  -- null: there is no meal question
  meals text[],
  dietary text[] not null,
  -- wrong codes one client may try in an hour, and replies one client may send in an hour
  miss_per_hour int not null default 10 check (miss_per_hour > 0),
  submit_per_hour int not null default 30 check (submit_per_hour > 0)
);
alter table private.settings enable row level security;
insert into private.settings (id, rsvp_deadline, meals, dietary) values (
  true,
  '2027-05-31T23:59:59+08:00',
  array['meat', 'fish', 'vegetarian'],
  array['vegetarian', 'vegan', 'gluten-free', 'dairy-free', 'nut-allergy', 'shellfish-allergy']
) on conflict (id) do nothing;

-- One invitation, found by the code printed on it.
create table if not exists private.parties (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  -- how the invitation is addressed, e.g. "The Santos Family"
  label text not null check (char_length(label) between 1 and 120),
  plus_one_allowed boolean not null default false,
  -- the couple's own notes for logistics; guests never see them
  notes text,
  -- a test invitation: left out of the home page's guest line, marked in the exports
  is_test boolean not null default false,
  created_at timestamptz not null default now()
);
alter table private.parties enable row level security;

-- Everyone an invitation includes, with their answer once they have replied
-- (`attending` is null until then).
create table if not exists private.guests (
  id uuid primary key default gen_random_uuid(),
  party_code text not null references private.parties (code) on update cascade on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  position int not null default 0,
  attending boolean,
  meal text,
  dietary text[] not null default '{}',
  dietary_note text not null default '' check (char_length(dietary_note) <= 200)
);
alter table private.guests enable row level security;
create index if not exists guests_party on private.guests (party_code, position);

-- The rest of an invitation's reply. A row here means the invitation has replied.
create table if not exists private.replies (
  party_code text primary key references private.parties (code) on update cascade on delete cascade,
  plus_one_name text check (char_length(plus_one_name) between 1 and 80),
  plus_one_meal text,
  plus_one_dietary text[] not null default '{}',
  song text not null default '' check (char_length(song) <= 120),
  message text not null default '' check (char_length(message) <= 1000),
  email text not null default '' check (char_length(email) <= 254),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table private.replies enable row level security;

-- What each client did lately, for the rate limits. `client` is a hash of the address, not
-- the address. Scopes: 'miss' (a wrong code), 'submit' (a reply sent).
create table if not exists private.hits (
  scope text not null,
  client text not null,
  at timestamptz not null default now()
);
alter table private.hits enable row level security;
create index if not exists hits_scope_client_at on private.hits (scope, client, at);
create index if not exists hits_at on private.hits (at);

-- The caller, as a hash of its address.
create or replace function private.client_hash() returns text
language sql stable set search_path = '' as $$
  select md5('client:' || coalesce(
    nullif(btrim(h.headers ->> 'cf-connecting-ip'), ''),
    nullif(btrim(split_part(h.headers ->> 'x-forwarded-for', ',', 1)), ''),
    'unknown'))
  from (select nullif(current_setting('request.headers', true), '')::json as headers) h
$$;

create or replace function private.hits_in_hour(p_scope text, p_client text) returns int
language sql stable set search_path = '' as $$
  select count(*)::int from private.hits
  where scope = p_scope and client = p_client and at > now() - interval '1 hour'
$$;

create or replace function private.hit(p_scope text, p_client text) returns void
language sql volatile set search_path = '' as $$
  insert into private.hits (scope, client) values (p_scope, p_client);
  delete from private.hits where at < now() - interval '1 day';
$$;

-- What a guest typed, as the code it means (capitals, no spaces or dashes), or null when it
-- cannot be a code. The same as normalizeCode and CODE_PATTERN in src/lib/rsvp/types.ts.
create or replace function private.clean_code(p_code text) returns text
language sql immutable set search_path = '' as $$
  select case when t.c ~ '^[A-HJ-NP-Z2-9]{8}$' then t.c end
  from (select regexp_replace(upper(left(coalesce(p_code, ''), 64)), '[^A-Z0-9]', '', 'g') as c) t
$$;

-- Answers "no" without undoing what the request has written so far (a raised error would
-- also undo the count of wrong codes). The site reads `message`, as it does from an error.
create or replace function private.refuse(p_message text) returns jsonb
language plpgsql volatile set search_path = '' as $$
begin
  perform set_config('response.status', '400', true);
  return jsonb_build_object('code', 'P0001', 'message', p_message, 'details', null, 'hint', null);
end
$$;

-- A new invitation code: 8 characters from an alphabet with no look-alikes (no I, O, 0 or 1).
create or replace function private.new_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_code text;
begin
  loop
    v_bytes := extensions.gen_random_bytes(8);
    v_code := '';
    for i in 0..7 loop
      v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, i) & 31) + 1, 1);
    end loop;
    exit when not exists (select 1 from private.parties where code = v_code);
  end loop;
  return v_code;
end
$$;

-- Adds an invitation and returns its code. For the dashboard's SQL editor only.
create or replace function private.add_party(p_label text, p_guests text[], p_plus_one boolean default false) returns text
language plpgsql volatile set search_path = '' as $$
declare
  v_code text := private.new_code();
begin
  if coalesce(cardinality(p_guests), 0) = 0 then
    raise exception 'An invitation needs at least one guest.';
  end if;
  insert into private.parties (code, label, plus_one_allowed) values (v_code, btrim(p_label), coalesce(p_plus_one, false));
  insert into private.guests (party_code, name, position)
  select v_code, btrim(g.name), g.position::int from unnest(p_guests) with ordinality as g (name, position);
  return v_code;
end
$$;

-- An invitation's reply as the site reads it (SavedReply in src/lib/rsvp/types.ts), or null.
create or replace function private.rsvp_reply(p_code text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'guests', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'guestId', g.id::text,
        'attending', coalesce(g.attending, false),
        'meal', g.meal,
        'dietary', to_jsonb(g.dietary),
        'dietaryNote', g.dietary_note
      ) order by g.position, g.id), '[]'::jsonb)
      from private.guests g where g.party_code = r.party_code
    ),
    'plusOne', case when r.plus_one_name is null then null else jsonb_build_object(
      'name', r.plus_one_name, 'meal', r.plus_one_meal, 'dietary', to_jsonb(r.plus_one_dietary)
    ) end,
    'song', r.song,
    'message', r.message,
    'email', r.email,
    'updatedAt', to_char(r.updated_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  )
  from private.replies r where r.party_code = p_code
$$;

-- The invitation for a code and the reply already sent for it; null when no invitation has it.
create or replace function public.rsvp_lookup(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_code text := private.clean_code(p_code);
  v_client text := private.client_hash();
  v_set private.settings;
  v_party private.parties;
begin
  select * into strict v_set from private.settings;
  if private.hits_in_hour('miss', v_client) >= v_set.miss_per_hour then
    raise exception using message = 'rsvp:throttled Too many tries. Please wait a while, then try again.';
  end if;
  select * into v_party from private.parties where code = v_code;
  if not found then
    perform private.hit('miss', v_client);
    return null;
  end if;
  return jsonb_build_object(
    'party', jsonb_build_object(
      'code', v_party.code,
      'label', v_party.label,
      'guests', (
        select coalesce(jsonb_agg(jsonb_build_object('id', g.id::text, 'name', g.name) order by g.position, g.id), '[]'::jsonb)
        from private.guests g where g.party_code = v_party.code
      ),
      'plusOneAllowed', v_party.plus_one_allowed
    ),
    'reply', private.rsvp_reply(v_party.code)
  );
end
$$;

-- Saves the reply for a code, replacing an earlier one, and returns what was saved.
create or replace function public.rsvp_submit(p_code text, p_reply jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_code text := private.clean_code(p_code);
  v_client text := private.client_hash();
  v_bad constant text := 'rsvp:invalid That reply didn’t come through right. Please try again.';
  v_set private.settings;
  v_party private.parties;
  v_guests jsonb;
  v_ids text[];
  v_g jsonb;
  v_name text;
  v_attending boolean;
  v_meal text;
  v_diet text[];
  v_note text;
  v_anyone boolean;
  v_plus jsonb;
  v_plus_name text;
  v_plus_meal text;
  v_plus_diet text[] := '{}';
  v_song text;
  v_message text;
  v_email text;
begin
  select * into strict v_set from private.settings;
  if private.hits_in_hour('miss', v_client) >= v_set.miss_per_hour then
    raise exception using message = 'rsvp:throttled Too many tries. Please wait a while, then try again.';
  end if;
  select * into v_party from private.parties where code = v_code for update;
  if not found then
    perform private.hit('miss', v_client);
    return private.refuse('rsvp:not-found We couldn’t find that invitation.');
  end if;
  if now() > v_set.rsvp_deadline then
    raise exception using message = 'rsvp:closed Replies have closed.';
  end if;
  if private.hits_in_hour('submit', v_client) >= v_set.submit_per_hour then
    raise exception using message = 'rsvp:throttled That’s a lot of replies at once. Please wait a while, then try again.';
  end if;

  -- The shape first: the site always sends exactly this, so anything else is not the site.
  v_guests := p_reply -> 'guests';
  v_plus := p_reply -> 'plusOne';
  if p_reply is null
    or jsonb_typeof(p_reply) is distinct from 'object'
    or jsonb_typeof(v_guests) is distinct from 'array'
    or jsonb_array_length(v_guests) > 50
    or coalesce(jsonb_typeof(v_plus), 'missing') not in ('object', 'null')
    or jsonb_typeof(p_reply -> 'song') is distinct from 'string'
    or jsonb_typeof(p_reply -> 'message') is distinct from 'string'
    or jsonb_typeof(p_reply -> 'email') is distinct from 'string'
  then
    raise exception using message = v_bad;
  end if;
  if exists (
    select 1 from jsonb_array_elements(v_guests) g
    where jsonb_typeof(g) is distinct from 'object'
      or jsonb_typeof(g -> 'guestId') is distinct from 'string'
      or jsonb_typeof(g -> 'attending') is distinct from 'boolean'
      or coalesce(jsonb_typeof(g -> 'meal'), 'missing') not in ('string', 'null')
      or jsonb_typeof(g -> 'dietary') is distinct from 'array'
      or jsonb_array_length(case when jsonb_typeof(g -> 'dietary') = 'array' then g -> 'dietary' else '[]'::jsonb end) > 20
      or jsonb_typeof(g -> 'dietaryNote') is distinct from 'string'
      or exists (
        select 1 from jsonb_array_elements(case when jsonb_typeof(g -> 'dietary') = 'array' then g -> 'dietary' else '[]'::jsonb end) d
        where jsonb_typeof(d) is distinct from 'string'
      )
  ) then
    raise exception using message = v_bad;
  end if;
  if jsonb_typeof(v_plus) = 'object' and (
    jsonb_typeof(v_plus -> 'name') is distinct from 'string'
    or coalesce(jsonb_typeof(v_plus -> 'meal'), 'missing') not in ('string', 'null')
    or jsonb_typeof(v_plus -> 'dietary') is distinct from 'array'
    or jsonb_array_length(case when jsonb_typeof(v_plus -> 'dietary') = 'array' then v_plus -> 'dietary' else '[]'::jsonb end) > 20
    or exists (
      select 1 from jsonb_array_elements(case when jsonb_typeof(v_plus -> 'dietary') = 'array' then v_plus -> 'dietary' else '[]'::jsonb end) d
      where jsonb_typeof(d) is distinct from 'string'
    )
  ) then
    raise exception using message = v_bad;
  end if;

  -- Then the rules of replyProblem (src/lib/rsvp/validate.ts), in its order and its words.
  select coalesce(array_agg(g ->> 'guestId'), '{}') into v_ids from jsonb_array_elements(v_guests) g;
  if cardinality(v_ids) <> (select count(*) from private.guests where party_code = v_party.code)
    or exists (select 1 from unnest(v_ids) i where i not in (select id::text from private.guests where party_code = v_party.code))
  then
    raise exception using message = 'rsvp:invalid Answer for everyone on the invitation.';
  end if;
  if (select count(distinct i) from unnest(v_ids) i) <> cardinality(v_ids) then
    raise exception using message = 'rsvp:invalid Answer once for each guest.';
  end if;

  select coalesce(bool_or((g ->> 'attending')::boolean), false) into v_anyone from jsonb_array_elements(v_guests) g;

  for v_g in select g from jsonb_array_elements(v_guests) g loop
    select name into v_name from private.guests where party_code = v_party.code and id::text = v_g ->> 'guestId';
    v_attending := (v_g ->> 'attending')::boolean;
    v_meal := v_g ->> 'meal';
    v_note := v_g ->> 'dietaryNote';
    select coalesce(array_agg(d), '{}') into v_diet from jsonb_array_elements_text(v_g -> 'dietary') d;

    if v_attending and v_set.meals is not null and coalesce(v_meal, '') = '' then
      raise exception using message = 'rsvp:invalid Choose a meal for ' || v_name || '.';
    end if;
    if v_meal is not null and (v_set.meals is null or not (v_meal = any (v_set.meals))) then
      raise exception using message = 'rsvp:invalid Choose a meal for ' || v_name || '.';
    end if;
    if not (v_diet <@ v_set.dietary) then
      raise exception using message = 'rsvp:invalid Choose dietary needs from the list.';
    end if;
    if char_length(v_note) > 200 then
      raise exception using message = 'rsvp:invalid Keep the note for ' || v_name || ' under 200 characters.';
    end if;

    update private.guests set attending = v_attending, meal = v_meal, dietary = v_diet, dietary_note = v_note
    where party_code = v_party.code and id::text = v_g ->> 'guestId';
  end loop;

  if jsonb_typeof(v_plus) = 'object' then
    if not v_party.plus_one_allowed or not v_anyone then
      raise exception using message = 'rsvp:invalid This invitation does not include a guest.';
    end if;
    v_plus_name := regexp_replace(v_plus ->> 'name', '^\s+|\s+$', '', 'g');
    v_plus_meal := v_plus ->> 'meal';
    select coalesce(array_agg(d), '{}') into v_plus_diet from jsonb_array_elements_text(v_plus -> 'dietary') d;
    if v_plus_name = '' or char_length(v_plus_name) > 80 then
      raise exception using message = 'rsvp:invalid Add your guest’s name.';
    end if;
    if v_set.meals is not null and coalesce(v_plus_meal, '') = '' then
      raise exception using message = 'rsvp:invalid Choose a meal for ' || v_plus_name || '.';
    end if;
    if v_plus_meal is not null and (v_set.meals is null or not (v_plus_meal = any (v_set.meals))) then
      raise exception using message = 'rsvp:invalid Choose a meal for ' || v_plus_name || '.';
    end if;
    if not (v_plus_diet <@ v_set.dietary) then
      raise exception using message = 'rsvp:invalid Choose dietary needs from the list.';
    end if;
  end if;

  v_song := p_reply ->> 'song';
  v_message := p_reply ->> 'message';
  v_email := p_reply ->> 'email';
  if char_length(v_song) > 120 then
    raise exception using message = 'rsvp:invalid Keep the song under 120 characters.';
  end if;
  if char_length(v_message) > 1000 then
    raise exception using message = 'rsvp:invalid Keep the message under 1000 characters.';
  end if;
  if v_email <> '' and (char_length(v_email) > 254 or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$') then
    raise exception using message = 'rsvp:invalid Check the email address.';
  end if;

  insert into private.replies (party_code, plus_one_name, plus_one_meal, plus_one_dietary, song, message, email)
  values (v_party.code, v_plus_name, v_plus_meal, v_plus_diet, v_song, v_message, v_email)
  on conflict (party_code) do update set
    plus_one_name = excluded.plus_one_name,
    plus_one_meal = excluded.plus_one_meal,
    plus_one_dietary = excluded.plus_one_dietary,
    song = excluded.song,
    message = excluded.message,
    email = excluded.email,
    updated_at = now();
  perform private.hit('submit', v_client);

  return private.rsvp_reply(v_party.code);
end
$$;

-- The guest list for logistics: one row per person, plus-ones included.
drop view if exists private.rsvp_guest_list;
create view private.rsvp_guest_list with (security_invoker = true) as
  select
    t.invitation, t.code, t.guest, t.kind, t.status, t.meal, t.dietary, t.dietary_note,
    t.song, t.message, t.email, t.replied_at, t.notes, t.is_test
  from (
    select
      p.label as invitation, p.code, g.name as guest, 'Invited'::text as kind,
      case when g.attending is null then 'No reply yet' when g.attending then 'Attending' else 'Not attending' end as status,
      g.meal, array_to_string(g.dietary, ', ') as dietary, g.dietary_note,
      r.song, r.message, r.email, r.updated_at as replied_at, p.notes, p.is_test,
      g.position as sort
    from private.parties p
    join private.guests g on g.party_code = p.code
    left join private.replies r on r.party_code = p.code
    union all
    select
      p.label, p.code, r.plus_one_name, 'Plus-one', 'Attending',
      r.plus_one_meal, array_to_string(r.plus_one_dietary, ', '), '',
      r.song, r.message, r.email, r.updated_at, p.notes, p.is_test,
      2147483647
    from private.parties p
    join private.replies r on r.party_code = p.code
    where r.plus_one_name is not null
  ) t
  order by t.invitation, t.code, t.sort;

-- One row per invitation: who has replied, and how many are coming.
drop view if exists private.rsvp_invitations;
create view private.rsvp_invitations with (security_invoker = true) as
  select
    p.label as invitation,
    p.code,
    (select count(*) from private.guests g where g.party_code = p.code)::int as invited,
    case when r.party_code is not null then 'Replied' else 'No reply yet' end as status,
    ((select count(*) from private.guests g where g.party_code = p.code and g.attending)
      + (case when r.plus_one_name is not null then 1 else 0 end))::int as attending,
    (select count(*) from private.guests g where g.party_code = p.code and g.attending = false)::int as not_attending,
    r.plus_one_name as plus_one,
    r.email,
    r.updated_at,
    p.notes,
    p.is_test
  from private.parties p
  left join private.replies r on r.party_code = p.code
  order by p.label, p.code;

-- Nobody but the two functions below is for the site.
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on function private.client_hash() from public, anon, authenticated;
revoke all on function private.hits_in_hour(text, text) from public, anon, authenticated;
revoke all on function private.hit(text, text) from public, anon, authenticated;
revoke all on function private.clean_code(text) from public, anon, authenticated;
revoke all on function private.refuse(text) from public, anon, authenticated;
revoke all on function private.new_code() from public, anon, authenticated;
revoke all on function private.add_party(text, text[], boolean) from public, anon, authenticated;
revoke all on function private.rsvp_reply(text) from public, anon, authenticated;
revoke all on function public.rsvp_lookup(text) from public;
revoke all on function public.rsvp_submit(text, jsonb) from public;
grant execute on function public.rsvp_lookup(text) to anon, authenticated;
grant execute on function public.rsvp_submit(text, jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
