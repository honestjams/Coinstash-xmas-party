-- =====================================================================
-- Secret Missions + seed data for the day (drops schedule, bingo
-- prompts, missions). Missions are open while the 'missions' drop is.
-- =====================================================================

create table public.missions (
  id     smallint generated always as identity primary key,
  text   text not null check (char_length(text) between 1 and 160),
  sats   integer not null default 300 check (sats between 1 and 10000),
  active boolean not null default true
);
alter table public.missions enable row level security;
-- Mission text is only exposed through your own assignments (below).
revoke all on public.missions from anon, authenticated;

create type public.mission_status as enum ('assigned', 'claimed', 'confirmed', 'rejected');

create table public.mission_assignments (
  user_id      uuid not null references public.profiles (id) on delete cascade,
  mission_id   smallint not null references public.missions (id) on delete cascade,
  status       public.mission_status not null default 'assigned',
  witness_id   uuid references public.profiles (id) on delete set null,
  claimed_at   timestamptz,
  resolved_at  timestamptz,
  primary key (user_id, mission_id),
  check (witness_id is null or witness_id <> user_id)
);
create index mission_assignments_witness_idx on public.mission_assignments (witness_id) where status = 'claimed';
create index mission_assignments_mission_idx on public.mission_assignments (mission_id);
alter table public.mission_assignments enable row level security;
revoke all on public.mission_assignments from anon, authenticated;

create or replace function public.missions_open()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select public.drop_is_open(d) from public.drops d where kind = 'missions' order by id limit 1), false);
$$;

-- Your missions (3 handed out on first look once missions are open) plus
-- the claims waiting for YOU to confirm as a witness.
create or replace function public.missions_mine()
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_open boolean := public.missions_open();
  v_drop public.drops;
begin
  if not public.is_approved() then
    raise exception 'Your account is waiting for approval' using errcode = '42501';
  end if;
  select * into v_drop from public.drops where kind = 'missions' order by id limit 1;

  if v_open and not exists (select 1 from public.mission_assignments where user_id = v_me) then
    perform pg_advisory_xact_lock(hashtext('missions:' || v_me));
    if not exists (select 1 from public.mission_assignments where user_id = v_me) then
      -- Prefer the missions handed out least so far, so they spread around.
      insert into public.mission_assignments (user_id, mission_id)
      select v_me, m.id
        from public.missions m
        left join public.mission_assignments a on a.mission_id = m.id
       where m.active
       group by m.id
       order by count(a.user_id), random()
       limit 3;
    end if;
  end if;

  return json_build_object(
    'open', v_open,
    'opens_at', v_drop.opens_at,
    'closes_at', v_drop.closes_at,
    'missions', coalesce((
      select json_agg(json_build_object(
               'mission_id', m.id, 'text', m.text, 'sats', m.sats, 'status', a.status,
               'witness_id', a.witness_id, 'witness_name', w.display_name
             ) order by m.id)
        from public.mission_assignments a
        join public.missions m on m.id = a.mission_id
        left join public.profiles w on w.id = a.witness_id
       where a.user_id = v_me), '[]'::json),
    'to_confirm', coalesce((
      select json_agg(json_build_object(
               'user_id', a.user_id, 'mission_id', a.mission_id, 'display_name', p.display_name,
               'text', m.text, 'claimed_at', a.claimed_at
             ) order by a.claimed_at)
        from public.mission_assignments a
        join public.missions m on m.id = a.mission_id
        join public.profiles p on p.id = a.user_id and p.status = 'approved'
       where a.witness_id = v_me and a.status = 'claimed'), '[]'::json)
  );
end;
$$;

