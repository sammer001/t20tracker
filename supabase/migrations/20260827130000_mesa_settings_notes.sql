-- ============================================================
-- FERRAMENTAS DO MESTRE (fase 1): configurações da mesa e notas privadas
-- ============================================================
-- Duas tabelas que vivem inteiras no Supabase — nenhuma delas cruza a
-- fronteira com o Prisma (personagens/inventário), que é o que ainda trava o
-- baú de espólios.
--
-- Segurança: as duas nascem com RLS. O gate de mestre é o mesmo
-- is_mesa_mestre() que já existe; nada aqui depende de checagem na UI.

-- ─── Regras da mesa ───────────────────────────────────────────
-- 1:1 com mesas. Linha ausente = tudo no padrão (ver CONFIG_PADRAO no
-- cliente), então nenhuma mesa antiga precisa de backfill.
create table public.mesa_settings (
  mesa_id                    uuid primary key references public.mesas(id) on delete cascade,
  -- Minutos sem interação até a presença marcar o jogador como "ausente".
  ausente_apos_minutos       int not null default 5
    check (ausente_apos_minutos between 1 and 120),
  -- Timer da votação need/greed. NULL = sem timer (encerra quando todos votam,
  -- com botão manual pro mestre). Ainda não é lido por ninguém: o loot é fase
  -- seguinte, e a decisão de deixar isso configurável já estava tomada.
  need_greed_timeout_seconds int default 30
    check (need_greed_timeout_seconds between 5 and 600),
  updated_at                 timestamptz not null default now()
);

alter table public.mesa_settings enable row level security;

-- Todo mundo da mesa LÊ (a regra de presença vale pra todos os clientes);
-- só o mestre ESCREVE.
create policy "mesa_settings_select" on public.mesa_settings for select
  using (public.is_mesa_member(mesa_id));
create policy "mesa_settings_insert" on public.mesa_settings for insert
  with check (public.is_mesa_mestre(mesa_id));
create policy "mesa_settings_update" on public.mesa_settings for update
  using (public.is_mesa_mestre(mesa_id)) with check (public.is_mesa_mestre(mesa_id));
-- Sem policy de delete de propósito: a linha morre junto com a mesa (cascade).

-- ─── Notas de sessão ──────────────────────────────────────────
-- PRIVADAS DO AUTOR, não "do mestre da vez". A diferença importa na
-- transferência de cargo: as notas do mestre antigo continuam dele, e o mestre
-- novo não herda leitura — que é exatamente a exceção descrita na spec.
create table public.mesa_notes (
  id         uuid primary key default gen_random_uuid(),
  mesa_id    uuid not null references public.mesas(id) on delete cascade,
  author_id  uuid not null references auth.users(id) on delete cascade,
  title      text not null default '' check (char_length(title) <= 120),
  body       text not null default '' check (char_length(body) <= 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index mesa_notes_dono_idx on public.mesa_notes (mesa_id, author_id, updated_at desc);

alter table public.mesa_notes enable row level security;

-- Só o autor enxerga e mexe. Criar exige ainda ser membro da mesa: ninguém
-- pendura nota em mesa alheia.
create policy "mesa_notes_select" on public.mesa_notes for select
  using (author_id = auth.uid());
create policy "mesa_notes_insert" on public.mesa_notes for insert
  with check (author_id = auth.uid() and public.is_mesa_member(mesa_id));
create policy "mesa_notes_update" on public.mesa_notes for update
  using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "mesa_notes_delete" on public.mesa_notes for delete
  using (author_id = auth.uid());

-- ─── updated_at ───────────────────────────────────────────────
-- No banco, não no cliente: o "ordenar pelas mais recentes" da lista de notas
-- não pode depender de o navegador mandar o carimbo certo.
create or replace function public.mesa_touch_updated_at()
returns trigger language plpgsql
set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger mesa_settings_touch before update on public.mesa_settings
  for each row execute function public.mesa_touch_updated_at();
create trigger mesa_notes_touch before update on public.mesa_notes
  for each row execute function public.mesa_touch_updated_at();
