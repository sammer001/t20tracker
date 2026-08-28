-- ============================================================
-- CORREÇÃO DE REGRA — o piso do PV é o limiar de MORTE
-- ============================================================
-- definir_vitais() nasceu clampando PV em −max_hp, que não é regra nenhuma.
-- O Livro Básico (Ferimentos & Morte) diz que o personagem morre quando chega
-- a −10 OU a um número negativo igual à METADE dos PV totais, o que for menor
-- (o mais negativo dos dois). Os exemplos do livro fixam a leitura: 12 PV
-- morre em −10; 30 PV morre em −15.
--
-- O clamp velho dava −30 de folga pro personagem de 30 PV (o dobro do certo).
-- A mesma correção foi feita no cliente (lib/engine/morte.ts), e as duas
-- contas precisam concordar: o banco é quem decide, a tela é quem prevê.
create or replace function public.definir_vitais(
  _character_id text,
  _current_hp int default null,
  _current_pm int default null
)
returns table (current_hp int, max_hp int, current_pm int, max_pm int)
language plpgsql security definer
set search_path = public as $$
declare
  v_max_hp   int;
  v_max_pm   int;
  v_piso_pv  int;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not public.owns_character(_character_id)
     and not public.can_view_character(_character_id) then
    raise exception 'sem_permissao';
  end if;

  select c.max_hp, c.max_pm into v_max_hp, v_max_pm
    from public.characters c where c.id = _character_id;
  if not found then raise exception 'personagem_inexistente'; end if;

  -- −10 ou −metade dos PV, o que for MENOR (mais negativo).
  v_piso_pv := -greatest(10, floor(greatest(v_max_hp, 0) / 2.0)::int);

  update public.characters c
     set current_hp = case
           when _current_hp is null then c.current_hp
           else greatest(v_piso_pv, least(_current_hp, greatest(v_max_hp, 0)))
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
