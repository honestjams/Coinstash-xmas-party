-- =====================================================================
-- Photo Bingo: everyone gets their own shuffled 5x5 card (free centre).
-- A square is completed by uploading a photo. Photos live in a PRIVATE
-- storage bucket that only approved staff can read (via signed URLs).
-- Bingo is open while the 'bingo' drop is open.
-- =====================================================================

create table public.bingo_prompts (
  id     smallint generated always as identity primary key,
  emoji  text not null,
  prompt text not null check (char_length(prompt) between 1 and 80),
  active boolean not null default true
);
alter table public.bingo_prompts enable row level security;
create policy "approved staff read prompts"
  on public.bingo_prompts for select to authenticated
  using ((select public.is_approved()));
revoke insert, update, delete on public.bingo_prompts from anon, authenticated;

-- 24 prompt ids laid out left-to-right, top-to-bottom, skipping the centre.
create table public.bingo_cards (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  prompt_ids smallint[] not null check (cardinality(prompt_ids) = 24),
  created_at timestamptz not null default now()
);
alter table public.bingo_cards enable row level security;
create policy "read own card"
  on public.bingo_cards for select to authenticated
  using (user_id = (select auth.uid()) and (select public.is_approved()));
revoke insert, update, delete on public.bingo_cards from anon, authenticated;

create table public.bingo_squares (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  prompt_id  smallint not null references public.bingo_prompts (id) on delete cascade,
  photo_path text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, prompt_id)
);
create index bingo_squares_created_idx on public.bingo_squares (created_at desc);
create index bingo_squares_prompt_idx on public.bingo_squares (prompt_id);
alter table public.bingo_squares enable row level security;
-- Everyone approved can see the photo wall.
create policy "approved staff read squares"
  on public.bingo_squares for select to authenticated
  using ((select public.is_approved()));
revoke insert, update, delete on public.bingo_squares from anon, authenticated;

-- ---------- Storage ------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bingo', 'bingo', false, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Upload only into your own folder: bingo/<your-user-id>/<file>
create policy "bingo: approved staff upload to own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'bingo'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_approved())
  );
create policy "bingo: approved staff view photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'bingo' and (select public.is_approved()));
create policy "bingo: delete own photos, admins delete any"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'bingo'
    and (((storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_approved()))
         or (select public.is_admin()))
  );

-- ---------- Helpers ------------------------------------------------------
-- The 12 lines on a card (rows, columns, diagonals) as cell positions 0..24.
create or replace function public.bingo_lines()
returns smallint[][]
language sql
immutable
set search_path = ''
as $$
  select array[
    array[0,1,2,3,4], array[5,6,7,8,9], array[10,11,12,13,14], array[15,16,17,18,19], array[20,21,22,23,24],
    array[0,5,10,15,20], array[1,6,11,16,21], array[2,7,12,17,22], array[3,8,13,18,23], array[4,9,14,19,24],
    array[0,6,12,18,24], array[4,8,12,16,20]
  ]::smallint[][];
$$;

-- Prompt id at a card position (null for the free centre square).
create or replace function public.bingo_prompt_at(p_ids smallint[], p_pos integer)
returns smallint
language sql
immutable
set search_path = ''
as $$
  select case when p_pos = 12 then null
              when p_pos < 12 then p_ids[p_pos + 1]
              else p_ids[p_pos] end;
$$;

-- Your card (created on first look) with progress.
create or replace function public.bingo_my_card()
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_ids smallint[];
  v_bingo public.drops;
