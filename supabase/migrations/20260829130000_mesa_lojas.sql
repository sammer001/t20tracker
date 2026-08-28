-- ============================================================
-- LOJAS DA MESA — o grupo chegou na cidade
-- ============================================================
-- O mestre abre uma loja quando quiser; o jogador compra e vende com o
-- dinheiro da própria ficha.
--
-- Mesma fronteira do baú de espólios, resolvida do mesmo jeito: a loja é da
-- MESA (Supabase) e a mochila/carteira é do PERSONAGEM (tabelas do Prisma),
-- mas as duas vivem no MESMO Postgres — então cada transação é uma função
-- SECURITY DEFINER que faz as duas escritas juntas. O cliente nunca escreve
-- `tibares` numa compra.
--
-- Duas unidades: preço em CENTAVOS de tibar (o livro tem itens de T$ 0,1) e
-- carteira em tibares INTEIROS (lib/character/tibares.ts). Compra arredonda
-- pra cima, venda pra baixo — ver lib/mesa/loja.ts, que faz a mesma conta pra
-- tela poder antecipar o resultado.

-- ─── Loja ─────────────────────────────────────────────────────
create table public.mesa_shops (
  id             uuid primary key default gen_random_uuid(),
  mesa_id        uuid not null references public.mesas(id) on delete cascade,
  nome           text not null default 'Loja'
    check (char_length(nome) between 1 and 80),
  descricao      text not null default '' check (char_length(descricao) <= 500),
  -- Mesma ideia do baú: enquanto false, o jogador nem vê. É o que deixa o
  -- mestre montar o estoque antes da sessão.
  aberta         boolean not null default false,
  -- Quanto a loja paga, em %, sobre o preço de catálogo. 50 = metade, como no
  -- livro; o mestre afrouxa ou aperta conforme a cidade.
  taxa_recompra  int not null default 50 check (taxa_recompra between 0 and 200),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index mesa_shops_mesa_idx on public.mesa_shops (mesa_id, created_at desc);

-- ─── Prateleira ───────────────────────────────────────────────
create table public.mesa_shop_items (
  id             uuid primary key default gen_random_uuid(),
  shop_id        uuid not null references public.mesa_shops(id) on delete cascade,
  -- Nome no catálogo estático, igual ao baú: não existe linha em `items` pra
  -- cada item de criação (ver 20260827160000_mesa_loot.sql).
  item_nome      text not null check (char_length(item_nome) between 1 and 120),
  -- Copiado do catálogo na hora de estocar, e editável: o mestre cobra caro
  -- na cidade sitiada sem mexer no livro.
  preco_centavos int not null check (preco_centavos >= 0),
  -- null = estoque ilimitado (o ferreiro sempre tem mais adagas).
  estoque        int check (estoque >= 0),
  created_at     timestamptz not null default now(),
  unique (shop_id, item_nome)
);

create index mesa_shop_items_shop_idx on public.mesa_shop_items (shop_id, item_nome);

alter table public.mesa_shops      enable row level security;
alter table public.mesa_shop_items enable row level security;

-- ─── Quem enxerga o quê ───────────────────────────────────────
create or replace function public.pode_ver_loja(_shop_id uuid)
returns boolean language sql security definer stable
set search_path = public as $$
  select exists (
    select 1 from public.mesa_shops s
    where s.id = _shop_id
      and public.is_mesa_member(s.mesa_id)
      and (s.aberta or public.is_mesa_mestre(s.mesa_id))
  );
$$;

create or replace function public.e_mestre_da_loja(_shop_id uuid)
returns boolean language sql security definer stable
set search_path = public as $$
  select exists (
    select 1 from public.mesa_shops s
    where s.id = _shop_id and public.is_mesa_mestre(s.mesa_id)
  );
$$;

-- As policies chamam estes helpers, então `authenticated` precisa executá-los
-- — mas `anon` não: o advisor do Supabase reclamou disso nos helpers do loot,
-- e o revoke vem junto desta vez.
revoke execute on function public.pode_ver_loja(uuid)     from public, anon;
revoke execute on function public.e_mestre_da_loja(uuid)  from public, anon;
grant  execute on function public.pode_ver_loja(uuid)     to authenticated;
grant  execute on function public.e_mestre_da_loja(uuid)  to authenticated;

create policy "mesa_shops_select" on public.mesa_shops for select
  using (public.is_mesa_member(mesa_id) and (aberta or public.is_mesa_mestre(mesa_id)));
create policy "mesa_shops_insert" on public.mesa_shops for insert
  with check (public.is_mesa_mestre(mesa_id));
create policy "mesa_shops_update" on public.mesa_shops for update
  using (public.is_mesa_mestre(mesa_id)) with check (public.is_mesa_mestre(mesa_id));
create policy "mesa_shops_delete" on public.mesa_shops for delete
  using (public.is_mesa_mestre(mesa_id));

-- Escrita direta na prateleira é SÓ do mestre. O jogador nunca dá UPDATE aqui:
-- comprar é RPC, que mexe no estoque e na mochila na mesma transação.
create policy "mesa_shop_items_select" on public.mesa_shop_items for select
  using (public.pode_ver_loja(shop_id));
create policy "mesa_shop_items_insert" on public.mesa_shop_items for insert
  with check (public.e_mestre_da_loja(shop_id));
create policy "mesa_shop_items_update" on public.mesa_shop_items for update
  using (public.e_mestre_da_loja(shop_id)) with check (public.e_mestre_da_loja(shop_id));
create policy "mesa_shop_items_delete" on public.mesa_shop_items for delete
  using (public.e_mestre_da_loja(shop_id));

create trigger mesa_shops_touch before update on public.mesa_shops
  for each row execute function public.mesa_touch_updated_at();

-- ─── Comprar ──────────────────────────────────────────────────
-- plpgsql (não sql) porque o corpo referencia public.characters, criada DEPOIS
-- destas migrações pelo Prisma — mesmo motivo de owns_character().
--
-- `for update` na linha do item: dois jogadores clicando na última poção não
-- levam as duas.
create or replace function public.comprar_na_loja(_shop_item_id uuid, _quantidade int default 1)
returns public.mesa_shop_items language plpgsql security definer
set search_path = public as $$
declare
  v_uid          uuid := auth.uid();
  v_item         public.mesa_shop_items;
  v_loja         public.mesa_shops;
  v_character_id text;
  v_saldo        int;
  v_custo        int;
  v_novos        jsonb;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if _quantidade is null or _quantidade < 1 or _quantidade > 999 then
    raise exception 'quantidade_invalida';
  end if;

  select * into v_item from public.mesa_shop_items where id = _shop_item_id for update;
  if not found then raise exception 'item_inexistente'; end if;

  select * into v_loja from public.mesa_shops where id = v_item.shop_id;
  if not public.is_mesa_member(v_loja.mesa_id) then raise exception 'not_a_member'; end if;
  if not v_loja.aberta and not public.is_mesa_mestre(v_loja.mesa_id) then
    raise exception 'loja_fechada';
  end if;

  if v_item.estoque is not null and v_item.estoque < _quantidade then
    raise exception 'sem_estoque';
  end if;

  select mm.character_id into v_character_id
    from public.mesa_members mm
   where mm.mesa_id = v_loja.mesa_id and mm.user_id = v_uid;
  if v_character_id is null then raise exception 'sem_personagem'; end if;
  if not public.owns_character(v_character_id) then raise exception 'character_not_owned'; end if;

  -- Pra CIMA: comprar uma tocha de T$ 0,1 custa T$ 1, e dez custam T$ 1.
  -- É a mesma conta de custoTotal() em lib/mesa/loja.ts.
  v_custo := ceil((v_item.preco_centavos::numeric * _quantidade) / 100.0);

  -- `for update` na ficha: dois cliques rápidos (ou duas abas) leriam o mesmo
  -- saldo e o segundo update sobrescreveria o débito do primeiro — o jogador
  -- levaria dois itens pagando um. Trava a linha até o fim da transação.
  select coalesce(floor((creation_state ->> 'tibares')::numeric)::int, 0)
    into v_saldo
    from public.characters where id = v_character_id for update;
  if not found then raise exception 'personagem_inexistente'; end if;
  if v_saldo < v_custo then raise exception 'sem_tibares'; end if;

  -- Uma ref por unidade, no formato que a ficha lê. O prefixo "loja-" no
  -- instanceId deixa rastrear a origem do item olhando o JSON.
  select jsonb_agg(jsonb_build_object(
           'name', v_item.item_nome,
           'instanceId', 'loja-' || gen_random_uuid()::text
         ))
    into v_novos
    from generate_series(1, _quantidade);

  update public.characters
     set creation_state = jsonb_set(
           jsonb_set(
             coalesce(creation_state, '{}'::jsonb),
             '{creationInventory}',
             coalesce(creation_state -> 'creationInventory', '[]'::jsonb) || v_novos,
             true
           ),
           '{tibares}', to_jsonb(v_saldo - v_custo), true
         ),
         updated_at = now()
   where id = v_character_id;

  if v_item.estoque is not null then
    update public.mesa_shop_items
       set estoque = estoque - _quantidade
     where id = _shop_item_id
    returning * into v_item;
  end if;

  return v_item;
end;
$$;

-- ─── Vender ───────────────────────────────────────────────────
-- O jogador vende UMA instância da mochila. O preço não vem do cliente: sai de
-- item_precos (espelho do catálogo, gerado por
-- scripts/gerarPrecosDoCatalogo.ts) e da taxa da loja.
create or replace function public.vender_na_loja(_shop_id uuid, _instance_id text)
returns table (item_nome text, valor int, saldo int)
language plpgsql security definer
set search_path = public as $$
declare
  v_uid          uuid := auth.uid();
  v_loja         public.mesa_shops;
  v_character_id text;
  v_estado       jsonb;
  v_nome         text;
  v_centavos     int;
  v_valor        int;
  v_saldo        int;
  v_inventario   jsonb;
  v_equipados    jsonb;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;

  select * into v_loja from public.mesa_shops where id = _shop_id;
  if not found then raise exception 'loja_inexistente'; end if;
  if not public.is_mesa_member(v_loja.mesa_id) then raise exception 'not_a_member'; end if;
  if not v_loja.aberta and not public.is_mesa_mestre(v_loja.mesa_id) then
    raise exception 'loja_fechada';
  end if;

  select mm.character_id into v_character_id
    from public.mesa_members mm
   where mm.mesa_id = v_loja.mesa_id and mm.user_id = v_uid;
  if v_character_id is null then raise exception 'sem_personagem'; end if;
  if not public.owns_character(v_character_id) then raise exception 'character_not_owned'; end if;

  -- `for update` na ficha: vender o mesmo item em duas abas não paga duas
  -- vezes — a segunda relê a mochila e não acha mais a instância.
  select coalesce(creation_state, '{}'::jsonb) into v_estado
    from public.characters where id = v_character_id for update;
  if not found then raise exception 'personagem_inexistente'; end if;

  select e.valor ->> 'name' into v_nome
    from jsonb_array_elements(coalesce(v_estado -> 'creationInventory', '[]'::jsonb))
      as e(valor)
   where e.valor ->> 'instanceId' = _instance_id
   limit 1;
  if v_nome is null then raise exception 'item_nao_esta_na_mochila'; end if;

  select p.preco_centavos into v_centavos from public.item_precos p where p.nome = v_nome;
  if v_centavos is null then raise exception 'item_sem_preco'; end if;

  -- Pra BAIXO: ninguém enriquece vendendo tocha. Mesma conta de
  -- valorDeVenda() em lib/mesa/loja.ts.
  v_valor := floor((v_centavos::numeric * v_loja.taxa_recompra) / 10000.0);
  v_saldo := coalesce(floor((v_estado ->> 'tibares')::numeric)::int, 0) + v_valor;

  select coalesce(jsonb_agg(e.valor order by e.ord), '[]'::jsonb)
    into v_inventario
    from jsonb_array_elements(coalesce(v_estado -> 'creationInventory', '[]'::jsonb))
      with ordinality as e(valor, ord)
   where e.valor ->> 'instanceId' is distinct from _instance_id;

  -- Vendeu o que estava equipado: o slot tem que soltar junto, senão a ficha
  -- reidrata apontando pra uma instância que não existe mais.
  select coalesce(jsonb_object_agg(e.chave, e.valor), '{}'::jsonb)
    into v_equipados
    from jsonb_each(coalesce(v_estado -> 'equippedItems', '{}'::jsonb)) as e(chave, valor)
   where e.valor ->> 'instanceId' is distinct from _instance_id;

  update public.characters
     set creation_state = jsonb_set(
           jsonb_set(
             jsonb_set(v_estado, '{creationInventory}', v_inventario, true),
             '{equippedItems}', v_equipados, true
           ),
           '{tibares}', to_jsonb(v_saldo), true
         ),
         updated_at = now()
   where id = v_character_id;

  item_nome := v_nome;
  valor     := v_valor;
  saldo     := v_saldo;
  return next;
end;
$$;

revoke execute on function public.comprar_na_loja(uuid, int)  from public, anon;
revoke execute on function public.vender_na_loja(uuid, text)  from public, anon;
grant  execute on function public.comprar_na_loja(uuid, int)  to authenticated;
grant  execute on function public.vender_na_loja(uuid, text)  to authenticated;

-- Realtime: o estoque cai na tela de todo mundo quando alguém compra, e a
-- loja aparece quando o mestre abre.
alter publication supabase_realtime add table public.mesa_shops;
alter publication supabase_realtime add table public.mesa_shop_items;
