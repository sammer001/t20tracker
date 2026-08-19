-- Entitlements (livros licenciados) + homebrew de acesso restrito.
--
-- IMPORTANTE: as tabelas `races`/`classes` são criadas pelo Prisma, que roda
-- DEPOIS destas migrations. Por isso as policies delas ficam num bloco plpgsql
-- guardado por to_regclass — a migration não falha se a tabela ainda não existe,
-- e o mesmo arquivo pode ser reaplicado depois do `prisma migrate deploy`.

-- ── entitlements ────────────────────────────────────────────────────────────
-- `book` casa 1:1 com races.supplement_source / classes.supplement_source.
-- Sem UI de compra: linhas são inseridas na mão (admin/SQL) por enquanto.
create table if not exists public.user_entitlements (
  user_id    uuid not null references auth.users(id) on delete cascade,
  book       text not null,
  granted_at timestamptz not null default now(),
  primary key (user_id, book)
);

alter table public.user_entitlements enable row level security;

-- Só leitura, e só do próprio. Grant é operação de service_role (bypassa RLS).
drop policy if exists "entitlements_select_own" on public.user_entitlements;
create policy "entitlements_select_own" on public.user_entitlements for select
  using (user_id = auth.uid());

-- ── homebrew ────────────────────────────────────────────────────────────────
-- Conteúdo custom: pertence a um usuário, opcionalmente vinculado a uma mesa.
-- Vinculado a mesa => todos os membros veem (a UI marca "exclusivo" quando
-- owner_id != usuário atual). Sem mesa => privado do dono.
create table if not exists public.homebrew_content (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references auth.users(id) on delete cascade,
  mesa_id    uuid references public.mesas(id) on delete cascade,
  kind       text not null check (kind in ('raca','classe','origem','poder','item')),
  name       text not null,
  payload    jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists homebrew_content_mesa_idx on public.homebrew_content(mesa_id);

alter table public.homebrew_content enable row level security;

drop policy if exists "homebrew_select" on public.homebrew_content;
create policy "homebrew_select" on public.homebrew_content for select
  using (
    owner_id = auth.uid()
    or (mesa_id is not null and public.is_mesa_member(mesa_id))
  );

drop policy if exists "homebrew_insert" on public.homebrew_content;
create policy "homebrew_insert" on public.homebrew_content for insert
  with check (owner_id = auth.uid());

drop policy if exists "homebrew_update" on public.homebrew_content;
create policy "homebrew_update" on public.homebrew_content for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "homebrew_delete" on public.homebrew_content;
create policy "homebrew_delete" on public.homebrew_content for delete
  using (owner_id = auth.uid());

-- ── RLS no catálogo licenciado (defesa em profundidade) ─────────────────────
-- O gate real hoje é o WHERE em src/lib/entitlements.ts, porque as leituras de
-- catálogo passam por Prisma — que conecta com um role BYPASSRLS e IGNORA estas
-- policies. Elas existem para o dia em que algo ler races/classes via
-- supabase-js (client ou anon key): aí o gate vale sem ninguém lembrar do WHERE.
do $$
declare t text;
begin
  foreach t in array array['races','classes'] loop
    if to_regclass('public.' || t) is null then
      raise notice 'tabela public.% ainda não existe — rode de novo após prisma migrate deploy', t;
      continue;
    end if;

    execute format('alter table public.%I enable row level security', t);
    -- prod-hardening.sql pode ter criado catalog_read (using true) aqui; ela
    -- anularia o gate via OR entre policies permissivas. Removida.
    execute format('drop policy if exists "catalog_read" on public.%I', t);
    execute format('drop policy if exists "%s_select_entitled" on public.%I', t, t);
    execute format($f$
      create policy "%s_select_entitled" on public.%I for select
        using (
          supplement_source = 'Livro Básico'
          or exists (
            select 1 from public.user_entitlements e
            where e.user_id = auth.uid() and e.book = supplement_source
          )
        )
    $f$, t, t);
  end loop;
end $$;
