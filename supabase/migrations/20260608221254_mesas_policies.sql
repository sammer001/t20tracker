-- Membership check that bypasses RLS (avoids policy recursion on mesa_members)
create or replace function public.is_mesa_member(_mesa_id uuid)
returns boolean language sql security definer stable
set search_path = public as $$
  select exists (
    select 1 from public.mesa_members
    where mesa_id = _mesa_id and user_id = auth.uid()
  );
$$;

-- GM check that bypasses RLS
create or replace function public.is_mesa_mestre(_mesa_id uuid)
returns boolean language sql security definer stable
set search_path = public as $$
  select exists (
    select 1 from public.mesas
    where id = _mesa_id and mestre_id = auth.uid()
  );
$$;

-- mesas
create policy "mesas_select" on public.mesas for select
  using (mestre_id = auth.uid() or public.is_mesa_member(id));
create policy "mesas_insert" on public.mesas for insert
  with check (mestre_id = auth.uid());
create policy "mesas_update" on public.mesas for update
  using (mestre_id = auth.uid()) with check (mestre_id = auth.uid());
create policy "mesas_delete" on public.mesas for delete
  using (mestre_id = auth.uid());

-- mesa_members
create policy "members_select" on public.mesa_members for select
  using (public.is_mesa_member(mesa_id));
create policy "members_insert" on public.mesa_members for insert
  with check (user_id = auth.uid());
create policy "members_update" on public.mesa_members for update
  using (user_id = auth.uid() or public.is_mesa_mestre(mesa_id))
  with check (user_id = auth.uid() or public.is_mesa_mestre(mesa_id));
create policy "members_delete" on public.mesa_members for delete
  using (user_id = auth.uid() or public.is_mesa_mestre(mesa_id));

-- profiles
create policy "profiles_select" on public.profiles for select
  using (auth.role() = 'authenticated');
create policy "profiles_update" on public.profiles for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
