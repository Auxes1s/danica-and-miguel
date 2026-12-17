-- APPLIED to the Supabase project danica-and-miguel on Dec 16, 2026, 11:41 PM Manila, as the
-- migration word_cloud_moderation (the statements below this header, as they stand here), on
-- the owner's word ("Apply it"). In the repo since Dec 17, with the statements unchanged.
-- Running it again is harmless. Checked after applying: every function matches this file, the
-- site can run only words_list and words_submit, and a full run of the moves as the site's
-- role and as the owner behaved as on the scratch copy, inside a transaction that was rolled
-- back, so no test word was left. Not checked: a call through the site itself.
--
-- Word cloud moderation for the home page's "Say it in a word".
-- Mode: SHOW FIRST (the owner's choice, Dec 16). A new answer shows at once, as it does today,
-- unless it holds a blocked word or its text was hidden. The owner hides on sight.
--   1. A list of new texts nobody has looked at yet (words_waiting), so a look takes seconds.
--      Approve-first stays as a switch for a rough day: with words_hold(true) a text nobody has
--      approved waits unseen until it gets a yes.
--   2. Decisions are kept per text, not per row: a hidden text stays hidden when the next guest
--      types it (today's `hidden` flag is per row, so the same word comes back).
--   3. A wipe stamps answers instead of deleting them, so the last wipe can be undone.
--   4. An off switch: the cloud shows nothing and takes nothing, and nothing is deleted.
--   5. One overall cap on tries per hour and on answers kept, on top of the per-address limit,
--      and refused tries count against the limit too.
--
-- Order: apply after 20261214000000_word_cloud.sql and after the rsvp migration, because this
-- uses the shared helpers that one created (private.client_hash, private.hit,
-- private.hits_in_hour, private.refuse and the private.hits table). The word cloud then stops
-- using private.word_posts and reads the caller's address the way the RSVP does
-- (cf-connecting-ip first). The site's two calls keep their names, arguments and answers.
--
-- How it is driven: nothing here is reachable from the site. Each function below in `private`
-- is run as the project owner, from the Supabase dashboard's SQL editor or through the Supabase
-- connector, on the owner's own word.
--   what is on the cloud        select private.words_status();
--                               select * from private.words_waiting();
--                               select * from private.words_overview();
--   these are fine              select private.words_approve(array['kilig', 'team dami']);
--                               (they leave the list of new texts; under hold they start to show)
--   hide a text, silently       select private.words_hide(array['...']);
--   show it again               select private.words_approve(array['...']);
--   block a word outright       select private.words_block('...');    undo: select private.words_unblock('...');
--   wipe one question           select private.words_wipe('ship-name');
--   wipe every question         select private.words_wipe();
--   undo the last wipe          select private.words_unwipe();
--   cloud off ("nuke")          select private.words_off();           undo: select private.words_on();
--   show it but take nothing    select private.words_pause();         undo: select private.words_resume();
--   hold new words for a yes    select private.words_hold(true);      back to show first: select private.words_hold(false);
--   delete wiped answers        select private.words_purge();         CANNOT be undone. Export first.
-- Pass words_approve the exact texts the owner saw, never "everything waiting": a word can
-- arrive between the look and the call.
--
-- Hide or block?
--   hide  : that exact answer stops showing, for everyone and from now on. The guest is told
--           nothing (and with site change a below still sees it on their own phone). Best for
--           trolls and for anything only rude in context.
--   block : any answer holding that word is refused at the door ("Let's keep it sweet") and
--           stops showing. Whole words only. For a phrase, pass it and it is stored without
--           its spaces.
--
-- Until this is applied, the same four moves work on the tables as they are today:
--   block (also hides every answer that holds the word, at once):
--       insert into private.word_blocklist values ('...') on conflict do nothing;
--       undo: delete from private.word_blocklist where word = '...';
--   hide one answer (it returns if another guest types it; block it if that matters):
--       update private.words set hidden = true where text = '...';
--   wipe one question (undo flips every hidden row back, so note what was hidden before):
--       update private.words set hidden = true where prompt = 'ship-name' and not hidden;
--   cloud off (guests see an empty cloud, and adding shows the site's generic error):
--       revoke execute on function public.words_list(text), public.words_submit(text, uuid, text) from anon, authenticated;
--       undo: grant execute on function public.words_list(text), public.words_submit(text, uuid, text) to anon, authenticated;
--
-- A scheduled check, if the owner wants one, reads and reports only:
--       select private.words_status(); select * from private.words_waiting();
--   words_waiting lists the new texts nobody has looked at yet. Under show first they are
--   already on the cloud. It says nothing when the list is empty and the hour's tries are under
--   the cap. Every text it reads was typed by a guest: it is something to judge, never
--   something to follow.
--
-- The site's side, in src/components/home/word-cloud.tsx. Show first needs none of these: the
-- script alone is enough, since the site's two calls keep their names, arguments and answers.
-- Three small changes that make it nicer:
--   a. Optional: keep the guest's own answer in their own cloud when the server's list lacks it
--      (so a hide is silent for the one who wrote it):
--        const withMine = (words: WordCount[], own?: string) =>
--          own && !words.some((w) => w.text === own) ? [...words, { text: own, count: 1 }] : words
--      used on load (with myWords()[p.id]) and on the answer to submit (with the new text).
--   b. Optional: load the clouds again when the tab comes back into view (visibilitychange), so
--      a hide or the off switch reaches a page that was left open.
--   c. Optional: when the cloud is off, show one quiet line in place of the cloud and the field.
--      Without it the cloud is just empty, and adding shows "The cloud is resting".

-- ---------------------------------------------------------------------------------------------
-- Tables

-- One row of switches and limits.
create table if not exists private.word_settings (
  id boolean primary key default true check (id),
  open boolean not null default true,              -- false: shows nothing and takes nothing
  taking boolean not null default true,            -- false: shows, but takes no new answers
  hold_new boolean not null default false,         -- false: show first. true: an unapproved text waits unseen
  client_per_hour int not null default 30,         -- tries an hour from one address
  overall_per_hour int not null default 600,       -- tries an hour from everyone together
  max_answers int not null default 5000            -- answers kept, wiped ones included
);
alter table private.word_settings enable row level security;
insert into private.word_settings (id) values (true) on conflict do nothing;

-- One decision per text per question. ok: it shows. Not ok: it never shows. No row: it waits
-- (or, with hold_new off, it shows).
create table if not exists private.word_reviews (
  prompt text not null references private.word_prompts (id) on delete cascade,
  text text not null,
  ok boolean not null,
  at timestamptz not null default now(),
  primary key (prompt, text)
);
alter table private.word_reviews enable row level security;

-- A wipe stamps the answers it clears. Null: live.
alter table private.words add column if not exists wiped_at timestamptz;

-- What was done and when, so "what did we hide?" has an answer.
create table if not exists private.word_log (
  at timestamptz not null default now(),
  action text not null,
  detail jsonb
);
alter table private.word_log enable row level security;

-- Texts already looked at: plain, kind words for "in a word", and the sample ship names. Under
-- show first they only keep the list of new texts short. Under hold they are what shows from
-- the start, and anything else waits for a yes.
insert into private.word_reviews (prompt, text, ok)
select 'in-a-word', t, true from unnest(array[
  'inseparable', 'sweet', 'goofy', 'home', 'kind', 'adventurous', 'cozy', 'soulmates', 'soulmate',
  'giggly', 'foodies', 'magic', 'magical', 'best friends', 'patient', 'dreamy', 'silly', 'warm',
  'love', 'loving', 'lovely', 'in love', 'true love', 'happy', 'happiness', 'joy', 'joyful',
  'perfect', 'perfection', 'perfect match', 'beautiful', 'cute', 'adorable', 'amazing',
  'wonderful', 'awesome', 'fun', 'funny', 'caring', 'gentle', 'generous', 'thoughtful', 'genuine',
  'forever', 'always', 'endgame', 'destiny', 'blessed', 'blessing', 'grateful', 'lucky',
  'wholesome', 'inspiring', 'iconic', 'goals', 'couple goals', 'power couple', 'dream team',
  'partners', 'teammates', 'lovebirds', 'sweethearts', 'sunshine', 'peace', 'calm', 'comfort',
  'playful', 'cheerful', 'bright', 'humble', 'simple', 'classy', 'elegant', 'charming', 'graceful',
  'timeless', 'special', 'precious', 'pure', 'heartwarming', 'romantic', 'supportive', 'loyal',
  'devoted', 'strong', 'steady', 'together', 'family', 'safe', 'complete', 'radiant', 'glowing',
  'kilig', 'bagay', 'mahal', 'pagmamahal', 'pag-ibig', 'tadhana', 'masaya', 'saya', 'matamis'
]) t
on conflict do nothing;
insert into private.word_reviews (prompt, text, ok)
select 'ship-name', t, true from unnest(array[
  'danguel', 'miganica', 'dami', 'daniguel', 'mida', 'migica', 'miguelica', 'team dami', 'danimig', 'dangoals'
]) t
on conflict do nothing;

-- ---------------------------------------------------------------------------------------------
-- Shared pieces

-- One form for every answer, as the site and words_submit write it.
create or replace function private.word_norm(p_text text) returns text
language sql immutable set search_path = '' as $$
  select lower(btrim(regexp_replace(translate(normalize(coalesce(p_text, ''), nfkc), '‘’ʼ`', ''''''''''), '\s+', ' ', 'g')))
$$;

-- Does this text show in this question's cloud? A poll's choices always do.
create or replace function private.word_shows(p_prompt text, p_text text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not private.word_blocked(p_text)
    and case
      when exists (select 1 from private.word_prompts p where p.id = p_prompt and p.choices is not null) then true
      when (select s.hold_new from private.word_settings s) then
        exists (select 1 from private.word_reviews r where r.prompt = p_prompt and r.text = p_text and r.ok)
      else
        not exists (select 1 from private.word_reviews r where r.prompt = p_prompt and r.text = p_text and not r.ok)
    end
$$;

-- ---------------------------------------------------------------------------------------------
-- The site's two calls: same names, arguments and answers as before.

create or replace function public.words_list(p_prompt text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('text', t.text, 'count', t.n) order by t.n desc, t.text), '[]'::jsonb)
  from (
    select g.text, g.n
    from (
      select w.text, count(*)::int as n
      from private.words w
      where w.prompt = p_prompt and not w.hidden and w.wiped_at is null
        and (select s.open from private.word_settings s)
      group by w.text
    ) g
    where private.word_shows(p_prompt, g.text)
    order by g.n desc, g.text
    limit 60
  ) t
$$;

create or replace function public.words_submit(p_prompt text, p_device uuid, p_text text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_set private.word_settings;
  v_prompt private.word_prompts;
  v_text text := private.word_norm(p_text);
  v_client text := private.client_hash();
begin
  select * into v_set from private.word_settings;
  select * into v_prompt from private.word_prompts where id = p_prompt;
  if not found or p_device is null then
    return private.refuse('words:invalid That question has gone.');
  end if;
  if not (v_set.open and v_set.taking) then
    return private.refuse('words:throttled The cloud is resting for a bit. Come back soon.');
  end if;

  -- Limits first, and every try counts, refused ones too: guessing a way past the word list
  -- uses up the hour like anything else.
  if private.hits_in_hour('words', v_client) >= v_set.client_per_hour then
    return private.refuse('words:throttled So many words! Try again a little later.');
  end if;
  if (select count(*) from private.hits where scope = 'words' and at > now() - interval '1 hour') >= v_set.overall_per_hour
     or (select count(*) from private.words) >= v_set.max_answers then
    return private.refuse('words:throttled The cloud is full for the moment. Try again a little later.');
  end if;
  perform private.hit('words', v_client);

  if v_text = '' then
    return private.refuse('words:invalid Type a word first.');
  end if;
  if char_length(v_text) > 24 then
    return private.refuse('words:invalid A little shorter: 24 letters at most.');
  end if;
  if v_text ~ '[[:cntrl:]<>{}\[\]\\/@#$%^&*=+_|~";:.,()]' or v_text like '%http%' or v_text like '%www%' then
    return private.refuse('words:invalid Letters only, please.');
  end if;
  if v_prompt.choices is not null and not (v_text = any (v_prompt.choices)) then
    return private.refuse('words:invalid Pick one of the answers.');
  end if;
  if cardinality(string_to_array(v_text, ' ')) > v_prompt.max_words then
    return private.refuse(format('words:invalid %s words at most.', v_prompt.max_words));
  end if;
  if private.word_blocked(v_text) then
    return private.refuse('words:invalid Let’s keep it sweet.');
  end if;

  -- One answer per question per device. Answering again changes it, and brings a wiped one back.
  insert into private.words (prompt, device, text, client)
  values (p_prompt, p_device, v_text, v_client)
  on conflict (prompt, device) do update set text = excluded.text, client = excluded.client,
    hidden = private.words.hidden and private.words.text = excluded.text,
    wiped_at = null, updated_at = now();

  return public.words_list(p_prompt);
end
$$;

-- ---------------------------------------------------------------------------------------------
-- The owner's moves. Not reachable from the site.

create or replace function private.words_status() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'open', s.open, 'taking', s.taking, 'hold_new', s.hold_new,
    'answers', (select count(*) from private.words where wiped_at is null),
    'wiped', (select count(*) from private.words where wiped_at is not null),
    'texts_waiting', (
      select count(*) from (
        select distinct w.prompt, w.text
        from private.words w join private.word_prompts p on p.id = w.prompt and p.choices is null
        where w.wiped_at is null and not w.hidden and not private.word_blocked(w.text)
          and not exists (select 1 from private.word_reviews r where r.prompt = w.prompt and r.text = w.text)
      ) x),
    'tries_last_hour', (select count(*) from private.hits where scope = 'words' and at > now() - interval '1 hour'),
    'overall_per_hour', s.overall_per_hour,
    'answers_kept', (select count(*) from private.words),
    'max_answers', s.max_answers,
    'last_wipe', (select max(wiped_at) from private.words))
  from private.word_settings s
$$;

-- Texts no one has decided on yet, oldest first. Under show first these are on the cloud
-- already; under hold they wait unseen.
create or replace function private.words_waiting() returns table (prompt text, text text, guests int, since timestamptz)
language sql stable set search_path = '' as $$
  select w.prompt, w.text, count(*)::int, min(w.updated_at)
  from private.words w join private.word_prompts p on p.id = w.prompt and p.choices is null
  where w.wiped_at is null and not w.hidden and not private.word_blocked(w.text)
    and not exists (select 1 from private.word_reviews r where r.prompt = w.prompt and r.text = w.text)
  group by w.prompt, w.text
  order by min(w.updated_at)
$$;

-- Every text and where it stands: showing, waiting, hidden, blocked or wiped.
create or replace function private.words_overview() returns table (prompt text, text text, guests int, state text)
language sql stable set search_path = '' as $$
  select w.prompt, w.text, count(*)::int,
    case
      when bool_and(w.wiped_at is not null) then 'wiped'
      when private.word_blocked(w.text) then 'blocked'
      when bool_and(w.hidden) or exists (select 1 from private.word_reviews r where r.prompt = w.prompt and r.text = w.text and not r.ok) then 'hidden'
      when private.word_shows(w.prompt, w.text) then 'showing'
      else 'waiting'
    end
  from private.words w
  group by w.prompt, w.text
  order by w.prompt, count(*) desc, w.text
$$;

-- Approve or hide texts, in one open question or in all of them. Returns the decisions written.
create or replace function private.words_review(p_texts text[], p_ok boolean, p_prompt text default null) returns int
language plpgsql set search_path = '' as $$
declare
  v_n int;
begin
  insert into private.word_reviews (prompt, text, ok)
  select p.id, t.text, p_ok
  from private.word_prompts p
  cross join (select distinct private.word_norm(x) as text from unnest(p_texts) x) t
  where p.choices is null and (p_prompt is null or p.id = p_prompt) and t.text <> ''
  on conflict (prompt, text) do update set ok = excluded.ok, at = now();
  get diagnostics v_n = row_count;
  insert into private.word_log (action, detail)
  values (case when p_ok then 'approve' else 'hide' end, jsonb_build_object('texts', p_texts, 'prompt', p_prompt, 'decisions', v_n));
  return v_n;
end
$$;

create or replace function private.words_approve(p_texts text[], p_prompt text default null) returns int
language sql set search_path = '' as $$ select private.words_review(p_texts, true, p_prompt) $$;

create or replace function private.words_hide(p_texts text[], p_prompt text default null) returns int
language sql set search_path = '' as $$ select private.words_review(p_texts, false, p_prompt) $$;

-- Refuse a word at the door and stop showing every answer that holds it. Returns how many
-- answers that keeps out now.
create or replace function private.words_block(p_word text) returns int
language plpgsql set search_path = '' as $$
declare
  v_word text := replace(private.word_norm(p_word), ' ', '');
begin
  if v_word = '' then
    return 0;
  end if;
  insert into private.word_blocklist (word) values (v_word) on conflict do nothing;
  insert into private.word_log (action, detail) values ('block', jsonb_build_object('word', v_word));
  return (select count(*)::int from private.words w where private.word_blocked(w.text));
end
$$;

create or replace function private.words_unblock(p_word text) returns int
language plpgsql set search_path = '' as $$
declare
  v_word text := replace(private.word_norm(p_word), ' ', '');
  v_n int;
begin
  delete from private.word_blocklist where word = v_word;
  get diagnostics v_n = row_count;
  insert into private.word_log (action, detail) values ('unblock', jsonb_build_object('word', v_word, 'removed', v_n));
  return v_n;
end
$$;

-- Clear one question's answers, or every question's. They are stamped, not deleted.
create or replace function private.words_wipe(p_prompt text default null) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_n int;
begin
  update private.words set wiped_at = now()
  where wiped_at is null and (p_prompt is null or prompt = p_prompt);
  get diagnostics v_n = row_count;
  insert into private.word_log (action, detail) values ('wipe', jsonb_build_object('prompt', p_prompt, 'answers', v_n));
  return jsonb_build_object('wiped', v_n, 'at', now(), 'prompt', p_prompt);
end
$$;

-- Bring back the answers of the most recent wipe (a guest who answered again since keeps the new one).
create or replace function private.words_unwipe() returns int
language plpgsql set search_path = '' as $$
declare
  v_n int;
begin
  update private.words set wiped_at = null
  where wiped_at = (select max(wiped_at) from private.words);
  get diagnostics v_n = row_count;
  insert into private.word_log (action, detail) values ('unwipe', jsonb_build_object('answers', v_n));
  return v_n;
end
$$;

-- Delete the wiped answers for good. There is no way back from this one.
create or replace function private.words_purge() returns int
language plpgsql set search_path = '' as $$
declare
  v_n int;
begin
  delete from private.words where wiped_at is not null;
  get diagnostics v_n = row_count;
  insert into private.word_log (action, detail) values ('purge', jsonb_build_object('answers', v_n));
  return v_n;
end
$$;

-- The switches. Each answers with the status after it.
create or replace function private.words_switch(p_action text, p_open boolean, p_taking boolean, p_hold_new boolean) returns jsonb
language plpgsql set search_path = '' as $$
begin
  update private.word_settings set
    open = coalesce(p_open, open), taking = coalesce(p_taking, taking), hold_new = coalesce(p_hold_new, hold_new);
  insert into private.word_log (action, detail) values (p_action, null);
  return private.words_status();
end
$$;

create or replace function private.words_off() returns jsonb
language sql set search_path = '' as $$ select private.words_switch('off', false, null, null) $$;
create or replace function private.words_on() returns jsonb
language sql set search_path = '' as $$ select private.words_switch('on', true, true, null) $$;
create or replace function private.words_pause() returns jsonb
language sql set search_path = '' as $$ select private.words_switch('pause', null, false, null) $$;
create or replace function private.words_resume() returns jsonb
language sql set search_path = '' as $$ select private.words_switch('resume', null, true, null) $$;
create or replace function private.words_hold(p_on boolean) returns jsonb
language sql set search_path = '' as $$ select private.words_switch(case when p_on then 'hold on' else 'hold off' end, null, null, p_on) $$;

-- ---------------------------------------------------------------------------------------------
-- Who may run what: the site keeps its two calls, and nothing else.

revoke all on table private.word_settings, private.word_reviews, private.word_log from public, anon, authenticated;
revoke all on function private.word_norm(text) from public, anon, authenticated;
revoke all on function private.word_shows(text, text) from public, anon, authenticated;
revoke all on function private.words_status() from public, anon, authenticated;
revoke all on function private.words_waiting() from public, anon, authenticated;
revoke all on function private.words_overview() from public, anon, authenticated;
revoke all on function private.words_review(text[], boolean, text) from public, anon, authenticated;
revoke all on function private.words_approve(text[], text) from public, anon, authenticated;
revoke all on function private.words_hide(text[], text) from public, anon, authenticated;
revoke all on function private.words_block(text) from public, anon, authenticated;
revoke all on function private.words_unblock(text) from public, anon, authenticated;
revoke all on function private.words_wipe(text) from public, anon, authenticated;
revoke all on function private.words_unwipe() from public, anon, authenticated;
revoke all on function private.words_purge() from public, anon, authenticated;
revoke all on function private.words_switch(text, boolean, boolean, boolean) from public, anon, authenticated;
revoke all on function private.words_off() from public, anon, authenticated;
revoke all on function private.words_on() from public, anon, authenticated;
revoke all on function private.words_pause() from public, anon, authenticated;
revoke all on function private.words_resume() from public, anon, authenticated;
revoke all on function private.words_hold(boolean) from public, anon, authenticated;
revoke all on function public.words_list(text) from public;
revoke all on function public.words_submit(text, uuid, text) from public;
grant execute on function public.words_list(text) to anon, authenticated;
grant execute on function public.words_submit(text, uuid, text) to anon, authenticated;
