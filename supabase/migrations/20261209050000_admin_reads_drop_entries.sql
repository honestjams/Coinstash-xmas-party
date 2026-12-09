-- Admin sees entry counts per drop on the Game tab.
create policy "admin reads all drop entries" on public.drop_entries
  for select to authenticated using (public.is_admin());
