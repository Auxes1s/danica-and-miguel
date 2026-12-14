-- The home page's word cloud ("Say it in a word"): src/lib/words/supabase.ts calls the two
-- functions at the end of this file, and nothing else.
--
-- Security, in short:
-- - The tables live in `private`, which the API does not expose, with row-level security on and
--   no policies: `anon` cannot read or write them directly.
-- - `anon` may execute exactly two functions. They take typed arguments and run fixed
--   statements: there is no query text to inject into.
-- - Every answer is checked again here (length, words, characters, the poll's choices, the
--   blocklist), and one client may post at most 30 times an hour.
-- - Answers are only ever shown as text on the site (React escapes them).
--
-- Moderation, from the Supabase dashboard's SQL editor:
--   hide one guest's answer:      update private.words set hidden = true where prompt = 'in-a-word' and text = '…';
--   never show a word anywhere:   insert into private.word_blocklist values ('…');
--   see everything:               select prompt, text, count(*) from private.words group by 1, 2 order by 3 desc;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- The questions. Keep ids, word limits and choices in step with `wedding.words` in
-- src/content/wedding.ts. Choices are stored as the site normalizes them (lower case).
create table if not exists private.word_prompts (
  id text primary key,
  max_words int not null check (max_words between 1 and 5),
  choices text[]
);
alter table private.word_prompts enable row level security;
insert into private.word_prompts (id, max_words, choices) values
  ('in-a-word', 2, null),
  ('cries-first', 3, array['danica', 'miguel', 'both of them']),
  ('first-fight', 3, null)
on conflict (id) do update set max_words = excluded.max_words, choices = excluded.choices;

-- One answer per question per device (a random id the browser keeps): answering again changes it.
create table if not exists private.words (
  prompt text not null references private.word_prompts (id) on delete cascade,
  device uuid not null,
  text text not null check (char_length(text) between 1 and 24),
  hidden boolean not null default false,
  client text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (prompt, device)
);
alter table private.words enable row level security;
create index if not exists words_prompt_text on private.words (prompt, text) where not hidden;

-- Words the cloud never takes or shows. Keep in step with BLOCKED in src/lib/words/validate.ts.
create table if not exists private.word_blocklist (word text primary key);
alter table private.word_blocklist enable row level security;
insert into private.word_blocklist (word) values
  ('fuck'), ('fucking'), ('fucker'), ('shit'), ('bitch'), ('cunt'), ('dick'), ('cock'), ('pussy'),
  ('whore'), ('slut'), ('bastard'), ('asshole'), ('nigger'), ('nigga'), ('faggot'), ('fag'),
  ('retard'), ('rape'), ('porn'), ('sex'), ('puta'), ('putangina'), ('putang'), ('tangina'),
  ('gago'), ('gaga'), ('tanga'), ('bobo'), ('ulol'), ('tarantado'), ('pakyu'), ('kantot'),
  ('pokpok'), ('puke'), ('titi'), ('burat'), ('divorce')
on conflict do nothing;

-- When each client last posted, for the rate limit. `client` is a hash of the address, not the address.
create table if not exists private.word_posts (
  client text not null,
  at timestamptz not null default now()
);
alter table private.word_posts enable row level security;
create index if not exists word_posts_client_at on private.word_posts (client, at);

-- Is any word of the answer (or the answer without its spaces) on the blocklist?
create or replace function private.word_blocked(p_text text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.word_blocklist b
    where b.word = any (string_to_array(regexp_replace(p_text, '[''!?-]', '', 'g'), ' '))
       or b.word = replace(p_text, ' ', '')
  )
$$;

-- The cloud for one question: each answer and how many gave it, most-given first.
create or replace function public.words_list(p_prompt text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('text', t.text, 'count', t.n) order by t.n desc, t.text), '[]'::jsonb)
  from (
    select w.text, count(*)::int as n
    from private.words w
    where w.prompt = p_prompt and not w.hidden and not private.word_blocked(w.text)
    group by w.text
    order by n desc, w.text
    limit 60
  ) t
$$;

-- Save this device's answer to a question, then return the cloud.
create or replace function public.words_submit(p_prompt text, p_device uuid, p_text text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_prompt private.word_prompts;
  v_text text;
  v_client text;
begin
  select * into v_prompt from private.word_prompts where id = p_prompt;
  if not found or p_device is null then
    raise exception 'words:invalid That question has gone.';
  end if;

  -- The site sends the answer normalized already; this makes sure of the parts that matter.
  v_text := lower(btrim(regexp_replace(translate(normalize(coalesce(p_text, ''), nfkc), '‘’ʼ`', ''''''''''), '\s+', ' ', 'g')));
  if v_text = '' then
    raise exception 'words:invalid Type a word first.';
  end if;
  if char_length(v_text) > 24 then
    raise exception 'words:invalid A little shorter: 24 letters at most.';
  end if;
  if v_text ~ '[[:cntrl:]<>{}\[\]\\/@#$%^&*=+_|~";:.,()]' or v_text like '%http%' or v_text like '%www%' then
    raise exception 'words:invalid Letters only, please.';
  end if;
  if v_prompt.choices is not null and not (v_text = any (v_prompt.choices)) then
    raise exception 'words:invalid Pick one of the answers.';
  end if;
  if cardinality(string_to_array(v_text, ' ')) > v_prompt.max_words then
    raise exception 'words:invalid % words at most.', v_prompt.max_words;
  end if;
  if private.word_blocked(v_text) then
    raise exception 'words:invalid Let’s keep it sweet.';
  end if;

  -- At most 30 answers an hour from one address.
  v_client := md5('words:' || coalesce(split_part(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ',', 1), 'unknown'));
  if (select count(*) from private.word_posts where client = v_client and at > now() - interval '1 hour') >= 30 then
    raise exception 'words:throttled So many words! Try again a little later.';
  end if;
  insert into private.word_posts (client) values (v_client);
  delete from private.word_posts where at < now() - interval '1 day';

  insert into private.words (prompt, device, text, client)
  values (p_prompt, p_device, v_text, v_client)
  on conflict (prompt, device) do update set text = excluded.text, client = excluded.client,
    hidden = private.words.hidden and private.words.text = excluded.text, updated_at = now();

  return public.words_list(p_prompt);
end
$$;

revoke all on function private.word_blocked(text) from public, anon, authenticated;
revoke all on function public.words_list(text) from public;
revoke all on function public.words_submit(text, uuid, text) from public;
grant execute on function public.words_list(text) to anon, authenticated;
grant execute on function public.words_submit(text, uuid, text) to anon, authenticated;
