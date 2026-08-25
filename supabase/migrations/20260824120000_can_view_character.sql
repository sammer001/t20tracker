-- Lets a mestre view (read-only) the full sheet of a player's character that
-- is currently linked to one of their mesas, via mesa_members.character_id.
-- Mirrors owns_character()'s shape (harden_mesa_members.sql): plpgsql so the
-- body isn't validated at migration time, since public.characters is created
-- later by Prisma, after these Supabase migrations run.
--
-- Only an authorization CHECK — the actual sheet data is still fetched
-- server-side via Prisma (BYPASSRLS), same pattern as entitledBooks() gating
-- POST /api/characters. No RLS policy is added on characters/character_classes/
-- character_inventory, so this opens no new PostgREST read surface.
create or replace function public.can_view_character(_character_id text)
returns boolean language plpgsql security definer stable
set search_path = public as $$
begin
  return exists (
    select 1
    from public.mesa_members mm
    join public.mesas m on m.id = mm.mesa_id
    where mm.character_id = _character_id
      and m.mestre_id = auth.uid()
  );
end;
$$;

revoke execute on function public.can_view_character(text) from public, anon;
grant  execute on function public.can_view_character(text) to authenticated;