-- "I did it! Ask <witness> to confirm."
create or replace function public.mission_claim(p_mission_id smallint, p_witness_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if not public.is_approved() then
    raise exception 'Your account is waiting for approval' using errcode = '42501';
  end if;
  if not public.missions_open() then
    raise exception 'Missions are closed';
  end if;
  if p_witness_id = v_me then
    raise exception 'You can''t be your own witness 🙃';
  end if;
  if not exists (select 1 from public.profiles where id = p_witness_id and status = 'approved') then
    raise exception 'Pick a witness from the list';
  end if;
  update public.mission_assignments
     set status = 'claimed', witness_id = p_witness_id, claimed_at = now(), resolved_at = null
   where user_id = v_me and mission_id = p_mission_id and status in ('assigned', 'rejected', 'claimed');
  if not found then
    raise exception 'That mission isn''t yours or is already done';
  end if;
end;
$$;

-- Witness says yes (Sats paid) or "didn't happen".
create or replace function public.mission_confirm(p_user_id uuid, p_mission_id smallint, p_ok boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_sats integer;
  v_text text;
begin
  if not public.is_approved() then
    raise exception 'Your account is waiting for approval' using errcode = '42501';
  end if;
  update public.mission_assignments
     set status = case when p_ok then 'confirmed'::public.mission_status else 'rejected'::public.mission_status end,
         resolved_at = now()
   where user_id = p_user_id and mission_id = p_mission_id and witness_id = v_me and status = 'claimed';
  if not found then
    raise exception 'Nothing to confirm here';
  end if;
  if p_ok then
    select sats, text into v_sats, v_text from public.missions where id = p_mission_id;
    insert into public.sats_ledger (user_id, amount, reason, source, ref)
    values (p_user_id, v_sats, left('Mission: ' || v_text, 120), 'mission', 'mission:' || p_mission_id)
    on conflict do nothing;
  end if;
end;
$$;

-- Admin overview: how many missions are done per person (no mission text).
create or replace function public.mission_standings(p_limit integer default 20)
returns table (user_id uuid, display_name text, confirmed bigint, claimed bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name,
         count(*) filter (where a.status = 'confirmed'),
         count(*) filter (where a.status = 'claimed')
    from public.mission_assignments a
    join public.profiles p on p.id = a.user_id and p.status = 'approved'
   where public.is_approved()
   group by p.id, p.display_name
  having count(*) filter (where a.status in ('confirmed', 'claimed')) > 0
   order by 3 desc, 4 desc, p.display_name
   limit least(greatest(p_limit, 1), 200);
$$;

-- Auto awards shown on the leaderboard (Top Stasher, Quiz Master, ...).
create or replace function public.auto_awards()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.is_approved() then null else json_build_object(
    'top_stasher', (select json_build_object('name', display_name, 'value', sats)
                      from public.sats_leaderboard(1) where sats > 0),
    'quiz_master', (select json_build_object('name', display_name, 'value', points)
                      from public.quiz_leaderboard(1) where points > 0),
    'bingo_champion', (select json_build_object('name', display_name, 'value', squares)
                         from public.bingo_standings(1)),
    'mission_impossible', (select json_build_object('name', display_name, 'value', confirmed)
                             from public.mission_standings(1) where confirmed > 0),
    'oracle', (select json_build_object('name', p.display_name, 'value', e.guess)
                 from public.drops d
                 join public.drop_entries e on e.drop_id = d.id and e.score = 1
                 join public.profiles p on p.id = e.user_id
                where d.slug = 'price-oracle' and d.settled_at is not null
                limit 1)
  ) end;
$$;

revoke execute on function public.missions_open() from public, anon;
revoke execute on function public.missions_mine() from public, anon;
revoke execute on function public.mission_claim(smallint, uuid) from public, anon;
revoke execute on function public.mission_confirm(uuid, smallint, boolean) from public, anon;
revoke execute on function public.mission_standings(integer) from public, anon;
revoke execute on function public.auto_awards() from public, anon;
grant execute on function public.missions_open() to authenticated;
grant execute on function public.missions_mine() to authenticated;
grant execute on function public.mission_claim(smallint, uuid) to authenticated;
grant execute on function public.mission_confirm(uuid, smallint, boolean) to authenticated;
grant execute on function public.mission_standings(integer) to authenticated;
grant execute on function public.auto_awards() to authenticated;

-- ---------- Seed: the day's schedule (Thu 11 Dec 2026, Brisbane time) -----
insert into public.drops (slug, kind, emoji, title, blurb, unit, sats, opens_at, closes_at, sort_order) values
  ('genesis-block', 'checkin', '🧱', 'Genesis Block',
   'You made it! Claim your first 100 Sats, grab a HODL bauble from Josh and check your secret missions.',
   '', 100, '2026-12-11 10:00+10', '2026-12-11 13:00+10', 10),
  ('photo-bingo', 'bingo', '📸', 'Photo Bingo',
   'Snap a photo for each square. 50 Sats a square, 200 a line, big bonuses for the first line and first full card.',
   '', 0, '2026-12-11 10:00+10', '2026-12-11 16:30+10', 20),
  ('secret-missions', 'missions', '🕵️', 'Secret Missions',
   'Three secret missions, all day. Pull one off in front of a witness and they confirm it.',
   '', 0, '2026-12-11 10:00+10', '2026-12-11 16:30+10', 30),
  ('price-oracle', 'guess', '🔮', 'Price Oracle',
   'What will BTC be at 4:00pm, in AUD? Closest guess wins 1,000 Sats. Guesses lock at 11:30.',
   'AUD', 0, '2026-12-11 10:30+10', '2026-12-11 11:30+10', 40),
  ('seed-phrase', 'seed', '🧠', 'Seed Phrase Recall',
   '12 words. 30 seconds to memorise. Type them back in order. 50 Sats a word, +400 for a perfect 12.',
   '', 0, '2026-12-11 11:30+10', '2026-12-11 12:30+10', 50),
  ('airdrop-or-rug', 'airdrop', '🪂', 'Airdrop or Rug?',
   'One button. Most people get an airdrop. Some get a whale allocation. Some get rugged. DYOR.',
   '', 0, '2026-12-11 12:30+10', '2026-12-11 14:00+10', 60),
  ('diamond-hands', 'manual', '💎', 'Diamond Hands',
   'Hold a full glass at arm''s length. Last one standing wins Sats from the host.',
   '', 0, '2026-12-11 14:30+10', '2026-12-11 15:00+10', 70),
  ('market-cap', 'guess', '🍬', 'Guess the Market Cap',
   'How many lollies are in the jar? Closest guess wins 1,000 Sats.',
   'lollies', 0, '2026-12-11 15:00+10', '2026-12-11 15:45+10', 80),
  ('hodl-check', 'manual', '🎄', 'HODL Check',
   'Still holding your bauble? Show Josh for HODL Sats. Paper hands get nothing.',
   '', 0, '2026-12-11 16:00+10', '2026-12-11 16:30+10', 90);

insert into public.bingo_prompts (emoji, prompt) values
  ('👀', 'Laser-eyes selfie'),
  ('📈', 'Someone checking charts at the party'),
  ('🍕', 'A candlestick chart made of food'),
  ('🚀', 'Someone mid "to the moon"'),
  ('💬', 'Someone on Slack mid-party'),
  ('🤝', 'Selfie with a founder'),
  ('🎅', 'The best Santa hat in the room'),
  ('🧶', 'The ugliest Christmas jumper'),
  ('🍹', 'A cheers with 5+ glasses'),
  ('🦐', 'A prawn (bonus if it''s on the barbie)'),
  ('🎁', 'Someone opening their Secret Santa gift'),
  ('🐋', 'Your best whale impression'),
  ('💎', 'Diamond hands pose'),
  ('🧻', 'Paper hands pose'),
  ('🎄', 'Group photo in front of the tree'),
  ('🕶️', 'Someone wearing sunnies indoors'),
  ('📱', 'Someone showing the Coinstash app'),
  ('🥧', 'The last mince pie'),
  ('🤳', 'A selfie with someone from another team'),
  ('🪩', 'Someone busting a move'),
  ('😴', 'Someone who needs a nap'),
  ('🏆', 'Someone holding a trophy (any trophy)'),
  ('🔔', 'Jingle bells in the wild'),
  ('🧾', 'The receipt for the most expensive drink'),
  ('🙌', 'A HODL bauble still in hand after lunch'),
  ('🤡', 'Your best "I just got rugged" face'),
  ('🎤', 'Someone singing a carol'),
  ('🌞', 'Proof of Aussie summer Christmas');

insert into public.missions (text, sats) values
  ('Get someone to say "WAGMI" without saying it first yourself', 300),
  ('Get someone to say "to the moon"', 300),
  ('Start a toast to "number go up"', 400),
  ('Get someone to explain what a blockchain is, unprompted by the word "blockchain"', 400),
  ('Get someone to admit their worst ever trade', 400),
  ('Get someone to say "gm" after 3pm', 300),
  ('Get someone to call something "bullish" that definitely isn''t', 300),
  ('Use the phrase "few understand" in a serious conversation', 300),
  ('Get someone to do a laser-eyes pose', 300),
  ('Get someone to rate the food out of 100 like it''s a token', 300),
  ('Start a "HODL" chant with at least 3 people', 500),
  ('Get someone to call you "ser"', 400),
  ('Convince someone you were "early" to something ridiculous', 400),
  ('Sneak the word "rugpull" into a chat with someone from leadership', 500),
  ('Get a high five from someone you''ve never worked with directly', 300),
  ('Get two people to debate the best Christmas movie for 60 seconds', 400),
  ('Get someone to say "this is not financial advice"', 300),
  ('Get someone to try on your Santa hat (or any hat)', 300),
  ('Make someone laugh so hard they snort', 500),
  ('Get someone to sing one line of a Christmas carol', 400);
