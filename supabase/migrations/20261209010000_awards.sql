-- =====================================================================
-- Awards: one vote per category per person, no self-votes, results
-- hidden from everyone (admin included) until revealed one-by-one.
-- =====================================================================

alter table public.app_settings
  add column awards_voting_open boolean not null default false;
grant update (awards_voting_open) on public.app_settings to authenticated;

create table public.awards (
  id          smallint generated always as identity primary key,
  emoji       text not null,
  title       text not null,
  description text not null,
  sort_order  smallint not null default 0,
  revealed_at timestamptz
);

alter table public.awards enable row level security;
create policy "approved staff read awards"
  on public.awards for select to authenticated
  using ((select public.is_approved()));
revoke insert, update, delete on public.awards from anon, authenticated;

create table public.award_votes (
  award_id   smallint not null references public.awards (id) on delete cascade,
  voter_id   uuid not null references public.profiles (id) on delete cascade,
  nominee_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (award_id, voter_id),
  check (voter_id <> nominee_id)
);
create index award_votes_nominee_idx on public.award_votes (award_id, nominee_id);
create index award_votes_voter_idx on public.award_votes (voter_id);
create index award_votes_nominee_fk_idx on public.award_votes (nominee_id);

alter table public.award_votes enable row level security;
-- You can only ever see your own ballot.
create policy "voters read own votes"
  on public.award_votes for select to authenticated
  using (voter_id = (select auth.uid()) and (select public.is_approved()));
revoke insert, update, delete on public.award_votes from anon, authenticated;

-- Cast or change a vote (writes go through here so every rule is enforced).
create or replace function public.cast_award_vote(p_award_id smallint, p_nominee_id uuid)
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
  if not (select awards_voting_open from public.app_settings where id) then
    raise exception 'Voting is closed';
  end if;
  if p_nominee_id = v_me then
    raise exception 'Nice try. You can''t vote for yourself 😅';
  end if;
  if not exists (select 1 from public.profiles where id = p_nominee_id and status = 'approved') then
    raise exception 'That person isn''t on the list';
  end if;
  if not exists (select 1 from public.awards where id = p_award_id and revealed_at is null) then
    raise exception 'That award isn''t open for votes';
  end if;

  insert into public.award_votes (award_id, voter_id, nominee_id)
  values (p_award_id, v_me, p_nominee_id)
  on conflict (award_id, voter_id)
  do update set nominee_id = excluded.nominee_id, created_at = now();
end;
$$;

-- Vote counts only (no names) so the host can see turnout.
create or replace function public.award_turnout()
returns table (award_id smallint, votes bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, count(v.voter_id)
    from public.awards a
    left join public.award_votes v on v.award_id = a.id
   where public.is_approved()
   group by a.id;
$$;

-- Winners of REVEALED awards only (ties all win).
create or replace function public.award_winners()
returns table (award_id smallint, winner_names text[], votes bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with tallies as (
    select v.award_id, v.nominee_id, count(*) as votes
      from public.award_votes v
      join public.awards a on a.id = v.award_id and a.revealed_at is not null
     group by v.award_id, v.nominee_id
  ), ranked as (
    select t.*, rank() over (partition by t.award_id order by t.votes desc) as rnk
      from tallies t
  )
  select r.award_id, array_agg(p.display_name order by p.display_name), max(r.votes)
    from ranked r join public.profiles p on p.id = r.nominee_id
   where r.rnk = 1 and public.is_approved()
   group by r.award_id;
$$;

-- Admin: reveal the next award (in sort order), or un-reveal all.
create or replace function public.reveal_next_award()
returns smallint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id smallint;
begin
  if not public.is_admin() then
    raise exception 'Only admins can reveal awards' using errcode = '42501';
  end if;
  select id into v_id from public.awards
   where revealed_at is null order by sort_order, id limit 1;
  if v_id is null then raise exception 'All awards have been revealed'; end if;
  update public.awards set revealed_at = now() where id = v_id;
  update public.app_settings set awards_voting_open = false where id;
  return v_id;
end;
$$;

create or replace function public.reset_award_reveals()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can reset reveals' using errcode = '42501';
  end if;
  update public.awards set revealed_at = null where revealed_at is not null;
end;
$$;

revoke execute on function public.cast_award_vote(smallint, uuid) from public, anon;
revoke execute on function public.award_turnout() from public, anon;
revoke execute on function public.award_winners() from public, anon;
revoke execute on function public.reveal_next_award() from public, anon;
revoke execute on function public.reset_award_reveals() from public, anon;
grant execute on function public.cast_award_vote(smallint, uuid) to authenticated;
grant execute on function public.award_turnout() to authenticated;
grant execute on function public.award_winners() to authenticated;
grant execute on function public.reveal_next_award() to authenticated;
grant execute on function public.reset_award_reveals() to authenticated;

insert into public.awards (emoji, title, description, sort_order) values
  ('🌱', 'Fresh Mint',                       'Rookie of the year. Newest wallet, biggest gains.', 10),
  ('👻', 'The Satoshi Award',                'Most mysterious. Camera off, legend status on.', 20),
  ('🪤', 'Rug Puller',                       'Most likely to say "I''ll do it today" and vanish.', 30),
  ('🧻', 'Paper Hands',                      'First to panic when something breaks.', 40),
  ('⛽', 'Gas Fee Award',                    'Most expensive mistake of the year. We''ve all been there.', 50),
  ('🌙', 'Most Likely to Reply on Slack at 2am', 'Sleep is for bear markets.', 60),
  ('📈', 'Most Bullish Outfit',              'Best dressed at the party. Judged on the day.', 70),
  ('💎', 'Diamond Hands',                    'Held strong through the toughest moments of 2026.', 80),
  ('🐋', 'Whale of the Year',                'MVP. The one who moved the market.', 90);