begin
  if not public.is_approved() then
    raise exception 'Your account is waiting for approval' using errcode = '42501';
  end if;

  select prompt_ids into v_ids from public.bingo_cards where user_id = v_me;
  if v_ids is null then
    select array_agg(id order by random()) into v_ids
      from (select id from public.bingo_prompts where active order by random() limit 24) s;
    if cardinality(v_ids) is distinct from 24 then
      raise exception 'Bingo needs at least 24 active prompts';
    end if;
    insert into public.bingo_cards (user_id, prompt_ids) values (v_me, v_ids)
    on conflict (user_id) do nothing;
    select prompt_ids into v_ids from public.bingo_cards where user_id = v_me;
  end if;

  select * into v_bingo from public.drops where kind = 'bingo' order by id limit 1;

  return json_build_object(
    'open', coalesce(public.drop_is_open(v_bingo), false),
    'opens_at', v_bingo.opens_at,
    'closes_at', v_bingo.closes_at,
    'cells', (
      select json_agg(json_build_object(
               'pos', pos,
               'prompt_id', pid,
               'emoji', coalesce(bp.emoji, '⭐'),
               'prompt', coalesce(bp.prompt, 'FREE'),
               'photo_path', sq.photo_path,
               'done', pid is null or sq.photo_path is not null
             ) order by pos)
        from generate_series(0, 24) pos
        cross join lateral (select public.bingo_prompt_at(v_ids, pos) as pid) x
        left join public.bingo_prompts bp on bp.id = x.pid
        left join public.bingo_squares sq on sq.user_id = v_me and sq.prompt_id = x.pid
    ),
    'sats', (select coalesce(sum(amount), 0) from public.sats_ledger where user_id = v_me and source = 'bingo')
  );
end;
$$;

