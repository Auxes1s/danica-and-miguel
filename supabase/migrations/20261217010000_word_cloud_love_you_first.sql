-- Danica & Miguel: a fourth word cloud question, "Who said I love you first?"
--
-- A poll like `cries-first`: guests tap one of two answers. The site's side of
-- it is `wedding.words.prompts` in src/content/wedding.ts; keep the two in step.
-- Safe to run twice.

insert into private.word_prompts (id, max_words, choices) values
  ('love-you-first', 1, array['danica', 'miguel'])
on conflict (id) do update
  set max_words = excluded.max_words, choices = excluded.choices;
