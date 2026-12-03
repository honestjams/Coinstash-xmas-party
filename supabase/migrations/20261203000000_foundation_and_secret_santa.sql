-- =====================================================================
-- Coinstash Xmas Party — foundation + Secret Santa
-- =====================================================================

-- ---------- Roles ----------------------------------------------------
create type public.user_role as enum ('player', 'admin');

-- ---------- Profiles -------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text not null unique,
  display_name  text not null check (char_length(display_name) between 1 and 60),
  avatar_url    text,
  role          public.user_role not null default 'player',
  santa_opt_in  boolean not null default true,
  wishlist      text not null default '' check (char_length(wishlist) <= 2000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Everyone logged in can see everyone (names, avatars, wishlists).
create policy "profiles readable by staff"
  on public.profiles for select to authenticated
  using (true);

create policy "users update own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Column-level lock-down: users can never change their own role or email.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (display_name, avatar_url, santa_opt_in, wishlist) on public.profiles to authenticated;

-- ---------- Helpers --------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- ---------- Only @coinstash.com.au can sign up -----------------------
-- Enforced in the database, so it can't be bypassed by calling the
-- Supabase Auth API directly. The UI also validates for a nicer error.
create or replace function public.enforce_coinstash_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is null
     or lower(new.email) !~ '^[a-z0-9._%+-]+@coinstash\.com\.au$' then
    raise exception 'Only @coinstash.com.au email addresses can join the party'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger enforce_coinstash_email
  before insert or update of email on auth.users
  for each row execute function public.enforce_coinstash_email();

-- ---------- Auto-create profile on signup ----------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    initcap(replace(split_part(new.email, '@', 1), '.', ' '))
  );

  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    lower(new.email),
    left(v_name, 60),
    case when lower(new.email) = 'josh@coinstash.com.au'
         then 'admin'::public.user_role
         else 'player'::public.user_role end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Party settings (single row) ------------------------------
create table public.app_settings (
  id              boolean primary key default true check (id),
  party_starts_at timestamptz not null default '2026-12-11 10:00:00+10',
  santa_budget    text not null default '$30',
  santa_note      text not null default 'Bring your wrapped gift on the day. No names on the tag!',
  santa_drawn_at  timestamptz,
  updated_at      timestamptz not null default now()
);

insert into public.app_settings (id) values (true);

alter table public.app_settings enable row level security;

create policy "settings readable by staff"
  on public.app_settings for select to authenticated
  using (true);

create policy "admins update settings"
  on public.app_settings for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

revoke insert, update, delete on public.app_settings from anon, authenticated;
grant update (party_starts_at, santa_budget, santa_note) on public.app_settings to authenticated;

create trigger app_settings_set_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

-- ---------- Secret Santa ---------------------------------------------
create table public.santa_pairs (
  giver_id    uuid primary key references public.profiles (id) on delete cascade,
  receiver_id uuid not null unique references public.profiles (id) on delete cascade,
  gift_ready  boolean not null default false,
  created_at  timestamptz not null default now(),
  check (giver_id <> receiver_id)
);

alter table public.santa_pairs enable row level security;

-- You can only ever see YOUR OWN assignment. Not even admins can read
-- other pairs, so the organiser's own surprise isn't spoiled.
create policy "givers see own assignment"
  on public.santa_pairs for select to authenticated
  using (giver_id = (select auth.uid()));

create policy "givers mark gift ready"
  on public.santa_pairs for update to authenticated
  using (giver_id = (select auth.uid()))
  with check (giver_id = (select auth.uid()));

revoke insert, update, delete on public.santa_pairs from anon, authenticated;
grant update (gift_ready) on public.santa_pairs to authenticated;

-- Admin-only draw. Shuffles everyone who opted in and links them in a
-- single loop (A→B→C→…→A). A single loop guarantees nobody draws
-- themselves and, with 3+ people, nobody gets a "swap" pair.
create or replace function public.run_santa_draw(p_force boolean default false)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
  v_n   integer;
begin
  if not public.is_admin() then
    raise exception 'Only admins can run the draw' using errcode = '42501';
  end if;

  if exists (select 1 from public.santa_pairs) and not p_force then
    raise exception 'The draw has already been run. Re-run with force to reshuffle everyone.';
  end if;

  select array_agg(id order by random())
    into v_ids
    from public.profiles
   where santa_opt_in;

  v_n := coalesce(array_length(v_ids, 1), 0);
  if v_n < 3 then
    raise exception 'Need at least 3 people opted in to draw (currently %)', v_n;
  end if;

  delete from public.santa_pairs where true;

  insert into public.santa_pairs (giver_id, receiver_id)
  select v_ids[i], v_ids[(i % v_n) + 1]
    from generate_series(1, v_n) as i;

  update public.app_settings set santa_drawn_at = now() where id;

  return v_n;
end;
$$;

-- Admin overview without revealing who has whom.
create or replace function public.santa_summary()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can view the Santa summary' using errcode = '42501';
  end if;

  return json_build_object(
    'drawn_at',    (select santa_drawn_at from public.app_settings where id),
    'opted_in',    (select count(*) from public.profiles where santa_opt_in),
    'paired',      (select count(*) from public.santa_pairs),
    'gifts_ready', (select count(*) from public.santa_pairs where gift_ready),
    'missing_from_draw', coalesce((
      select json_agg(p.display_name order by p.display_name)
        from public.profiles p
       where p.santa_opt_in
         and not exists (select 1 from public.santa_pairs s where s.giver_id = p.id)
    ), '[]'::json)
  );
end;
$$;

-- Function permissions: logged-in users only.
revoke execute on function public.run_santa_draw(boolean) from public, anon;
revoke execute on function public.santa_summary() from public, anon;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.enforce_coinstash_email() from public, anon, authenticated;
grant execute on function public.run_santa_draw(boolean) to authenticated;
grant execute on function public.santa_summary() to authenticated;
grant execute on function public.is_admin() to authenticated;
