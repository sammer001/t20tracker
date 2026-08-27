-- ============================================================
-- LOOT FASE 1 — baú de espólios compartilhado
-- ============================================================
-- A fronteira que travava esta feature: o baú é da MESA (Supabase) e a mochila
-- é do PERSONAGEM (tabelas do Prisma). Só que as duas vivem no MESMO Postgres,
-- então "pegar um item" não precisa de two-phase commit nenhum — precisa de uma
-- função SECURITY DEFINER que faz as duas escritas na mesma transação. É o que
-- pegar_item_do_loot() faz abaixo, no mesmo padrão de join_mesa/set_my_character.
--
-- Detalhe que decide o formato: a mochila que a ficha mostra NÃO é
-- character_inventory — é `characters.creation_state -> creationInventory`, uma
-- lista de refs {name, instanceId} contra o catálogo estático de itens
-- (lib/constants/items.ts), e o dinheiro é `creation_state -> tibares`. Por
-- isso o baú guarda o NOME do item do catálogo, não uma FK pra `items`.

-- ─── Baú ──────────────────────────────────────────────────────
create table public.mesa_loot_containers (
  id                 uuid primary key default gen_random_uuid(),
  mesa_id            uuid not null references public.mesas(id) on delete cascade,
  nome               text not null default 'Espólios'
    check (char_length(nome) between 1 and 80),
  -- Área fixa do topo do baú (T$). Dividida por dividir_tibares_do_loot().
  tibares            int not null default 0 check (tibares >= 0),
  -- O mestre libera o baú quando quiser: enquanto false, jogador nem vê.
  visible_to_players boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index mesa_loot_containers_mesa_idx
  on public.mesa_loot_containers (mesa_id, created_at desc);

-- ─── Itens do baú ─────────────────────────────────────────────
-- Pegar leva a pilha inteira (quantidade), que é o suficiente pra fase 1 e
-- evita inventar meia-transação de "pegar 2 de 5".
create table public.mesa_loot_items (
  id                   uuid primary key default gen_random_uuid(),
  container_id         uuid not null references public.mesa_loot_containers(id) on delete cascade,
  -- Nome no catálogo estático. Sem FK de propósito: não existe linha em `items`
  -- pra cada um dos ~180 itens de criação (ver creationState.ts).
  item_nome            text not null check (char_length(item_nome) between 1 and 120),
  quantidade           int not null default 1 check (quantidade between 1 and 999),
  claimed_by           uuid references auth.users(id) on delete set null,
  claimed_character_id text,
  claimed_at           timestamptz,
  created_at           timestamptz not null default now()
);

create index mesa_loot_items_container_idx
  on public.mesa_loot_items (container_id, created_at);

alter table public.mesa_loot_containers enable row level security;
alter table public.mesa_loot_items      enable row level security;

-- ─── Quem enxerga o quê ───────────────────────────────────────
-- Helpers para as policies dos itens não repetirem o join com o baú.
create or replace function public.pode_ver_loot(_container_id uuid)
returns boolean language sql security definer stable
set search_path = public as $$
  select exists (
    select 1 from public.mesa_loot_containers c
    where c.id = _container_id
      and public.is_mesa_member(c.mesa_id)
      and (c.visible_to_players or public.is_mesa_mestre(c.mesa_id))
  );
$$;

create or replace function public.e_mestre_do_loot(_container_id uuid)
returns boolean language sql security definer stable
set search_path = public as $$
  select exists (
    select 1 from public.mesa_loot_containers c
    where c.id = _container_id and public.is_mesa_mestre(c.mesa_id)
  );
$$;

-- Baú: membro vê quando liberado; o mestre vê sempre e é o único que escreve.
create policy "loot_containers_select" on public.mesa_loot_containers for select
  using (public.is_mesa_member(mesa_id) and (visible_to_players or public.is_mesa_mestre(mesa_id)));
create policy "loot_containers_insert" on public.mesa_loot_containers for insert
  with check (public.is_mesa_mestre(mesa_id));
create policy "loot_containers_update" on public.mesa_loot_containers for update
  using (public.is_mesa_mestre(mesa_id)) with check (public.is_mesa_mestre(mesa_id));
create policy "loot_containers_delete" on public.mesa_loot_containers for delete
  using (public.is_mesa_mestre(mesa_id));

-- Itens: mesma visibilidade do baú. Escrita direta é SÓ do mestre — o jogador
-- nunca dá UPDATE aqui, ele chama pegar_item_do_loot(), que é quem move o item
-- e a mochila juntos.
create policy "loot_items_select" on public.mesa_loot_items for select
  using (public.pode_ver_loot(container_id));
create policy "loot_items_insert" on public.mesa_loot_items for insert
  with check (public.e_mestre_do_loot(container_id));
create policy "loot_items_update" on public.mesa_loot_items for update
  using (public.e_mestre_do_loot(container_id)) with check (public.e_mestre_do_loot(container_id));
create policy "loot_items_delete" on public.mesa_loot_items for delete
  using (public.e_mestre_do_loot(container_id));

create trigger mesa_loot_containers_touch before update on public.mesa_loot_containers
  for each row execute function public.mesa_touch_updated_at();

-- ─── Pegar item ───────────────────────────────────────────────
-- plpgsql (não sql) de propósito: o corpo referencia public.characters, que é
-- criada DEPOIS destas migrações, pelo Prisma. Mesmo motivo de owns_character().
--
-- `for update` na linha do item é o que impede dois jogadores levarem o mesmo
-- item ao clicar junto: o segundo espera, relê claimed_by e toma item_ja_pego.
create or replace function public.pegar_item_do_loot(_item_id uuid)
returns public.mesa_loot_items language plpgsql security definer
set search_path = public as $$
declare
  v_uid          uuid := auth.uid();
  v_item         public.mesa_loot_items;
  v_mesa_id      uuid;
  v_visivel      boolean;
  v_character_id text;
  v_novos        jsonb;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;

  select * into v_item from public.mesa_loot_items where id = _item_id for update;
  if not found then raise exception 'item_inexistente'; end if;
  if v_item.claimed_by is not null then raise exception 'item_ja_pego'; end if;

  select c.mesa_id, c.visible_to_players into v_mesa_id, v_visivel
    from public.mesa_loot_containers c where c.id = v_item.container_id;

  if not public.is_mesa_member(v_mesa_id) then raise exception 'not_a_member'; end if;
  if not v_visivel and not public.is_mesa_mestre(v_mesa_id) then
    raise exception 'bau_nao_liberado';
  end if;

  -- Vai pro personagem com que a pessoa está jogando NESTA mesa.
  select mm.character_id into v_character_id
    from public.mesa_members mm
   where mm.mesa_id = v_mesa_id and mm.user_id = v_uid;
  if v_character_id is null then raise exception 'sem_personagem'; end if;
  if not public.owns_character(v_character_id) then raise exception 'character_not_owned'; end if;

  -- Uma ref por unidade, no formato que a ficha lê. instanceId prefixado com
  -- "loot-" pra dar pra rastrear de onde o item veio olhando o JSON.
  select jsonb_agg(jsonb_build_object(
           'name', v_item.item_nome,
           'instanceId', 'loot-' || gen_random_uuid()::text
         ))
    into v_novos
    from generate_series(1, v_item.quantidade);

  update public.characters
     set creation_state = jsonb_set(
           coalesce(creation_state, '{}'::jsonb),
           '{creationInventory}',
           coalesce(creation_state -> 'creationInventory', '[]'::jsonb) || v_novos,
           true
         ),
         updated_at = now()
   where id = v_character_id;
  if not found then raise exception 'personagem_inexistente'; end if;

  update public.mesa_loot_items
     set claimed_by = v_uid, claimed_character_id = v_character_id, claimed_at = now()
   where id = _item_id
  returning * into v_item;

  return v_item;
end;
$$;

-- ─── Dividir os tibares ───────────────────────────────────────
-- Decisão da spec: divisão inteira entre os jogadores, e o RESTO vai pro
-- primeiro na ordem de iniciativa. Iniciativa ainda não existe, então cai pra
-- ordem de entrada na campanha (joined_at) — e a função devolve quem levou o
-- resto pra UI poder dizer, em vez de parecer bug.
create or replace function public.dividir_tibares_do_loot(_container_id uuid)
returns table (user_id uuid, character_id text, valor int, levou_resto boolean)
language plpgsql security definer
set search_path = public as $$
declare
  v_mesa_id   uuid;
  v_total     int;
  v_n         int;
  v_quociente int;
  v_resto     int;
  v_linha     record;
  v_idx       int := 0;
  v_valor     int;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;

  select c.mesa_id, c.tibares into v_mesa_id, v_total
    from public.mesa_loot_containers c where c.id = _container_id for update;
  if not found then raise exception 'bau_inexistente'; end if;
  if not public.is_mesa_mestre(v_mesa_id) then raise exception 'not_the_mestre'; end if;
  if v_total <= 0 then raise exception 'sem_tibares'; end if;

  select count(*) into v_n
    from public.mesa_members mm
   where mm.mesa_id = v_mesa_id
     and mm.role = 'jogador'
     and mm.character_id is not null;
  if v_n = 0 then raise exception 'sem_jogadores'; end if;

  v_quociente := v_total / v_n;
  v_resto     := v_total % v_n;

  -- Ordem de entrada na campanha: é ela que decide quem leva o resto, e é a
  -- mesma que get_mesa_roster devolve pros jogadores (joined_at), pra previsão
  -- da tela bater com o que o banco faz.
  for v_linha in
    select mm.user_id as uid, mm.character_id as cid
      from public.mesa_members mm
     where mm.mesa_id = v_mesa_id
       and mm.role = 'jogador'
       and mm.character_id is not null
     order by mm.joined_at, mm.id
  loop
    v_idx := v_idx + 1;
    v_valor := v_quociente + case when v_idx = 1 then v_resto else 0 end;

    update public.characters
       set creation_state = jsonb_set(
             coalesce(creation_state, '{}'::jsonb),
             '{tibares}',
             to_jsonb(
               coalesce(floor((creation_state ->> 'tibares')::numeric)::int, 0) + v_valor
             ),
             true
           ),
           updated_at = now()
     where id = v_linha.cid;

    user_id := v_linha.uid;
    character_id := v_linha.cid;
    valor := v_valor;
    levou_resto := (v_idx = 1 and v_resto > 0);
    return next;
  end loop;

  update public.mesa_loot_containers set tibares = 0 where id = _container_id;
end;
$$;

revoke execute on function public.pegar_item_do_loot(uuid)      from public, anon;
revoke execute on function public.dividir_tibares_do_loot(uuid) from public, anon;
grant  execute on function public.pegar_item_do_loot(uuid)      to authenticated;
grant  execute on function public.dividir_tibares_do_loot(uuid) to authenticated;
