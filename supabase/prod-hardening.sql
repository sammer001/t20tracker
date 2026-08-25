-- ============================================================
-- PROD-ONLY HARDENING — project t20beyond (pwbjkwvujfcrwwnmuhwr)
-- ============================================================
-- Applied to the REMOTE production database via the Supabase management API,
-- AFTER the Prisma-managed tables (races, classes, characters, ...) already
-- existed. These are intentionally NOT in supabase/migrations/, because that
-- runs on a fresh DB during `supabase db reset` BEFORE Prisma creates its
-- tables — `alter table public.races ...` would fail there.
--
-- Local integration tests use the service_role (bypasses RLS), so they do not
-- depend on these. Kept here for reproducibility / re-deploy to a new project.
-- Recorded in prod migration history as:
--   harden_catalog_and_userdata_rls
--   harden_functions_and_characters_policy
--   revoke_anon_execute_mesa_functions
--   can_view_character
--
-- ATENÇÃO ao adicionar arquivo em supabase/migrations/: ele NÃO chega em
-- produção sozinho. Prod é aplicado à parte, pela management API. Foi assim
-- que can_view_character ficou só no repo e o mestre levou 404 ao abrir a
-- ficha do jogador — o RPC falhava e a página caía no notFound(), com o mesmo
-- 404 de "sem permissão". Toda migration nova precisa ser aplicada em prod
-- também, e registrada na lista acima.

-- 1) Close the RLS-disabled hole on 6 tables.
--    Catalog tables: public READ, writes locked (admin via service_role / Prisma).
alter table public.races   enable row level security;
alter table public.classes enable row level security;
alter table public.items   enable row level security;
alter table public.gods    enable row level security;
-- races/classes NÃO recebem catalog_read: são gated por entitlement
-- (races_select_entitled/classes_select_entitled em 20260724100000_entitlements_homebrew.sql).
-- Uma policy `using (true)` aqui anularia o gate via OR.
create policy "catalog_read" on public.items   for select using (true);
create policy "catalog_read" on public.gods    for select using (true);
--    User-owned join tables: locked to server access only (Prisma + SECURITY DEFINER bypass RLS).
alter table public.character_classes   enable row level security;
alter table public.character_inventory enable row level security;

-- 2) Fix pre-existing permissive characters policy (USING true -> owner-only).
drop policy if exists "Users can CRUD their own characters" on public.characters;
create policy "characters_rw_own" on public.characters for all
  using (user_id = auth.uid()::text)
  with check (user_id = auth.uid()::text);

--    Pin search_path on gen_invite_code (advisor 0011).
create or replace function public.gen_invite_code()
returns text language plpgsql
set search_path = public as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  i int;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, floor(random()*length(alphabet))::int + 1, 1);
    end loop;
    exit when not exists (select 1 from public.mesas where invite_code = code);
  end loop;
  return code;
end;
$$;

--    Trigger fn: never callable via the REST API (trigger still fires).
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 3) Remove anon (+ broad PUBLIC) execute from all mesa SECURITY DEFINER functions;
--    keep authenticated (app calls the RPCs; helpers are used in RLS policies).
revoke execute on function public.create_mesa(text)            from public, anon;
revoke execute on function public.join_mesa(text, text)        from public, anon;
revoke execute on function public.get_mesa_roster(uuid)        from public, anon;
revoke execute on function public.set_my_character(uuid, text) from public, anon;
revoke execute on function public.is_mesa_member(uuid)         from public, anon;
revoke execute on function public.is_mesa_mestre(uuid)         from public, anon;
revoke execute on function public.owns_character(text)         from public, anon;
grant  execute on function public.create_mesa(text)            to authenticated;
grant  execute on function public.join_mesa(text, text)        to authenticated;
grant  execute on function public.get_mesa_roster(uuid)        to authenticated;
grant  execute on function public.set_my_character(uuid, text) to authenticated;
grant  execute on function public.is_mesa_member(uuid)         to authenticated;
grant  execute on function public.is_mesa_mestre(uuid)         to authenticated;
grant  execute on function public.owns_character(text)         to authenticated;

-- 4) Gate de leitura da ficha pelo mestre (feature "compartilhamento de ficha").
--    Mesmo SQL de supabase/migrations/20260824120000_can_view_character.sql —
--    duplicado aqui porque aquele arquivo só roda no reset local.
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
