-- ============================================================
-- TRANSFERÊNCIA DO CARGO DE MESTRE (seção 4 da spec)
-- ============================================================
-- Não dá pra fazer por UPDATE direto: a policy mesas_update tem
-- `with check (mestre_id = auth.uid())`, ou seja, o mestre só pode salvar
-- linhas em que ele CONTINUA sendo o mestre. É proteção boa (ninguém rouba a
-- mesa), e por isso a transferência mora num RPC.
--
-- Decisão tomada: transferência UNILATERAL, com aviso na tela de quem
-- transfere. Aceite do novo mestre adiciona um passo e um estado intermediário
-- ("convite pendente") pra resolver um problema que uma mesa de amigos resolve
-- conversando; e é reversível — o novo mestre transfere de volta.
--
-- O conteúdo da campanha (baús, iniciativa, configurações) é da MESA, não do
-- usuário, então atravessa a transferência intacto. A exceção são as notas de
-- sessão, que a RLS prende ao autor de propósito: quem sai continua dono das
-- suas, e o mestre novo não herda leitura.

-- Espectador: quem está na mesa pra assistir, sem personagem. É a terceira
-- saída da tela de escolha do mestre antigo (as outras são escolher um
-- personagem ou criar um).
alter table public.mesa_members
  add column espectador boolean not null default false;

-- ─── Transferir ───────────────────────────────────────────────
create or replace function public.transferir_mestre(_mesa_id uuid, _novo_mestre uuid)
returns public.mesas language plpgsql security definer
set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_mesa  public.mesas;
  v_alvo  public.mesa_members;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if not public.is_mesa_mestre(_mesa_id) then raise exception 'not_the_mestre'; end if;
  if _novo_mestre = v_uid then raise exception 'ja_e_o_mestre'; end if;

  select * into v_alvo
    from public.mesa_members mm
   where mm.mesa_id = _mesa_id and mm.user_id = _novo_mestre;
  if not found then raise exception 'novo_mestre_nao_e_membro'; end if;

  -- Quem recebe vira mestre e deixa de ser espectador (ele vai conduzir).
  update public.mesa_members
     set role = 'mestre', espectador = false
   where mesa_id = _mesa_id and user_id = _novo_mestre;

  -- Quem passa o bastão vira jogador comum. O personagem dele fica como está
  -- (normalmente nenhum) — é isso que faz a sala pedir que ele escolha um.
  update public.mesa_members
     set role = 'jogador'
   where mesa_id = _mesa_id and user_id = v_uid;

  update public.mesas
     set mestre_id = _novo_mestre
   where id = _mesa_id
  returning * into v_mesa;

  return v_mesa;
end;
$$;

-- ─── Assistir ─────────────────────────────────────────────────
-- Terceira opção da tela de escolha: fica na mesa, sem personagem, e a sala
-- para de perguntar. Reversível — escolher um personagem depois desmarca.
create or replace function public.virar_espectador(_mesa_id uuid)
returns public.mesa_members language plpgsql security definer
set search_path = public as $$
declare
  v_uid    uuid := auth.uid();
  v_membro public.mesa_members;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if not public.is_mesa_member(_mesa_id) then raise exception 'not_a_member'; end if;

  update public.mesa_members
     set espectador = true, character_id = null
   where mesa_id = _mesa_id and user_id = v_uid
  returning * into v_membro;

  return v_membro;
end;
$$;

-- set_my_character passa a desmarcar espectador: escolher um personagem é
-- justamente deixar de só assistir.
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
     set character_id = _character_id,
         espectador = case when _character_id is null then espectador else false end
   where mesa_id = _mesa_id and user_id = v_uid
  returning * into v_member;
  return v_member;
end;
$$;

-- ─── Roster sabe quem só assiste ──────────────────────────────
drop function if exists public.get_mesa_roster(uuid);

create or replace function public.get_mesa_roster(_mesa_id uuid)
returns table (
  user_id uuid, display_name text, role text,
  character_id text, character_name text, class_name text, level int,
  current_hp int, max_hp int, current_pm int, max_pm int,
  espectador boolean
)
language plpgsql security definer stable
set search_path = public as $$
begin
  if not public.is_mesa_member(_mesa_id) then
    raise exception 'not_a_member';
  end if;

  return query
  select
    mm.user_id,
    coalesce(p.display_name, 'Jogador')        as display_name,
    mm.role,
    mm.character_id,
    c.name                                     as character_name,
    cl.name                                    as class_name,
    c.level,
    c.current_hp,
    c.max_hp,
    c.current_pm,
    c.max_pm,
    mm.espectador
  from public.mesa_members mm
  left join public.profiles p   on p.user_id = mm.user_id
  left join public.characters c on c.id = mm.character_id
  left join lateral (
    select cls.name
    from public.character_classes cc
    join public.classes cls on cls.id = cc.class_id
    where cc.character_id = c.id
    order by cc.class_level desc
    limit 1
  ) cl on true
  where mm.mesa_id = _mesa_id
  order by (mm.role = 'mestre') desc, mm.joined_at;
end;
$$;

revoke execute on function public.get_mesa_roster(uuid)          from public, anon;
revoke execute on function public.transferir_mestre(uuid, uuid)  from public, anon;
revoke execute on function public.virar_espectador(uuid)         from public, anon;
revoke execute on function public.set_my_character(uuid, text)   from public, anon;
grant  execute on function public.get_mesa_roster(uuid)          to authenticated;
grant  execute on function public.transferir_mestre(uuid, uuid)  to authenticated;
grant  execute on function public.virar_espectador(uuid)         to authenticated;
grant  execute on function public.set_my_character(uuid, text)   to authenticated;
