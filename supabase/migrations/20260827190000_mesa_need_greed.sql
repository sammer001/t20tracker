-- ============================================================
-- LOOT FASE 2 — need/greed
-- ============================================================
-- Regras (decididas na spec): hierarquia need > greed > pass, d100 dentro do
-- grupo vencedor, empate desempata com nova rolagem SÓ entre os empatados, e
-- quem não vota até o prazo conta como pass.
--
-- Duas escolhas de arquitetura que valem explicação:
--
-- 1. O d100 é rolado NO BANCO, no momento do voto. Rolagem no cliente seria
--    um número que o próprio interessado escolhe — não é sorteio, é confiança.
-- 2. Não existe cron aqui. O prazo é uma coluna (`prazo`), e QUALQUER cliente
--    pode chamar encerrar_disputa() quando o relógio dele estoura; a função
--    reconfere a condição no banco (prazo vencido, todos votaram, ou é o
--    mestre encerrando na mão). Chamada fora de hora não encerra nada.

-- ─── Disputa ──────────────────────────────────────────────────
create table public.mesa_loot_disputes (
  id                   uuid primary key default gen_random_uuid(),
  item_id              uuid not null unique references public.mesa_loot_items(id) on delete cascade,
  container_id         uuid not null references public.mesa_loot_containers(id) on delete cascade,
  status               text not null default 'aberta' check (status in ('aberta','encerrada')),
  -- null = sem timer: encerra quando todos votam ou quando o mestre manda.
  prazo                timestamptz,
  vencedor_user_id     uuid references auth.users(id) on delete set null,
  vencedor_character_id text,
  -- 'need' | 'greed' | 'ninguem' — como o item foi (ou não foi) decidido.
  desfecho             text check (desfecho in ('need','greed','ninguem')),
  created_at           timestamptz not null default now(),
  encerrada_em         timestamptz
);

create index mesa_loot_disputes_container_idx
  on public.mesa_loot_disputes (container_id, created_at desc);

