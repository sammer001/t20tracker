-- ============================================================
-- FORJA (fase 1) — conteúdo homebrew do autor, aprovado por mesa
-- ============================================================
-- Spec: docs/superpowers/specs/2026-09-30-forja-fase-1-design.md
--
-- A `homebrew_content` de 20260724100000 nasceu com `mesa_id` na própria
-- linha e com um insert que não conferia nada além do dono — qualquer pessoa
-- podia pendurar conteúdo numa mesa da qual não participa. Ela nunca foi usada
-- (0 linhas em produção em 2026-09-30), então é recriada em vez de migrada.
--
-- O desenho novo separa as duas coisas que a coluna misturava:
--   homebrew_content  o conteúdo, que é do AUTOR (pode valer em várias mesas);
--   mesa_homebrew     a relação com UMA campanha, que é onde mora a decisão
--                     do mestre (proposto → aprovado/recusado).
--
-- A ficha não lê daqui: ela guarda uma CÓPIA do poder/item (ver
-- lib/character/creationState.ts). Apagar ou editar o conteúdo não mexe em
-- ficha nenhuma — a ficha só fica sabendo que existe versão nova.

drop table if exists public.homebrew_content cascade;

create table public.homebrew_content (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  -- raça/classe/origem ficam reservadas para as próximas fases; o editor da
  -- fase 1 só cria poder e item.
  kind        text not null check (kind in ('raca','classe','origem','poder','item')),
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 4000),
  -- Definição mecânica (Power ou CreationItemDef, sem nome/descrição). O banco
  -- só limita o TAMANHO: o formato é validado pelos schemas do motor na
  -- gravação e de novo na leitura (lib/forja/schemas.ts) — o motor nunca
  -- lança com dado ruim, e um limite de forma aqui duplicaria o schema.
  payload     jsonb not null default '{}'::jsonb
    check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) <= 32768),
  -- Sobe a cada edição de conteúdo (trigger abaixo). É o que a ficha compara
  -- com a cópia dela para oferecer "versão nova".
  version     int not null default 1,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index homebrew_content_dono_idx on public.homebrew_content (owner_id, updated_at desc);

create table public.mesa_homebrew (
  mesa_id         uuid not null references public.mesas(id) on delete cascade,
  homebrew_id     uuid not null references public.homebrew_content(id) on delete cascade,
  status          text not null check (status in ('proposto','aprovado','recusado')),
  -- Última versão que o mestre aprovou. Sobrevive a uma edição posterior do
  -- autor: o conteúdo volta a 'proposto' para a versão nova, mas a ficha que
  -- tem a versão já aprovada continua aprovada (versão da ficha ≤ esta).
  versao_aprovada int,
  proposto_por    uuid not null references auth.users(id) on delete cascade,
  decidido_por    uuid references auth.users(id) on delete set null,
  decidido_em     timestamptz,
  created_at      timestamptz not null default now(),
  primary key (mesa_id, homebrew_id)
);

create index mesa_homebrew_conteudo_idx on public.mesa_homebrew (homebrew_id);

-- ─── Leitura ────────────────────────────────────────────────────

alter table public.homebrew_content enable row level security;
alter table public.mesa_homebrew    enable row level security;

-- O conteúdo é visível ao dono e a quem joga numa mesa onde ele foi proposto
-- ou aprovado — o mestre precisa ler o que vai decidir, e o jogador precisa
-- ler o que pode pôr na ficha. Recusado também: some da lista de uso pela UI,
-- não pela RLS, para o autor ainda enxergar o motivo de estar ali.
create policy "homebrew_select" on public.homebrew_content for select
  using (
    owner_id = auth.uid()
    or exists (
      select 1 from public.mesa_homebrew mh
      where mh.homebrew_id = homebrew_content.id
        and public.is_mesa_member(mh.mesa_id)
    )
  );

create policy "mesa_homebrew_select" on public.mesa_homebrew for select
  using (public.is_mesa_member(mesa_id));

-- ─── Escrita do conteúdo: só o dono ─────────────────────────────

create policy "homebrew_insert" on public.homebrew_content for insert
  with check (owner_id = auth.uid());
create policy "homebrew_update" on public.homebrew_content for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "homebrew_delete" on public.homebrew_content for delete
  using (owner_id = auth.uid());

-- Versão, carimbo e campos imutáveis. No banco, e não no cliente: a ficha
-- confia neste número para dizer "versão nova", então ele não pode depender
-- de o navegador mandar o valor certo.
create or replace function public.homebrew_antes_de_gravar()
returns trigger language plpgsql
set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.version    := 1;
    new.created_at := now();
    new.updated_at := now();
    return new;
  end if;

  -- Trocar o tipo quebraria toda cópia já feita (um poder que vira item);
  -- trocar o dono é transferência, que não existe.
  if new.kind is distinct from old.kind then
    raise exception 'homebrew_kind_imutavel';
  end if;
  if new.owner_id is distinct from old.owner_id then
    raise exception 'homebrew_dono_imutavel';
  end if;
  new.id         := old.id;
  new.created_at := old.created_at;

  if new.name is distinct from old.name
     or new.description is distinct from old.description
     or new.payload is distinct from old.payload then
    new.version    := old.version + 1;
    new.updated_at := now();
  else
    new.version    := old.version;
    new.updated_at := old.updated_at;
  end if;
  return new;
end;
$$;

create trigger homebrew_antes_de_gravar
  before insert or update on public.homebrew_content
  for each row execute function public.homebrew_antes_de_gravar();

