-- Email confirmation is OFF for this project (the built-in Supabase mailer
-- only delivers to org members), so password-reset emails won't reach staff.
-- Instead, an admin can set a temporary password for someone who's locked out.
create or replace function public.admin_set_password(p_user_id uuid, p_password text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can reset passwords' using errcode = '42501';
  end if;
  if p_password is null or char_length(p_password) < 8 then
    raise exception 'Temporary password must be at least 8 characters';
  end if;

  update auth.users
     set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
         updated_at = now()
   where id = p_user_id;

  if not found then
    raise exception 'User not found';
  end if;
end;
$$;

revoke execute on function public.admin_set_password(uuid, text) from public, anon;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