-- Complete (or re-shoot) a square. Awards Sats for the square, each new
-- line, and the blackout, plus one-off bonuses for the first line and
-- first blackout in the whole office.
create or replace function public.bingo_submit(p_prompt_id smallint, p_path text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_ids smallint[];
  v_bingo public.drops;
  v_done boolean[] := array_fill(false, array[25]);
  v_line smallint[];
  v_complete boolean;
  v_idx integer := 0;
  v_new_lines integer := 0;
  v_lines_total integer := 0;
  v_blackout boolean;
  v_awarded integer := 0;
  v_old_path text;
  v_first_line boolean := false;
  v_first_blackout boolean := false;
  pos integer;
  n integer;
begin
  if not public.is_approved() then
    raise exception 'Your account is waiting for approval' using errcode = '42501';
  end if;
  select * into v_bingo from public.drops where kind = 'bingo' order by id limit 1;
  if v_bingo.id is null or not public.drop_is_open(v_bingo) then
    raise exception 'Bingo isn''t open right now';
  end if;

  select prompt_ids into v_ids from public.bingo_cards where user_id = v_me;
  if v_ids is null or not (p_prompt_id = any (v_ids)) then
    raise exception 'That square isn''t on your card';
  end if;
  if p_path is null or split_part(p_path, '/', 1) <> v_me::text then
    raise exception 'Upload the photo first';
  end if;
  if not exists (select 1 from storage.objects where bucket_id = 'bingo' and name = p_path) then
    raise exception 'Photo upload didn''t finish. Try again';
  end if;

  -- Serialise bingo scoring so "first in the office" bonuses are fair.
  perform pg_advisory_xact_lock(hashtext('bingo-scoring'));

  select photo_path into v_old_path from public.bingo_squares where user_id = v_me and prompt_id = p_prompt_id;
  insert into public.bingo_squares (user_id, prompt_id, photo_path)
  values (v_me, p_prompt_id, p_path)
  on conflict (user_id, prompt_id) do update set photo_path = excluded.photo_path, created_at = now();

  -- 50 Sats per square (only once per square, re-shoots are free).
  insert into public.sats_ledger (user_id, amount, reason, source, ref)
  select v_me, 50, left('Bingo: ' || prompt, 120), 'bingo', 'bingo:sq:' || p_prompt_id
    from public.bingo_prompts where id = p_prompt_id
  on conflict do nothing;
  get diagnostics n = row_count;
  v_awarded := v_awarded + n * 50;

  -- Which cells are done?
  for pos in 0..24 loop
    v_done[pos + 1] := pos = 12 or exists (
      select 1 from public.bingo_squares
       where user_id = v_me and prompt_id = public.bingo_prompt_at(v_ids, pos));
  end loop;

  foreach v_line slice 1 in array public.bingo_lines() loop
    v_complete := true;
    foreach pos in array v_line loop
      v_complete := v_complete and v_done[pos + 1];
    end loop;
    if v_complete then
      v_lines_total := v_lines_total + 1;
      insert into public.sats_ledger (user_id, amount, reason, source, ref)
      values (v_me, 200, 'Bingo: line complete', 'bingo', 'bingo:line:' || v_idx)
      on conflict do nothing;
      get diagnostics n = row_count;
      if n > 0 then
        v_new_lines := v_new_lines + 1;
        v_awarded := v_awarded + 200;
      end if;
    end if;
    v_idx := v_idx + 1;
  end loop;

  if v_new_lines > 0 and not exists (select 1 from public.sats_ledger where ref = 'bingo:first-line') then
    insert into public.sats_ledger (user_id, amount, reason, source, ref)
    values (v_me, 1000, 'Bingo: FIRST line in the office 🚀', 'bingo', 'bingo:first-line');
    v_first_line := true;
    v_awarded := v_awarded + 1000;
  end if;

  v_blackout := v_done = array_fill(true, array[25]);
  if v_blackout then
    insert into public.sats_ledger (user_id, amount, reason, source, ref)
    values (v_me, 1000, 'Bingo: full card blackout', 'bingo', 'bingo:blackout')
    on conflict do nothing;
    get diagnostics n = row_count;
    if n > 0 then
      v_awarded := v_awarded + 1000;
      if not exists (select 1 from public.sats_ledger where ref = 'bingo:first-blackout') then
        insert into public.sats_ledger (user_id, amount, reason, source, ref)
        values (v_me, 2500, 'Bingo: FIRST full card in the office 👑', 'bingo', 'bingo:first-blackout');
        v_first_blackout := true;
        v_awarded := v_awarded + 2500;
      end if;
    end if;
  end if;

  return json_build_object(
    'awarded', v_awarded,
    'new_lines', v_new_lines,
    'lines', v_lines_total,
    'blackout', v_blackout,
    'first_line', v_first_line,
    'first_blackout', v_first_blackout,
    'old_path', v_old_path
  );
end;
$$;

-- Photo wall (newest first, keyset pagination).
create or replace function public.bingo_wall(p_limit integer default 60, p_before timestamptz default null)
returns table (user_id uuid, prompt_id smallint, display_name text, emoji text, prompt text, photo_path text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select s.user_id, s.prompt_id, p.display_name, bp.emoji, bp.prompt, s.photo_path, s.created_at
    from public.bingo_squares s
    join public.profiles p on p.id = s.user_id and p.status = 'approved'
    join public.bingo_prompts bp on bp.id = s.prompt_id
   where public.is_approved()
     and (p_before is null or s.created_at < p_before)
   order by s.created_at desc
   limit least(greatest(p_limit, 1), 200);
$$;

-- Admin moderation: remove a photo. The square goes back to empty and its
-- 50 Sats are taken back (line bonuses already paid are kept).
create or replace function public.admin_remove_bingo_photo(p_user_id uuid, p_prompt_id smallint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text;
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  delete from public.bingo_squares where user_id = p_user_id and prompt_id = p_prompt_id
  returning photo_path into v_path;
  delete from public.sats_ledger where user_id = p_user_id and ref = 'bingo:sq:' || p_prompt_id;
  return v_path;  -- caller deletes the file from storage
end;
$$;

-- Bingo leaderboard for the Bingo Champion award.
create or replace function public.bingo_standings(p_limit integer default 20)
returns table (user_id uuid, display_name text, squares bigint, last_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name, count(*), max(s.created_at)
    from public.bingo_squares s
    join public.profiles p on p.id = s.user_id and p.status = 'approved'
   where public.is_approved()
   group by p.id, p.display_name
   order by 3 desc, 4 asc
   limit least(greatest(p_limit, 1), 200);
$$;

revoke execute on function public.bingo_my_card() from public, anon;
revoke execute on function public.bingo_submit(smallint, text) from public, anon;
revoke execute on function public.bingo_wall(integer, timestamptz) from public, anon;
revoke execute on function public.admin_remove_bingo_photo(uuid, smallint) from public, anon;
revoke execute on function public.bingo_standings(integer) from public, anon;
grant execute on function public.bingo_my_card() to authenticated;
grant execute on function public.bingo_submit(smallint, text) to authenticated;
grant execute on function public.bingo_wall(integer, timestamptz) to authenticated;
grant execute on function public.admin_remove_bingo_photo(uuid, smallint) to authenticated;
grant execute on function public.bingo_standings(integer) to authenticated;
