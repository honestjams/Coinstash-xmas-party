-- =====================================================================
-- Sats ledger, leaderboard and timed "drops" (challenges).
--
-- Every Sat ever earned is a row in sats_ledger, so any score can be
-- traced back to exactly why it was awarded. The leaderboard is the sum
-- of the ledger plus quiz points (quiz points / 10).
-- =====================================================================

-- ---------- Sats ledger -------------------------------------------------
create table public.sats_ledger (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  amount     integer not null check (amount between -100000 and 100000 and amount <> 0),
  reason     text not null check (char_length(reason) between 1 and 120),
  source     text not null check (source in ('admin', 'drop', 'bingo', 'mission')),
  -- Idempotency key, e.g. 'drop:3' or 'bingo:sq:12'. One row per user per ref.
  ref        text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index sats_ledger_user_ref_key on public.sats_ledger (user_id, ref) where ref is not null;
create index sats_ledger_user_idx on public.sats_ledger (user_id);
create index sats_ledger_ref_idx on public.sats_ledger (ref);
create index sats_ledger_created_by_idx on public.sats_ledger (created_by);

alter table public.sats_ledger enable row level security;
-- You see your own history; admins see everything (for disputes).
create policy "read own sats or admin reads all"
  on public.sats_ledger for select to authenticated
  using ((user_id = (select auth.uid()) and (select public.is_approved())) or (select public.is_admin()));
revoke insert, update, delete on public.sats_ledger from anon, authenticated;

-- Leaderboard: ledger + quiz points / 10. Approved staff only.
create or replace function public.sats_leaderboard(p_limit integer default 100)
returns table (user_id uuid, display_name text, avatar_url text, sats bigint, quiz_sats bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with ledger as (
    select l.user_id, sum(l.amount)::bigint as s from public.sats_ledger l group by l.user_id
  ), quiz as (
    select a.user_id, (sum(a.points) / 10)::bigint as s from public.quiz_answers a group by a.user_id
  )
  select p.id, p.display_name, p.avatar_url,
         coalesce(l.s, 0) + coalesce(q.s, 0),
         coalesce(q.s, 0)
    from public.profiles p
    left join ledger l on l.user_id = p.id
    left join quiz q on q.user_id = p.id
   where public.is_approved() and p.status = 'approved'
   order by 4 desc, p.display_name
   limit least(greatest(p_limit, 1), 500);
$$;

-- Admin: give or take Sats by hand (Diamond Hands, HODL, bribes...).
create or replace function public.admin_give_sats(p_user_id uuid, p_amount integer, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id and status = 'approved') then
    raise exception 'That person isn''t on the list';
  end if;
  if p_amount = 0 or abs(p_amount) > 100000 then
    raise exception 'Amount must be between -100,000 and 100,000 (and not 0)';
  end if;
  insert into public.sats_ledger (user_id, amount, reason, source, created_by)
  values (p_user_id, p_amount, left(coalesce(nullif(trim(p_reason), ''), 'Bonus from the host'), 120), 'admin', (select auth.uid()));
end;
$$;

-- Admin: remove a mistaken ledger row.
create or replace function public.admin_delete_sats(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  delete from public.sats_ledger where id = p_id;
end;
$$;

-- ---------- Drops -------------------------------------------------------
create type public.drop_kind as enum ('checkin', 'guess', 'seed', 'airdrop', 'manual', 'bingo', 'missions');

create table public.drops (
  id          smallint generated always as identity primary key,
  slug        text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  kind        public.drop_kind not null,
  emoji       text not null,
  title       text not null check (char_length(title) between 1 and 60),
  blurb       text not null default '' check (char_length(blurb) <= 300),
  unit        text not null default '',                 -- guess drops: "USD", "lollies"
  sats        integer not null default 0,               -- checkin: fixed reward
  opens_at    timestamptz not null,
  closes_at   timestamptz,                              -- null = stays open
  answer      numeric,                                  -- guess drops, set when settled
  settled_at  timestamptz,
  sort_order  smallint not null default 0,
  check (closes_at is null or closes_at > opens_at)
);

alter table public.drops enable row level security;
create policy "approved staff read drops"
  on public.drops for select to authenticated
  using ((select public.is_approved()));
-- The answer column is only written at settle time, so it's safe to read.
create policy "admins edit drop times"
  on public.drops for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
revoke insert, update, delete on public.drops from anon, authenticated;
grant update (opens_at, closes_at, blurb) on public.drops to authenticated;

create or replace function public.drop_is_open(d public.drops)
returns boolean
language sql
stable
set search_path = ''
as $$
  select now() >= d.opens_at and (d.closes_at is null or now() < d.closes_at) and d.settled_at is null;
$$;

create table public.drop_entries (
  drop_id    smallint not null references public.drops (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  guess      numeric,
  payload    jsonb not null default '{}'::jsonb,
  score      integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (drop_id, user_id)
);
create index drop_entries_user_idx on public.drop_entries (user_id);

alter table public.drop_entries enable row level security;
-- Your own entry only. (Seed phrase words live in payload, so this also
-- stops anyone reading someone else's words.)
create policy "read own entries"
  on public.drop_entries for select to authenticated
  using (user_id = (select auth.uid()) and (select public.is_approved()));
revoke insert, update, delete on public.drop_entries from anon, authenticated;

-- Shared guard used by every player-facing drop function.
create or replace function public.drop_require_open(p_drop_id smallint, p_kinds public.drop_kind[])
returns public.drops
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  d public.drops;
begin
  if not public.is_approved() then
    raise exception 'Your account is waiting for approval' using errcode = '42501';
  end if;
  select * into d from public.drops where id = p_drop_id;
  if not found or not (d.kind = any (p_kinds)) then
    raise exception 'That drop doesn''t exist';
  end if;
  if now() < d.opens_at then
    raise exception 'Not open yet. Patience, anon ⏳';
  end if;
  if d.settled_at is not null or (d.closes_at is not null and now() >= d.closes_at) then
    raise exception 'This drop has closed';
  end if;
  return d;
end;
$$;
revoke execute on function public.drop_require_open(smallint, public.drop_kind[]) from public, anon, authenticated;

-- Guess drops: submit or change your guess while open.
create or replace function public.drop_submit_guess(p_drop_id smallint, p_guess numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.drops := public.drop_require_open(p_drop_id, array['guess']::public.drop_kind[]);
begin
  if p_guess is null or p_guess < 0 or p_guess > 1e12 then
    raise exception 'That number doesn''t look right';
  end if;
  insert into public.drop_entries (drop_id, user_id, guess)
  values (d.id, (select auth.uid()), round(p_guess, 2))
  on conflict (drop_id, user_id) do update set guess = excluded.guess, updated_at = now();
end;
$$;

-- Check-in and Airdrop-or-Rug: one claim each.
create or replace function public.drop_claim(p_drop_id smallint)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.drops := public.drop_require_open(p_drop_id, array['checkin', 'airdrop']::public.drop_kind[]);
  v_me uuid := (select auth.uid());
  v_roll double precision := random();
  v_amount integer;
  v_outcome text;
  v_reason text;
begin
  if exists (select 1 from public.drop_entries where drop_id = d.id and user_id = v_me) then
    raise exception 'Already claimed. No double-dipping 👀';
  end if;

  if d.kind = 'checkin' then
    v_amount := greatest(d.sats, 1);
    v_outcome := 'checkin';
    v_reason := d.title;
  elsif v_roll < 0.10 then
    v_amount := 1500; v_outcome := 'whale';  v_reason := 'Airdrop: whale allocation 🐋';
  elsif v_roll < 0.60 then
    v_amount := 500;  v_outcome := 'airdrop'; v_reason := 'Airdrop claimed 🪂';
  else
    v_amount := -300; v_outcome := 'rug';     v_reason := 'Rugged 🧶 (should have DYOR)';
  end if;

  insert into public.drop_entries (drop_id, user_id, payload, score)
  values (d.id, v_me, json_build_object('outcome', v_outcome)::jsonb, v_amount);
  insert into public.sats_ledger (user_id, amount, reason, source, ref)
  values (v_me, v_amount, v_reason, 'drop', 'drop:' || d.id);

  return json_build_object('outcome', v_outcome, 'amount', v_amount);
end;
$$;

-- Seed Phrase Recall: start (get 12 words), then submit within 3 minutes.
create or replace function public.drop_seed_start(p_drop_id smallint)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.drops := public.drop_require_open(p_drop_id, array['seed']::public.drop_kind[]);
  v_me uuid := (select auth.uid());
  e public.drop_entries;
  v_words text[];
  v_pool text[] := array[
    'sleigh', 'tinsel', 'reindeer', 'eggnog', 'bauble', 'pudding', 'mistletoe', 'stocking',
    'chimney', 'cracker', 'pavlova', 'prawn', 'snowman', 'carol', 'holly', 'candle',
    'gingerbread', 'elf', 'wreath', 'present', 'satoshi', 'ledger', 'wallet', 'block',
    'whale', 'moon', 'diamond', 'candy', 'bell', 'star', 'mango', 'beach',
    'cricket', 'thong', 'esky', 'stash', 'genesis', 'halving', 'hodl', 'pump'
  ];
begin
  select * into e from public.drop_entries where drop_id = d.id and user_id = v_me;
  if found then
    if e.score is not null then
      raise exception 'You''ve already had your go';
    end if;
    if now() > (e.payload ->> 'started_at')::timestamptz + interval '30 seconds' then
      raise exception 'Your 30 seconds are up. Type what you remember!';
    end if;
    -- Page refreshed during the memorise window: same words, same clock.
    return json_build_object('words', e.payload -> 'words', 'started_at', e.payload ->> 'started_at', 'server_now', now());
  end if;

  select array_agg(w order by random()) into v_words
    from (select w from unnest(v_pool) as w order by random() limit 12) s;

  insert into public.drop_entries (drop_id, user_id, payload)
  values (d.id, v_me, json_build_object('words', v_words, 'started_at', now())::jsonb);

  return json_build_object('words', to_json(v_words), 'started_at', now(), 'server_now', now());
end;
$$;

create or replace function public.drop_seed_submit(p_drop_id smallint, p_words text[])
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.drops;
  v_me uuid := (select auth.uid());
  e public.drop_entries;
  v_correct integer := 0;
  v_amount integer;
  i integer;
begin
  -- Allow a submit that lands just after closing if the game was started in time.
  if not public.is_approved() then
    raise exception 'Your account is waiting for approval' using errcode = '42501';
  end if;
  select * into d from public.drops where id = p_drop_id and kind = 'seed';
  if not found then raise exception 'That drop doesn''t exist'; end if;

  select * into e from public.drop_entries where drop_id = d.id and user_id = v_me for update;
  if not found then raise exception 'Start the game first'; end if;
  if e.score is not null then raise exception 'You''ve already had your go'; end if;
  if now() > (e.payload ->> 'started_at')::timestamptz + interval '3 minutes' then
    raise exception 'Too slow! Submissions close 3 minutes after you start';
  end if;

  for i in 1..12 loop
    if lower(trim(coalesce(p_words[i], ''))) = (e.payload -> 'words' ->> (i - 1)) then
      v_correct := v_correct + 1;
    end if;
  end loop;

  v_amount := v_correct * 50 + case when v_correct = 12 then 400 else 0 end;
  update public.drop_entries
     set score = v_correct,
         payload = payload || json_build_object('answer', p_words[1:12], 'submitted_at', now())::jsonb,
         updated_at = now()
   where drop_id = d.id and user_id = v_me;
  if v_amount > 0 then
    insert into public.sats_ledger (user_id, amount, reason, source, ref)
    values (v_me, v_amount, format('Seed Phrase Recall: %s/12', v_correct), 'drop', 'drop:' || d.id);
  end if;

  return json_build_object('correct', v_correct, 'amount', v_amount, 'words', e.payload -> 'words');
end;
$$;

-- Admin: settle a guess drop. Closest wins; re-settling replaces payouts.
create or replace function public.drop_settle(p_drop_id smallint, p_answer numeric)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.drops;
  v_ref text := 'drop:' || p_drop_id;
  n integer;
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  select * into d from public.drops where id = p_drop_id and kind = 'guess' for update;
  if not found then raise exception 'Only guess drops can be settled'; end if;
  if p_answer is null or p_answer < 0 then raise exception 'Enter the real answer'; end if;

  delete from public.sats_ledger where ref = v_ref;

  with ranked as (
    select e.user_id, e.guess,
           row_number() over (order by abs(e.guess - p_answer), e.updated_at) as rk
      from public.drop_entries e
      join public.profiles p on p.id = e.user_id and p.status = 'approved'
     where e.drop_id = d.id and e.guess is not null
  ), paid as (
    update public.drop_entries e
       set score = r.rk
      from ranked r
     where e.drop_id = d.id and e.user_id = r.user_id
    returning e.user_id, r.rk
  )
  insert into public.sats_ledger (user_id, amount, reason, source, ref)
  select user_id,
         case rk when 1 then 1000 when 2 then 600 when 3 then 400 else 50 end,
         left(case rk when 1 then '🥇 ' when 2 then '🥈 ' when 3 then '🥉 ' else '' end || d.title ||
              case when rk > 3 then ' (took part)' else '' end, 120),
         'drop', v_ref
    from paid;
  get diagnostics n = row_count;

  update public.drops set answer = p_answer, settled_at = now(),
         closes_at = coalesce(least(closes_at, now()), now())
   where id = d.id;
  return n;
end;
$$;

-- Admin: undo a settle (e.g. typo in the answer).
create or replace function public.drop_unsettle(p_drop_id smallint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  delete from public.sats_ledger where ref = 'drop:' || p_drop_id;
  update public.drop_entries set score = null where drop_id = p_drop_id;
  update public.drops set answer = null, settled_at = null where id = p_drop_id and kind = 'guess';
end;
$$;

-- Results for a drop, once it's safe to show them.
create or replace function public.drop_results(p_drop_id smallint)
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  d public.drops;
  v_me uuid := (select auth.uid());
begin
  if not public.is_approved() then
    raise exception 'Your account is waiting for approval' using errcode = '42501';
  end if;
  select * into d from public.drops where id = p_drop_id;
  if not found then return null; end if;

  if d.kind = 'guess' then
    return json_build_object(
      'entries', (select count(*) from public.drop_entries where drop_id = d.id and guess is not null),
      'answer', d.answer,
      'top', case when d.settled_at is null then '[]'::json else coalesce((
        select json_agg(t order by t.rank) from (
          select e.score as rank, p.display_name, e.guess as value, (e.user_id = v_me) as is_me
            from public.drop_entries e join public.profiles p on p.id = e.user_id
           where e.drop_id = d.id and e.score is not null and (e.score <= 10 or e.user_id = v_me)
        ) t), '[]'::json) end);
  elsif d.kind = 'seed' then
    return json_build_object(
      'entries', (select count(*) from public.drop_entries where drop_id = d.id and score is not null),
      'top', case when public.drop_is_open(d) then '[]'::json else coalesce((
        select json_agg(t order by t.value desc, t.at) from (
          select p.display_name, e.score as value, e.updated_at as at, (e.user_id = v_me) as is_me
            from public.drop_entries e join public.profiles p on p.id = e.user_id
           where e.drop_id = d.id and e.score is not null
           order by e.score desc, e.updated_at limit 10
        ) t), '[]'::json) end);
  elsif d.kind in ('airdrop', 'checkin') then
    return json_build_object(
      'entries', (select count(*) from public.drop_entries where drop_id = d.id),
      'tally', coalesce((
        select json_object_agg(o, n) from (
          select payload ->> 'outcome' as o, count(*) as n
            from public.drop_entries where drop_id = d.id group by 1
        ) t), '{}'::json));
  end if;
  return json_build_object('entries', 0);
end;
$$;

revoke execute on function public.sats_leaderboard(integer) from public, anon;
revoke execute on function public.admin_give_sats(uuid, integer, text) from public, anon;
revoke execute on function public.admin_delete_sats(bigint) from public, anon;
revoke execute on function public.drop_submit_guess(smallint, numeric) from public, anon;
revoke execute on function public.drop_claim(smallint) from public, anon;
revoke execute on function public.drop_seed_start(smallint) from public, anon;
revoke execute on function public.drop_seed_submit(smallint, text[]) from public, anon;
revoke execute on function public.drop_settle(smallint, numeric) from public, anon;
revoke execute on function public.drop_unsettle(smallint) from public, anon;
revoke execute on function public.drop_results(smallint) from public, anon;
grant execute on function public.sats_leaderboard(integer) to authenticated;
grant execute on function public.admin_give_sats(uuid, integer, text) to authenticated;
grant execute on function public.admin_delete_sats(bigint) to authenticated;
grant execute on function public.drop_submit_guess(smallint, numeric) to authenticated;
grant execute on function public.drop_claim(smallint) to authenticated;
grant execute on function public.drop_seed_start(smallint) to authenticated;
grant execute on function public.drop_seed_submit(smallint, text[]) to authenticated;
grant execute on function public.drop_settle(smallint, numeric) to authenticated;
grant execute on function public.drop_unsettle(smallint) to authenticated;
grant execute on function public.drop_results(smallint) to authenticated;