-- ─── Votos ────────────────────────────────────────────────────
-- Um voto por pessoa por disputa. A rolagem sai junto do voto (só vale pra
-- quem votou need/greed; em pass fica null).
create table public.mesa_loot_votes (
  id           uuid primary key default gen_random_uuid(),
  dispute_id   uuid not null references public.mesa_loot_disputes(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  character_id text,
  escolha      text not null check (escolha in ('need','greed','pass')),
  rolagem      int check (rolagem between 1 and 100),
  -- Preenchida só em empate, na rolagem extra entre os empatados.
  desempate    int check (desempate between 1 and 100),
  created_at   timestamptz not null default now(),
  unique (dispute_id, user_id)
);

alter table public.mesa_loot_disputes enable row level security;
alter table public.mesa_loot_votes    enable row level security;

-- Leitura acompanha a do baú (pode_ver_loot); escrita é só pelos RPCs abaixo,
-- então não existe policy de insert/update pra ninguém: nem o mestre edita
-- disputa na mão pelo Data API.
create policy "loot_disputes_select" on public.mesa_loot_disputes for select
  using (public.pode_ver_loot(container_id));

create policy "loot_votes_select" on public.mesa_loot_votes for select
  using (exists (
    select 1 from public.mesa_loot_disputes d
    where d.id = dispute_id and public.pode_ver_loot(d.container_id)
  ));

-- ─── Mover item pro personagem (reaproveitado) ────────────────
-- O mesmo trecho que pegar_item_do_loot() já fazia: acrescenta uma ref por
-- unidade em creation_state->creationInventory e marca o item como pego.
-- Extraído pra disputa e "Pegar" nunca divergirem no formato do que entra na
-- mochila. plpgsql pelo motivo de sempre: referencia public.characters, criada
-- depois destas migrações pelo Prisma.
create or replace function public.mover_item_do_loot(_item_id uuid, _user_id uuid, _character_id text)
returns public.mesa_loot_items language plpgsql security definer
set search_path = public as $$
declare
  v_item  public.mesa_loot_items;
  v_novos jsonb;
begin
  select * into v_item from public.mesa_loot_items where id = _item_id for update;
  if not found then raise exception 'item_inexistente'; end if;
  if v_item.claimed_by is not null then raise exception 'item_ja_pego'; end if;
  if not public.owns_character(_character_id) and
     not exists (select 1 from public.characters where id = _character_id) then
    raise exception 'personagem_inexistente';
  end if;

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
   where id = _character_id;
  if not found then raise exception 'personagem_inexistente'; end if;

  update public.mesa_loot_items
     set claimed_by = _user_id, claimed_character_id = _character_id, claimed_at = now()
   where id = _item_id
  returning * into v_item;

  return v_item;
end;
$$;

revoke execute on function public.mover_item_do_loot(uuid, uuid, text) from public, anon, authenticated;

-- pegar_item_do_loot passa a delegar o movimento — a autorização continua aqui.
create or replace function public.pegar_item_do_loot(_item_id uuid)
returns public.mesa_loot_items language plpgsql security definer
set search_path = public as $$
declare
  v_uid          uuid := auth.uid();
  v_item         public.mesa_loot_items;
  v_mesa_id      uuid;
  v_visivel      boolean;
  v_character_id text;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;

  select * into v_item from public.mesa_loot_items where id = _item_id;
  if not found then raise exception 'item_inexistente'; end if;
  if v_item.claimed_by is not null then raise exception 'item_ja_pego'; end if;

  select c.mesa_id, c.visible_to_players into v_mesa_id, v_visivel
    from public.mesa_loot_containers c where c.id = v_item.container_id;

  if not public.is_mesa_member(v_mesa_id) then raise exception 'not_a_member'; end if;
  if not v_visivel and not public.is_mesa_mestre(v_mesa_id) then
    raise exception 'bau_nao_liberado';
  end if;

  -- Item em disputa não se pega no grito: espera a votação.
  if exists (
    select 1 from public.mesa_loot_disputes d
    where d.item_id = _item_id and d.status = 'aberta'
  ) then
    raise exception 'item_em_disputa';
  end if;

  select mm.character_id into v_character_id
    from public.mesa_members mm
   where mm.mesa_id = v_mesa_id and mm.user_id = v_uid;
  if v_character_id is null then raise exception 'sem_personagem'; end if;
  if not public.owns_character(v_character_id) then raise exception 'character_not_owned'; end if;

  return public.mover_item_do_loot(_item_id, v_uid, v_character_id);
end;
$$;

-- ─── Abrir disputa ────────────────────────────────────────────
create or replace function public.abrir_disputa(_item_id uuid)
returns public.mesa_loot_disputes language plpgsql security definer
set search_path = public as $$
declare
  v_item    public.mesa_loot_items;
  v_mesa_id uuid;
  v_segundos int;
  v_disputa public.mesa_loot_disputes;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;

  select * into v_item from public.mesa_loot_items where id = _item_id for update;
  if not found then raise exception 'item_inexistente'; end if;
  if v_item.claimed_by is not null then raise exception 'item_ja_pego'; end if;

  select c.mesa_id into v_mesa_id
    from public.mesa_loot_containers c where c.id = v_item.container_id;
  if not public.is_mesa_mestre(v_mesa_id) then raise exception 'not_the_mestre'; end if;

  if exists (select 1 from public.mesa_loot_disputes d
              where d.item_id = _item_id and d.status = 'aberta') then
    raise exception 'disputa_ja_aberta';
  end if;

  -- Timer configurável pelo mestre (mesa_settings). Sem linha = 30 s, o padrão
  -- da spec; null explícito = sem timer.
  select s.need_greed_timeout_seconds into v_segundos
    from public.mesa_settings s where s.mesa_id = v_mesa_id;
  if not found then v_segundos := 30; end if;

  insert into public.mesa_loot_disputes (item_id, container_id, prazo)
  values (
    _item_id,
    v_item.container_id,
    case when v_segundos is null then null else now() + make_interval(secs => v_segundos) end
  )
  returning * into v_disputa;

  return v_disputa;
end;
$$;

-- ─── Votar ────────────────────────────────────────────────────
-- O d100 sai aqui, no servidor, no instante do voto. Quem vota pass não rola.
create or replace function public.votar_na_disputa(_dispute_id uuid, _escolha text)
returns public.mesa_loot_votes language plpgsql security definer
set search_path = public as $$
declare
  v_uid          uuid := auth.uid();
  v_disputa      public.mesa_loot_disputes;
  v_mesa_id      uuid;
  v_character_id text;
  v_voto         public.mesa_loot_votes;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if _escolha not in ('need','greed','pass') then raise exception 'escolha_invalida'; end if;

  select * into v_disputa from public.mesa_loot_disputes where id = _dispute_id for update;
  if not found then raise exception 'disputa_inexistente'; end if;
  if v_disputa.status <> 'aberta' then raise exception 'disputa_encerrada'; end if;
  if v_disputa.prazo is not null and now() > v_disputa.prazo then
    raise exception 'prazo_encerrado';
  end if;

  select c.mesa_id into v_mesa_id
    from public.mesa_loot_containers c where c.id = v_disputa.container_id;
  if not public.is_mesa_member(v_mesa_id) then raise exception 'not_a_member'; end if;

  select mm.character_id into v_character_id
    from public.mesa_members mm
   where mm.mesa_id = v_mesa_id and mm.user_id = v_uid and mm.role = 'jogador';
  if v_character_id is null then raise exception 'sem_personagem'; end if;

  -- Um voto por pessoa, e voto não se troca: o d100 já saiu.
  insert into public.mesa_loot_votes (dispute_id, user_id, character_id, escolha, rolagem)
  values (
    _dispute_id, v_uid, v_character_id, _escolha,
    case when _escolha = 'pass' then null else floor(random() * 100)::int + 1 end
  )
  on conflict (dispute_id, user_id) do nothing
  returning * into v_voto;

  if v_voto.id is null then raise exception 'ja_votou'; end if;
  return v_voto;
end;
$$;

-- ─── Encerrar e entregar ──────────────────────────────────────
-- Encerra quando: o mestre manda, o prazo venceu, ou todos os elegíveis já
-- votaram. Qualquer membro pode chamar (é o relógio do cliente que dispara),
-- mas a condição é reconferida aqui.
create or replace function public.encerrar_disputa(_dispute_id uuid)
returns public.mesa_loot_disputes language plpgsql security definer
set search_path = public as $$
declare
  v_uid       uuid := auth.uid();
  v_disputa   public.mesa_loot_disputes;
  v_mesa_id   uuid;
  v_elegiveis int;
  v_votos     int;
  v_e_mestre  boolean;
  v_grupo     text;
  v_max       int;
  v_empatados int;
  v_chaveia   uuid[];
  v_topo      uuid[];
  v_rodadas   int := 0;
  v_vencedor  public.mesa_loot_votes;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;

  select * into v_disputa from public.mesa_loot_disputes where id = _dispute_id for update;
  if not found then raise exception 'disputa_inexistente'; end if;
  if v_disputa.status = 'encerrada' then return v_disputa; end if;

  select c.mesa_id into v_mesa_id
    from public.mesa_loot_containers c where c.id = v_disputa.container_id;
  if not public.is_mesa_member(v_mesa_id) then raise exception 'not_a_member'; end if;
  v_e_mestre := public.is_mesa_mestre(v_mesa_id);

  select count(*) into v_elegiveis
    from public.mesa_members mm
   where mm.mesa_id = v_mesa_id and mm.role = 'jogador' and mm.character_id is not null;
  select count(*) into v_votos from public.mesa_loot_votes v where v.dispute_id = _dispute_id;

  if not v_e_mestre
     and v_votos < v_elegiveis
     and (v_disputa.prazo is null or now() <= v_disputa.prazo) then
    raise exception 'disputa_em_andamento';
  end if;

  -- Hierarquia: need vence greed; quem não votou (ou passou) está fora.
  if exists (select 1 from public.mesa_loot_votes v
              where v.dispute_id = _dispute_id and v.escolha = 'need') then
    v_grupo := 'need';
  elsif exists (select 1 from public.mesa_loot_votes v
                 where v.dispute_id = _dispute_id and v.escolha = 'greed') then
    v_grupo := 'greed';
  else
    update public.mesa_loot_disputes
       set status = 'encerrada', desfecho = 'ninguem', encerrada_em = now()
     where id = _dispute_id
    returning * into v_disputa;
    return v_disputa;
  end if;

  -- Empate → nova rolagem SÓ ENTRE OS EMPATADOS, e a comparação seguinte
  -- acontece só dentro desse grupo (`v_chaveia`). Comparar a rolagem nova
  -- contra o grupo inteiro deixaria um terceiro, que nem estava empatado,
  -- ganhar do desempate — a rolagem extra é entre eles, não uma nova disputa.
  select array_agg(v.id) into v_chaveia
    from public.mesa_loot_votes v
   where v.dispute_id = _dispute_id and v.escolha = v_grupo;

  loop
    select max(coalesce(v.desempate, v.rolagem)) into v_max
      from public.mesa_loot_votes v where v.id = any(v_chaveia);

    select array_agg(v.id) into v_topo
      from public.mesa_loot_votes v
     where v.id = any(v_chaveia) and coalesce(v.desempate, v.rolagem) = v_max;

    v_empatados := coalesce(array_length(v_topo, 1), 0);
    exit when v_empatados <= 1;

    -- Salvaguarda: random() faz isso terminar quase sempre em uma ou duas
    -- rodadas, mas função de banco não fica em loop aberto. No limite, decide
    -- quem votou primeiro.
    v_rodadas := v_rodadas + 1;
    if v_rodadas > 20 then
      select array[v.id] into v_topo
        from public.mesa_loot_votes v
       where v.id = any(v_topo)
       order by v.created_at, v.id
       limit 1;
      exit;
    end if;

    update public.mesa_loot_votes v
       set desempate = floor(random() * 100)::int + 1
     where v.id = any(v_topo);
    v_chaveia := v_topo;
  end loop;

  select * into v_vencedor from public.mesa_loot_votes v where v.id = v_topo[1];

  perform public.mover_item_do_loot(v_disputa.item_id, v_vencedor.user_id, v_vencedor.character_id);

  update public.mesa_loot_disputes
     set status = 'encerrada',
         desfecho = v_grupo,
         vencedor_user_id = v_vencedor.user_id,
         vencedor_character_id = v_vencedor.character_id,
         encerrada_em = now()
   where id = _dispute_id
  returning * into v_disputa;

  return v_disputa;
end;
$$;

-- Cancelar (só o mestre): item volta a ser pegável, sem vencedor.
create or replace function public.cancelar_disputa(_dispute_id uuid)
returns public.mesa_loot_disputes language plpgsql security definer
set search_path = public as $$
declare
  v_disputa public.mesa_loot_disputes;
  v_mesa_id uuid;
begin
  select * into v_disputa from public.mesa_loot_disputes where id = _dispute_id for update;
  if not found then raise exception 'disputa_inexistente'; end if;

  select c.mesa_id into v_mesa_id
    from public.mesa_loot_containers c where c.id = v_disputa.container_id;
  if not public.is_mesa_mestre(v_mesa_id) then raise exception 'not_the_mestre'; end if;
  if v_disputa.status = 'encerrada' then return v_disputa; end if;

  delete from public.mesa_loot_disputes where id = _dispute_id returning * into v_disputa;
  return v_disputa;
end;
$$;

revoke execute on function public.abrir_disputa(uuid)               from public, anon;
revoke execute on function public.votar_na_disputa(uuid, text)      from public, anon;
revoke execute on function public.encerrar_disputa(uuid)            from public, anon;
revoke execute on function public.cancelar_disputa(uuid)            from public, anon;
grant  execute on function public.abrir_disputa(uuid)               to authenticated;
grant  execute on function public.votar_na_disputa(uuid, text)      to authenticated;
grant  execute on function public.encerrar_disputa(uuid)            to authenticated;
grant  execute on function public.cancelar_disputa(uuid)            to authenticated;

-- ─── Realtime ─────────────────────────────────────────────────
-- Com as tabelas na publicação, o cliente recebe postgres_changes (respeitando
-- RLS) e recarrega o baú sozinho — some o "quem chegou atrasado só descobre no
-- clique" da fase 1. Guardado num DO porque a publicação pode não existir (e
-- adicionar duas vezes é erro) em instalações self-hosted.
do $$
declare
  t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    return;
  end if;
  foreach t in array array['mesa_loot_items','mesa_loot_containers','mesa_loot_disputes','mesa_loot_votes'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
