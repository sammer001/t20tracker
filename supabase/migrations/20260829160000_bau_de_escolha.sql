-- ============================================================
-- BAÚ DE ESCOLHA — recompensa de quest, um item por jogador
-- ============================================================
-- "Cada um escolhe um, e o que foi escolhido some pro próximo" já era metade
-- do baú: claimed_by + `for update` fazem exatamente isso desde a fase 1. O
-- que faltava era o TETO por pessoa, senão o primeiro a clicar leva tudo.
--
-- UMA coluna, não duas. A alternativa óbvia era `modo text` + `limite int`,
-- mas isso admite estado inválido (modo='escolha' com limite nulo) que alguém
-- teria que defender em todo lugar. Aqui o limite É o modo:
--
--   limite_por_jogador null → baú livre (o de hoje): pega à vontade, e
--                             need/greed disponível;
--   limite_por_jogador  N   → cada jogador leva no máximo N itens DESTE baú,
--                             e disputa não se abre — são dois jeitos
--                             diferentes de resolver a mesma briga, e ligar
--                             os dois no mesmo baú só confunde a mesa.

alter table public.mesa_loot_containers
  add column limite_por_jogador int check (limite_por_jogador between 1 and 99);

comment on column public.mesa_loot_containers.limite_por_jogador is
  'null = baú livre. N = cada jogador leva no máximo N itens deste baú (recompensa de quest).';

-- ─── Pegar, agora com teto ────────────────────────────────────
create or replace function public.pegar_item_do_loot(_item_id uuid)
returns public.mesa_loot_items language plpgsql security definer
set search_path = public as $$
declare
  v_uid          uuid := auth.uid();
  v_item         public.mesa_loot_items;
  v_mesa_id      uuid;
  v_visivel      boolean;
  v_limite       int;
  v_meus         int;
  v_character_id text;
  v_novos        jsonb;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;

  select * into v_item from public.mesa_loot_items where id = _item_id for update;
  if not found then raise exception 'item_inexistente'; end if;
  if v_item.claimed_by is not null then raise exception 'item_ja_pego'; end if;

  select c.mesa_id, c.visible_to_players, c.limite_por_jogador
    into v_mesa_id, v_visivel, v_limite
    from public.mesa_loot_containers c where c.id = v_item.container_id;

  if not public.is_mesa_member(v_mesa_id) then raise exception 'not_a_member'; end if;
  if not v_visivel and not public.is_mesa_mestre(v_mesa_id) then
    raise exception 'bau_nao_liberado';
  end if;

  -- Teto por pessoa. A trava na linha do ITEM não basta aqui: duas abas
  -- pegando itens DIFERENTES do mesmo baú travariam linhas diferentes, cada
  -- uma contaria zero escolhas e as duas passariam. Então, e só neste modo,
  -- a contagem acontece com o BAÚ travado — quem chegar depois espera e
  -- recontará com a escolha anterior já registrada. O baú livre segue sem
  -- serialização nenhuma.
  if v_limite is not null then
    perform 1 from public.mesa_loot_containers where id = v_item.container_id for update;

    select count(*) into v_meus
      from public.mesa_loot_items i
     where i.container_id = v_item.container_id and i.claimed_by = v_uid;

    if v_meus >= v_limite then raise exception 'ja_escolheu'; end if;
  end if;

  select mm.character_id into v_character_id
    from public.mesa_members mm
   where mm.mesa_id = v_mesa_id and mm.user_id = v_uid;
  if v_character_id is null then raise exception 'sem_personagem'; end if;
  if not public.owns_character(v_character_id) then raise exception 'character_not_owned'; end if;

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

-- ─── Disputa não entra em baú de escolha ──────────────────────
-- Need/greed e "um por cabeça" resolvem a MESMA briga por caminhos diferentes.
-- Deixar os dois no mesmo baú produz a pergunta sem resposta: disputar um item
-- que já seria seu por direito de vez?
create or replace function public.abrir_disputa(_item_id uuid)
returns public.mesa_loot_disputes language plpgsql security definer
set search_path = public as $$
declare
  v_item    public.mesa_loot_items;
  v_mesa_id uuid;
  v_limite  int;
  v_segundos int;
  v_disputa public.mesa_loot_disputes;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;

  select * into v_item from public.mesa_loot_items where id = _item_id for update;
  if not found then raise exception 'item_inexistente'; end if;
  if v_item.claimed_by is not null then raise exception 'item_ja_pego'; end if;

  select c.mesa_id, c.limite_por_jogador into v_mesa_id, v_limite
    from public.mesa_loot_containers c where c.id = v_item.container_id;
  if not public.is_mesa_mestre(v_mesa_id) then raise exception 'not_the_mestre'; end if;
  if v_limite is not null then raise exception 'bau_de_escolha'; end if;

  if exists (select 1 from public.mesa_loot_disputes d
              where d.item_id = _item_id and d.status = 'aberta') then
    raise exception 'disputa_ja_aberta';
  end if;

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
