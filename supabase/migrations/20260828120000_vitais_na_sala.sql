-- ============================================================
-- VITAIS NA SALA — PV e PM dos personagens no roster
-- ============================================================
-- Pra sala mostrar barras de PV/PM (e o mestre aplicar dano fora de combate),
-- os vitais precisam existir no banco e chegar no roster.
--
-- PV já morava em colunas (current_hp/max_hp, esta última espelhada do motor
-- por syncMaxPv). PM não: o atual vivia só na store e sumia ao fechar a aba —
-- um bug da ficha que a sala apenas tornaria visível. Agora PM ganha o mesmo
-- tratamento do PV: `current_pm` (play-state, null = cheio) e `max_pm`
-- (espelho do motor, que é quem sabe calcular o teto).
alter table public.characters
  add column current_pm int,
  add column max_pm     int not null default 0;

-- ─── Roster com vitais ────────────────────────────────────────
-- O tipo de retorno muda, então precisa de drop antes do create.
drop function if exists public.get_mesa_roster(uuid);

create or replace function public.get_mesa_roster(_mesa_id uuid)
returns table (
  user_id uuid, display_name text, role text,
  character_id text, character_name text, class_name text, level int,
  current_hp int, max_hp int, current_pm int, max_pm int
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
    c.max_pm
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

revoke execute on function public.get_mesa_roster(uuid) from public, anon;
grant  execute on function public.get_mesa_roster(uuid) to authenticated;

-- ─── Mestre e dono ajustam os vitais ──────────────────────────
-- Quem pode: o DONO do personagem (é a ficha dele) e o MESTRE da mesa em que
-- o personagem está jogando — can_view_character() é exatamente esse gate, e
-- reusá-lo mantém "quem vê a ficha na sessão" e "quem aplica dano" na mesma
-- regra. Ninguém mais escreve em ficha alheia.
--
-- O clamp vive aqui, não só na tela: PV entre -max e max (T20 deixa o
-- personagem passar de 0 até morrer em -max), PM entre 0 e max. Passar null
-- num dos dois deixa aquele valor como está.
create or replace function public.definir_vitais(
  _character_id text,
  _current_hp int default null,
  _current_pm int default null
)
returns table (current_hp int, max_hp int, current_pm int, max_pm int)
language plpgsql security definer
set search_path = public as $$
declare
  v_max_hp int;
  v_max_pm int;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not public.owns_character(_character_id)
     and not public.can_view_character(_character_id) then
    raise exception 'sem_permissao';
  end if;

  select c.max_hp, c.max_pm into v_max_hp, v_max_pm
    from public.characters c where c.id = _character_id;
  if not found then raise exception 'personagem_inexistente'; end if;

  update public.characters c
     set current_hp = case
           when _current_hp is null then c.current_hp
           else greatest(-v_max_hp, least(_current_hp, v_max_hp))
         end,
         current_pm = case
           when _current_pm is null then c.current_pm
           else greatest(0, least(_current_pm, v_max_pm))
         end,
         updated_at = now()
   where c.id = _character_id
  returning c.current_hp, c.max_hp, c.current_pm, c.max_pm
   into current_hp, max_hp, current_pm, max_pm;

  return next;
end;
$$;

revoke execute on function public.definir_vitais(text, int, int) from public, anon;
grant  execute on function public.definir_vitais(text, int, int) to authenticated;