-- Conteúdo editado depois de aprovado volta para a fila do mestre. A versão
-- já aprovada continua valendo (versao_aprovada fica), só a nova espera.
create or replace function public.homebrew_editado_volta_para_fila()
returns trigger language plpgsql security definer
set search_path = public as $$
begin
  if new.version > old.version then
    update public.mesa_homebrew
       set status = 'proposto', decidido_por = null, decidido_em = null
     where homebrew_id = new.id
       and status = 'aprovado'
       and coalesce(versao_aprovada, 0) < new.version;
  end if;
  return null;
end;
$$;

create trigger homebrew_editado_volta_para_fila
  after update on public.homebrew_content
  for each row execute function public.homebrew_editado_volta_para_fila();

revoke execute on function public.homebrew_antes_de_gravar()          from public, anon, authenticated;
revoke execute on function public.homebrew_editado_volta_para_fila() from public, anon, authenticated;

-- ─── Escrita da relação com a mesa: só por RPC ──────────────────
-- Sem insert/update/delete direto. As regras (quem propõe, quem decide, o que
-- a decisão grava) ficam num lugar só, e nenhum campo da decisão pode ser
-- escrito pelo cliente — o mesmo desenho do endurecimento de mesa_members.

revoke insert, update, delete on public.mesa_homebrew from anon, authenticated;

-- Propor conteúdo meu a uma mesa de que participo. Se quem propõe é o mestre,
-- já entra aprovado: pedir aprovação a si mesmo seria só um clique a mais.
-- Repropor (conteúdo recusado, ou editado depois de aprovado) volta a fila.
create or replace function public.forja_propor(_mesa_id uuid, _homebrew_id uuid)
returns text language plpgsql security definer
set search_path = public as $$
declare
  _versao int;
  _mestre boolean;
  _status text;
begin
  if auth.uid() is null then
    raise exception 'nao_autenticado';
  end if;
  if not public.is_mesa_member(_mesa_id) then
    raise exception 'nao_e_membro';
  end if;
  if not exists (select 1 from public.mesas where id = _mesa_id and status = 'active') then
    raise exception 'mesa_arquivada';
  end if;

  select version into _versao
    from public.homebrew_content
   where id = _homebrew_id and owner_id = auth.uid();
  if _versao is null then
    raise exception 'conteudo_nao_encontrado';
  end if;

  _mestre := public.is_mesa_mestre(_mesa_id);
  _status := case when _mestre then 'aprovado' else 'proposto' end;

  insert into public.mesa_homebrew as mh
    (mesa_id, homebrew_id, status, versao_aprovada, proposto_por, decidido_por, decidido_em)
  values
    (_mesa_id, _homebrew_id, _status,
     case when _mestre then _versao end,
     auth.uid(),
     case when _mestre then auth.uid() end,
     case when _mestre then now() end)
  on conflict (mesa_id, homebrew_id) do update
     set status          = excluded.status,
         versao_aprovada = coalesce(excluded.versao_aprovada, mh.versao_aprovada),
         proposto_por    = excluded.proposto_por,
         decidido_por    = excluded.decidido_por,
         decidido_em     = excluded.decidido_em;

  return _status;
end;
$$;

-- Aprovar ou recusar. Só o mestre. Aprovar grava a versão ATUAL do conteúdo;
-- recusar não apaga uma aprovação anterior (a versão velha continua valendo).
create or replace function public.forja_decidir(_mesa_id uuid, _homebrew_id uuid, _aprovar boolean)
returns void language plpgsql security definer
set search_path = public as $$
declare
  _versao int;
begin
  if not public.is_mesa_mestre(_mesa_id) then
    raise exception 'nao_e_mestre';
  end if;

  select hc.version into _versao
    from public.mesa_homebrew mh
    join public.homebrew_content hc on hc.id = mh.homebrew_id
   where mh.mesa_id = _mesa_id and mh.homebrew_id = _homebrew_id;
  if _versao is null then
    raise exception 'proposta_nao_encontrada';
  end if;

  update public.mesa_homebrew
     set status          = case when _aprovar then 'aprovado' else 'recusado' end,
         versao_aprovada = case when _aprovar then _versao else versao_aprovada end,
         decidido_por    = auth.uid(),
         decidido_em     = now()
   where mesa_id = _mesa_id and homebrew_id = _homebrew_id;
end;
$$;

-- Tirar o conteúdo da mesa: o mestre (de qualquer um) ou o autor (o seu).
-- Fichas que já copiaram o conteúdo não mudam — só perdem o selo de aprovado.
create or replace function public.forja_retirar(_mesa_id uuid, _homebrew_id uuid)
returns void language plpgsql security definer
set search_path = public as $$
begin
  if not (
    public.is_mesa_mestre(_mesa_id)
    or exists (
      select 1 from public.homebrew_content
       where id = _homebrew_id and owner_id = auth.uid()
    )
  ) then
    raise exception 'sem_permissao';
  end if;

  delete from public.mesa_homebrew
   where mesa_id = _mesa_id and homebrew_id = _homebrew_id;
end;
$$;

revoke execute on function public.forja_propor(uuid, uuid)           from public, anon;
revoke execute on function public.forja_decidir(uuid, uuid, boolean) from public, anon;
revoke execute on function public.forja_retirar(uuid, uuid)          from public, anon;
grant  execute on function public.forja_propor(uuid, uuid)           to authenticated;
grant  execute on function public.forja_decidir(uuid, uuid, boolean) to authenticated;
grant  execute on function public.forja_retirar(uuid, uuid)          to authenticated;
