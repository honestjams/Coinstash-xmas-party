-- =====================================================================
-- Signup approval + admin delete/block
-- Context: email confirmation is off, so anyone could register any
-- @coinstash.com.au address (and someone scripted ~12 fake accounts).
-- Now every new account is 'pending' until an admin approves it, and
-- pending accounts can read NOTHING but their own profile row.
-- =====================================================================

create type public.member_status as enum ('pending', 'approved');

alter table public.profiles
  add column status      public.member_status not null default 'pending',
  add column approved_at timestamptz,
  add column approved_by uuid references public.profiles (id) on delete set null;

-- Existing accounts: only the admin is trusted. Everyone else must be
-- re-approved (this immediately locks out the fake accounts).
update public.profiles set status = 'approved', approved_at = now() where role = 'admin';

-- These helpers are SECURITY DEFINER so they can read profiles without
-- tripping the profiles RLS policy (which itself calls them).
create or replace function public.is_approved()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and status = 'approved'
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin' and status = 'approved'
  );
$$;

revoke execute on function public.is_approved() from public, anon;
grant execute on function public.is_approved() to authenticated;

-- ---------- Tighten RLS --------------------------------------------------
drop policy "profiles readable by staff" on public.profiles;
create policy "approved staff read profiles; everyone reads own"
  on public.profiles for select to authenticated
  using ((select public.is_approved()) or id = (select auth.uid()));

drop policy "users update own profile" on public.profiles;
create policy "approved users update own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) and (select public.is_approved()))
  with check (id = (select auth.uid()));

-- avatar_url isn't used by the app; don't leave a writable field lying around.
revoke update (avatar_url) on public.profiles from authenticated;

drop policy "settings readable by staff" on public.app_settings;
create policy "approved staff read settings"
  on public.app_settings for select to authenticated
  using ((select public.is_approved()));

drop policy "givers see own assignment" on public.santa_pairs;
create policy "approved givers see own assignment"
  on public.santa_pairs for select to authenticated
  using (giver_id = (select auth.uid()) and (select public.is_approved()));

drop policy "givers mark gift ready" on public.santa_pairs;
create policy "approved givers mark gift ready"
  on public.santa_pairs for update to authenticated
  using (giver_id = (select auth.uid()) and (select public.is_approved()))
  with check (giver_id = (select auth.uid()));

-- ---------- Blocklist ----------------------------------------------------
create table public.blocked_emails (
  email      text primary key,
  blocked_at timestamptz not null default now(),
  blocked_by uuid references public.profiles (id) on delete set null
);
alter table public.blocked_emails enable row level security;
create policy "admins read blocklist"
  on public.blocked_emails for select to authenticated
  using ((select public.is_admin()));
create policy "admins unblock"
  on public.blocked_emails for delete to authenticated
  using ((select public.is_admin()));
revoke insert, update on public.blocked_emails from anon, authenticated;
revoke all on public.blocked_emails from anon;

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
  if exists (select 1 from public.blocked_emails where email = lower(new.email)) then
    raise exception 'This email address has been blocked'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

-- ---------- New signups start pending (admin email auto-approved) --------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name     text;
  v_is_admin boolean := lower(new.email) = 'josh@coinstash.com.au';
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    initcap(replace(split_part(new.email, '@', 1), '.', ' '))
  );

  insert into public.profiles (id, email, display_name, role, status, approved_at)
  values (
    new.id,
    lower(new.email),
    left(v_name, 60),
    case when v_is_admin then 'admin'::public.user_role else 'player'::public.user_role end,
    case when v_is_admin then 'approved'::public.member_status else 'pending'::public.member_status end,
    case when v_is_admin then now() end
  );
  return new;
end;
$$;

-- ---------- Admin actions ------------------------------------------------
create or replace function public.admin_approve_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can approve sign-ups' using errcode = '42501';
  end if;
  update public.profiles
     set status = 'approved', approved_at = now(), approved_by = (select auth.uid())
   where id = p_user_id;
  if not found then raise exception 'User not found'; end if;
end;
$$;

create or replace function public.admin_delete_user(p_user_id uuid, p_block boolean default true)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
begin
  if not public.is_admin() then
    raise exception 'Only admins can delete accounts' using errcode = '42501';
  end if;
  if p_user_id = (select auth.uid()) then
    raise exception 'You can''t delete your own account';
  end if;

  select email into v_email from auth.users where id = p_user_id;
  if v_email is null then raise exception 'User not found'; end if;

  if p_block then
    insert into public.blocked_emails (email, blocked_by)
    values (lower(v_email), (select auth.uid()))
    on conflict (email) do nothing;
  end if;

  -- Cascades to profiles, santa_pairs, votes, quiz answers, etc.
  delete from auth.users where id = p_user_id;
end;
$$;

revoke execute on function public.admin_approve_user(uuid) from public, anon;
revoke execute on function public.admin_delete_user(uuid, boolean) from public, anon;
grant execute on function public.admin_approve_user(uuid) to authenticated;
grant execute on function public.admin_delete_user(uuid, boolean) to authenticated;

-- ---------- Santa only includes approved staff ---------------------------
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

  select array_agg(id order by random()) into v_ids
    from public.profiles
   where santa_opt_in and status = 'approved';

  v_n := coalesce(array_length(v_ids, 1), 0);
  if v_n < 3 then
    raise exception 'Need at least 3 approved people opted in to draw (currently %)', v_n;
  end if;

  delete from public.santa_pairs where true;
  insert into public.santa_pairs (giver_id, receiver_id)
  select v_ids[i], v_ids[(i % v_n) + 1] from generate_series(1, v_n) as i;
  update public.app_settings set santa_drawn_at = now() where id;
  return v_n;
end;
$$;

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
    'opted_in',    (select count(*) from public.profiles where santa_opt_in and status = 'approved'),
    'paired',      (select count(*) from public.santa_pairs),
    'gifts_ready', (select count(*) from public.santa_pairs where gift_ready),
    'missing_from_draw', coalesce((
      select json_agg(p.display_name order by p.display_name)
        from public.profiles p
       where p.santa_opt_in and p.status = 'approved'
         and not exists (select 1 from public.santa_pairs s where s.giver_id = p.id)
    ), '[]'::json),
    'broken_links', (
      select count(*) from public.profiles p
       where p.status = 'approved'
         and exists (select 1 from public.santa_pairs s where s.giver_id = p.id)
         and not exists (select 1 from public.santa_pairs s where s.receiver_id = p.id)
    )
  );
end;
$$;
