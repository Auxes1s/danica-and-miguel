-- Guests' photos: src/lib/photos/supabase.ts calls the three functions at the end of this
-- file (`photo_begin`, `photo_finish`, `photo_wall`) and Storage's upload and download for
-- the private bucket `wedding-photo`, and nothing else.
--
-- How a photo gets in:
--   1. photo_begin(code, …) checks the invitation and the limits and hands out a ticket: the
--      two file names this photo may use, `<ticket>/photo.<ext>` and `<ticket>/thumb.jpg`.
--   2. The browser uploads those two files to Storage. The policy below lets `anon` write
--      exactly an open ticket's two names, once each, and nothing else.
--   3. photo_finish(code, ticket) checks the photo arrived and marks it as hung.
--
-- Kept small for the free plan (1 GB of files), in `private.settings`:
--   - a ticket needs a real invitation code, and wrong codes are limited per client;
--   - 3 photos per invitation, 10 tickets an hour per client, 150 an hour overall,
--     600 photos overall, and no new ticket once the bucket holds 800 MB;
--   - a ticket is open for 15 minutes; the bucket takes image files only, 15 MB at most;
--   - nothing can be changed, replaced, listed or deleted from the site.
-- Nothing a guest sends shows on the site until the couple approves it.
--
-- Day to day, from the Supabase dashboard:
--   see the photos:        select * from private.photo_list;      (the files are in Storage → wedding-photo)
--   show one on the home page (the guest must have allowed it):
--                          update private.photos set approved = true where id = '…';
--   take one down again:   update private.photos set approved = false where id = '…';
--   change a limit:        update private.settings set photo_per_party = 5;
--   remove a photo for good: delete its folder in Storage → wedding-photo, then
--                          delete from private.photos where id = '…';

alter table private.settings
  add column if not exists photo_per_party int not null default 3 check (photo_per_party >= 0),
  add column if not exists photo_client_per_hour int not null default 10 check (photo_client_per_hour >= 0),
  add column if not exists photo_overall_per_hour int not null default 150 check (photo_overall_per_hour >= 0),
  add column if not exists photo_max_total int not null default 600 check (photo_max_total >= 0),
  add column if not exists photo_max_bytes bigint not null default 838860800 check (photo_max_bytes >= 0),
  add column if not exists photo_ticket_minutes int not null default 15 check (photo_ticket_minutes between 1 and 120),
  -- keep in step with `wedding.rsvp.photoPrompts` in src/content/wedding.ts
  add column if not exists photo_prompts text[] not null default array['favourite', 'oldest', 'funniest'];

-- One row per ticket. `uploaded_at` is set once the photo file has arrived: the photo is hung.
create table if not exists private.photos (
  id uuid primary key default gen_random_uuid(),
  party_code text not null references private.parties (code) on update cascade on delete cascade,
  caption text not null default '' check (char_length(caption) <= 60),
  prompt text,
  -- the guest allows it on the home page
  share boolean not null default false,
  -- the couple allows it on the home page
  approved boolean not null default false,
  ext text not null check (ext in ('jpg', 'png', 'webp', 'heic', 'heif')),
  has_thumb boolean not null default false,
  client text not null,
  created_at timestamptz not null default now(),
  uploaded_at timestamptz
);
alter table private.photos enable row level security;
create index if not exists photos_party on private.photos (party_code);
create index if not exists photos_wall on private.photos (uploaded_at desc) where share and approved and has_thumb;

-- The bucket takes photos only. Its size limit (15 MB) and privacy stay as they were set.
update storage.buckets
set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
where id = 'wedding-photo';

-- Does a ticket's file exist in the bucket?
create or replace function private.photo_file_exists(p_id uuid, p_file text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from storage.objects o
    where o.bucket_id = 'wedding-photo' and o.name = p_id::text || '/' || p_file
  )
$$;

-- Tidies the tickets: one whose photo arrived without photo_finish counts as hung, and one
-- that ran out of time with no file at all is forgotten. (A ticket with only a thumbnail
-- stays, and keeps counting against its invitation.)
create or replace function private.photo_tidy() returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_minutes int;
begin
  select photo_ticket_minutes into strict v_minutes from private.settings;
  update private.photos p
  set uploaded_at = now(), has_thumb = private.photo_file_exists(p.id, 'thumb.jpg')
  where p.uploaded_at is null and private.photo_file_exists(p.id, 'photo.' || p.ext);
  delete from private.photos p
  where p.uploaded_at is null
    and p.created_at < now() - make_interval(mins => v_minutes)
    and not private.photo_file_exists(p.id, 'thumb.jpg');
