-- Harden mesa_members against a Data API bypass of the join_mesa "trava de seguranca".
--
-- Before this migration the RLS policies let an authenticated user write
-- mesa_members rows directly through PostgREST, sidestepping join_mesa:
--   * members_insert (user_id = auth.uid()) allowed INSERTing a membership with
--     NO invite code, into ANY mesa (even archived), with an ARBITRARY
--     character_id the caller does not own;
--   * members_update (user_id = auth.uid() OR is_mesa_mestre) allowed a member to
--     repoint their character_id at someone else's character, or self-escalate
--     role to 'mestre'.
--
-- Character ownership was only enforced inside join_mesa. This migration makes it
-- a reusable SECURITY DEFINER check, routes every membership write through
-- SECURITY DEFINER functions (join_mesa for joining, set_my_character for swapping
-- characters), and revokes direct INSERT/UPDATE on mesa_members from the API
-- roles. The replacement policies keep the same constraints as defense-in-depth,
-- in case those grants are ever restored.

-- Character ownership check. text user_id mirrors characters.user_id (see join_mesa).
-- plpgsql so the body is NOT validated at migration time: public.characters is
-- created later by Prisma, after these Supabase migrations run.
create or replace function public.owns_character(_character_id text)
returns boolean language plpgsql security definer stable
set search_path = public as $$
begin
  return exists (
    select 1 from public.characters
    where id = _character_id and user_id = auth.uid()::text
  );
end;
$$;

-- Sanctioned change-character flow: a member swaps their own membership to a
-- character they own. Never touches role. Removes any need for a direct UPDATE.
create or replace function public.set_my_character(_mesa_id uuid, _character_id text)
returns public.mesa_members language plpgsql security definer
set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_member public.mesa_members;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if not public.is_mesa_member(_mesa_id) then raise exception 'not_a_member'; end if;
  if _character_id is not null and not public.owns_character(_character_id) then
    raise exception 'character_not_owned';
  end if;

  update public.mesa_members
     set character_id = _character_id
   where mesa_id = _mesa_id and user_id = v_uid
  returning * into v_member;
  return v_member;
end;
$$;

-- Route all membership writes through the SECURITY DEFINER functions above:
-- forbid direct INSERT/UPDATE on mesa_members from the Data API roles. The
-- functions run as their owner and bypass RLS, so create_mesa / join_mesa /
-- set_my_character are unaffected; service_role (admin tooling) also keeps access.
revoke insert, update on public.mesa_members from authenticated, anon;

-- Replacement policies (defense-in-depth; only reachable if the grants above are
-- ever restored). Any non-null character_id must be owned by the caller, and a
-- non-mestre row may never carry role 'mestre' (no self-escalation).
drop policy if exists "members_insert" on public.mesa_members;
create policy "members_insert" on public.mesa_members for insert
  with check (
    user_id = auth.uid()
    and role = 'jogador'
    and (character_id is null or public.owns_character(character_id))
  );

drop policy if exists "members_update" on public.mesa_members;
create policy "members_update" on public.mesa_members for update
  using (user_id = auth.uid() or public.is_mesa_mestre(mesa_id))
  with check (
    (user_id = auth.uid() or public.is_mesa_mestre(mesa_id))
    and (character_id is null or public.owns_character(character_id))
    and (public.is_mesa_mestre(mesa_id) or role = 'jogador')
  );
