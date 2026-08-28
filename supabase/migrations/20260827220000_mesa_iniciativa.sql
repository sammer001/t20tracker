-- ============================================================
-- INICIATIVA — ordem de turno compartilhada
-- ============================================================
-- Uma lista por mesa (a do combate em andamento), montada pelo mestre e vista
-- ao vivo por todo mundo. Monstros entram como linha sem personagem; jogadores
-- entram amarrados ao character_id, que é o que permite fechar o cabo solto do
-- loot: o resto da divisão de tibares vai pro primeiro na ordem de INICIATIVA,
-- caindo pra ordem de entrada só quando não há combate rolando.

create table public.mesa_iniciativa (
  mesa_id       uuid primary key references public.mesas(id) on delete cascade,
  rodada        int not null default 1 check (rodada >= 1),
  -- Entrada de quem está jogando agora. FK adicionada depois da outra tabela.
  turno_de      uuid,
  atualizada_em timestamptz not null default now()
);

create table public.mesa_iniciativa_entradas (
  id           uuid primary key default gen_random_uuid(),
  mesa_id      uuid not null references public.mesas(id) on delete cascade,
  nome         text not null check (char_length(nome) between 1 and 60),
  valor        int not null check (valor between -20 and 100),
  -- Preenchidos quando a linha é de um jogador da mesa (monstro fica nulo).
  character_id text,
  user_id      uuid references auth.users(id) on delete set null,
  created_at   timestamptz not null default now()
);

create index mesa_iniciativa_entradas_mesa_idx
  on public.mesa_iniciativa_entradas (mesa_id, valor desc, created_at);

alter table public.mesa_iniciativa
  add constraint mesa_iniciativa_turno_fk
  foreign key (turno_de) references public.mesa_iniciativa_entradas(id) on delete set null;

alter table public.mesa_iniciativa          enable row level security;
alter table public.mesa_iniciativa_entradas enable row level security;

-- A ordem de turno é pública dentro da mesa: todo membro lê, só o mestre mexe.
create policy "iniciativa_select" on public.mesa_iniciativa for select
  using (public.is_mesa_member(mesa_id));
create policy "iniciativa_insert" on public.mesa_iniciativa for insert
  with check (public.is_mesa_mestre(mesa_id));
create policy "iniciativa_update" on public.mesa_iniciativa for update
  using (public.is_mesa_mestre(mesa_id)) with check (public.is_mesa_mestre(mesa_id));
create policy "iniciativa_delete" on public.mesa_iniciativa for delete
  using (public.is_mesa_mestre(mesa_id));

create policy "iniciativa_entradas_select" on public.mesa_iniciativa_entradas for select
  using (public.is_mesa_member(mesa_id));
create policy "iniciativa_entradas_insert" on public.mesa_iniciativa_entradas for insert
  with check (public.is_mesa_mestre(mesa_id));
create policy "iniciativa_entradas_update" on public.mesa_iniciativa_entradas for update
  using (public.is_mesa_mestre(mesa_id)) with check (public.is_mesa_mestre(mesa_id));
create policy "iniciativa_entradas_delete" on public.mesa_iniciativa_entradas for delete
  using (public.is_mesa_mestre(mesa_id));

-- ─── O resto da divisão passa a seguir a iniciativa ───────────
-- Mesma função de antes; muda só o ORDER BY dos jogadores. A regra da spec:
-- primeiro na ordem de iniciativa leva o resto; sem iniciativa definida, vale a
-- ordem de entrada na campanha (que continua sendo o desempate também dentro
-- da iniciativa).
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

  for v_linha in
    select mm.user_id as uid, mm.character_id as cid
      from public.mesa_members mm
      left join lateral (
        select max(e.valor) as valor
          from public.mesa_iniciativa_entradas e
         where e.mesa_id = mm.mesa_id
           and (e.character_id = mm.character_id or e.user_id = mm.user_id)
      ) ini on true
     where mm.mesa_id = v_mesa_id
       and mm.role = 'jogador'
       and mm.character_id is not null
     order by (ini.valor is null), ini.valor desc, mm.joined_at, mm.id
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

-- ─── Realtime ─────────────────────────────────────────────────
do $$
declare
  t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    return;
  end if;
  foreach t in array array['mesa_iniciativa','mesa_iniciativa_entradas'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