end
$$;

-- Storage's rule for writing: is this exactly one of an open ticket's two file names?
create or replace function private.photo_upload_allowed(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id uuid;
  v_file text;
begin
  if p_name is null or p_name !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[a-z]{5}\.[a-z]{3,4}$' then
    return false;
  end if;
  v_id := split_part(p_name, '/', 1)::uuid;
  v_file := split_part(p_name, '/', 2);
  return exists (
    select 1 from private.photos p cross join private.settings s
    where p.id = v_id
      and p.created_at > now() - make_interval(mins => s.photo_ticket_minutes)
      and v_file in ('photo.' || p.ext, 'thumb.jpg')
  );
end
$$;

-- Storage's rule for reading: is this the thumbnail of a photo on the home page's line?
create or replace function private.photo_wall_visible(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if p_name is null or p_name !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/thumb\.jpg$' then
    return false;
  end if;
  v_id := split_part(p_name, '/', 1)::uuid;
  return exists (
    select 1 from private.photos p join private.parties pa on pa.code = p.party_code
    where p.id = v_id and p.uploaded_at is not null and p.share and p.approved and p.has_thumb and not pa.is_test
  );
end
$$;

drop policy if exists "A photo ticket may add its two files" on storage.objects;
create policy "A photo ticket may add its two files" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'wedding-photo' and private.photo_upload_allowed(name));

drop policy if exists "Thumbnails on the guest line may be read" on storage.objects;
create policy "Thumbnails on the guest line may be read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'wedding-photo' and private.photo_wall_visible(name));

-- A ticket for one photo: the two file names it may upload.
create or replace function public.photo_begin(p_code text, p_caption text, p_prompt text, p_share boolean, p_ext text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_code text := private.clean_code(p_code);
  v_client text := private.client_hash();
  v_set private.settings;
  v_party private.parties;
  v_ext text := lower(coalesce(p_ext, ''));
  v_caption text;
  v_prompt text;
  v_tickets int;
  v_kept int;
  v_id uuid;
begin
  select * into strict v_set from private.settings;
  if private.hits_in_hour('miss', v_client) >= v_set.miss_per_hour then
    raise exception using message = 'photos:throttled Too many tries. Please wait a while, then try again.';
  end if;
  select * into v_party from private.parties where code = v_code for update;
  if not found then
    perform private.hit('miss', v_client);
    return private.refuse('photos:not-found We couldn’t find that invitation.');
  end if;

  if v_ext not in ('jpg', 'png', 'webp', 'heic', 'heif') then
    raise exception using message = 'photos:invalid That kind of file can’t be hung here. Try a JPG, PNG or HEIC photo.';
  end if;
  v_caption := btrim(regexp_replace(coalesce(p_caption, ''), '[[:cntrl:][:space:]]+', ' ', 'g'));
  if char_length(v_caption) > 60 then
    raise exception using message = 'photos:invalid Keep the caption under 60 characters.';
  end if;
  -- A prompt the site no longer lists is simply not kept.
  v_prompt := case when p_prompt = any (v_set.photo_prompts) then p_prompt end;

  -- One ticket at a time across the site, so the counts below hold.
  perform pg_advisory_xact_lock(hashtextextended('wedding-photo', 0));
  perform private.photo_tidy();
  -- This client's own earlier tries for this invitation that never sent a file.
  delete from private.photos p
  where p.party_code = v_party.code and p.client = v_client and p.uploaded_at is null
    and p.created_at < now() - interval '45 seconds'
    and not private.photo_file_exists(p.id, 'thumb.jpg');

  select count(*), count(*) filter (where p.uploaded_at is not null or private.photo_file_exists(p.id, 'thumb.jpg'))
  into v_tickets, v_kept
  from private.photos p where p.party_code = v_party.code;
  if v_kept >= v_set.photo_per_party then
    raise exception using message = 'photos:full This invitation already has ' || v_set.photo_per_party || ' photos on the line.';
  end if;
  if v_tickets >= v_set.photo_per_party then
    raise exception using message = 'photos:throttled One is still on its way up. Give it a minute, then try again.';
  end if;
  if private.hits_in_hour('photo', v_client) >= v_set.photo_client_per_hour then
    raise exception using message = 'photos:throttled That’s a lot of photos at once. Try again in a little while.';
  end if;
  if (select count(*) from private.hits where scope = 'photo' and at > now() - interval '1 hour') >= v_set.photo_overall_per_hour then
    raise exception using message = 'photos:throttled The line is busy right now. Try again in a little while.';
  end if;
  if (select count(*) from private.photos) >= v_set.photo_max_total
    or (select coalesce(sum((o.metadata ->> 'size')::bigint), 0) from storage.objects o where o.bucket_id = 'wedding-photo') >= v_set.photo_max_bytes
  then
    raise exception using message = 'photos:full The line is full. Thank you for all the photos!';
  end if;

  perform private.hit('photo', v_client);
  insert into private.photos (party_code, caption, prompt, share, ext, client)
  values (v_party.code, v_caption, v_prompt, coalesce(p_share, false), v_ext, v_client)
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'photo', v_id::text || '/photo.' || v_ext, 'thumb', v_id::text || '/thumb.jpg');
end
$$;

-- Marks a ticket's photo as hung, once its file has arrived. Safe to call again.
create or replace function public.photo_finish(p_code text, p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_code text := private.clean_code(p_code);
  v_client text := private.client_hash();
  v_set private.settings;
  v_photo private.photos;
begin
  select * into strict v_set from private.settings;
  if private.hits_in_hour('miss', v_client) >= v_set.miss_per_hour then
    raise exception using message = 'photos:throttled Too many tries. Please wait a while, then try again.';
  end if;
  if not exists (select 1 from private.parties where code = v_code) then
    perform private.hit('miss', v_client);
    return private.refuse('photos:not-found We couldn’t find that invitation.');
  end if;
  select * into v_photo from private.photos where id = p_id and party_code = v_code for update;
  if not found then
    raise exception using message = 'photos:missing We couldn’t find that photo. Please hang it again.';
  end if;
  if not private.photo_file_exists(v_photo.id, 'photo.' || v_photo.ext) then
    raise exception using message = 'photos:missing The photo didn’t arrive. Please try again.';
  end if;
  update private.photos
  set uploaded_at = coalesce(uploaded_at, now()), has_thumb = private.photo_file_exists(id, 'thumb.jpg')
  where id = v_photo.id
  returning * into v_photo;
  return jsonb_build_object('id', v_photo.id, 'at', to_char(v_photo.uploaded_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
end
$$;

-- The home page's guest line: photos the guest shared and the couple approved, newest first.
create or replace function public.photo_wall() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'caption', t.caption, 'thumb', t.id::text || '/thumb.jpg') order by t.uploaded_at desc), '[]'::jsonb)
  from (
    select p.id, p.caption, p.uploaded_at
    from private.photos p join private.parties pa on pa.code = p.party_code
    where p.uploaded_at is not null and p.share and p.approved and p.has_thumb and not pa.is_test
    order by p.uploaded_at desc
    limit 12
  ) t
$$;

-- The couple's list of photos, newest first.
drop view if exists private.photo_list;
create view private.photo_list with (security_invoker = true) as
  select
    p.id as photo,
    pa.label as invitation,
    p.party_code as code,
    p.caption,
    p.prompt,
    p.share,
    p.approved,
    p.has_thumb,
    p.id::text || '/photo.' || p.ext as path,
    (select (o.metadata ->> 'size')::bigint from storage.objects o
      where o.bucket_id = 'wedding-photo' and o.name = p.id::text || '/photo.' || p.ext) as bytes,
    p.uploaded_at,
    pa.is_test
  from private.photos p join private.parties pa on pa.code = p.party_code
  where p.uploaded_at is not null
  order by p.uploaded_at desc;

-- The invitations again, now with how many photos each has hung.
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
    (select count(*) from private.photos ph where ph.party_code = p.code and ph.uploaded_at is not null)::int as photos,
    r.email,
    r.updated_at,
    p.notes,
    p.is_test
  from private.parties p
  left join private.replies r on r.party_code = p.code
  order by p.label, p.code;

-- For the site: the three functions, and the two rules Storage asks about each file.
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on function private.photo_file_exists(uuid, text) from public, anon, authenticated;
revoke all on function private.photo_tidy() from public, anon, authenticated;
revoke all on function private.photo_upload_allowed(text) from public, anon, authenticated;
revoke all on function private.photo_wall_visible(text) from public, anon, authenticated;
grant execute on function private.photo_upload_allowed(text) to anon, authenticated;
grant execute on function private.photo_wall_visible(text) to anon, authenticated;
revoke all on function public.photo_begin(text, text, text, boolean, text) from public;
revoke all on function public.photo_finish(text, uuid) from public;
revoke all on function public.photo_wall() from public;
grant execute on function public.photo_begin(text, text, text, boolean, text) to anon, authenticated;
grant execute on function public.photo_finish(text, uuid) to anon, authenticated;
grant execute on function public.photo_wall() to anon, authenticated;

notify pgrst, 'reload schema';
