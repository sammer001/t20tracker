-- mesas: a game table owned by a mestre
create table public.mesas (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  mestre_id   uuid not null references auth.users(id) on delete cascade,
  invite_code text not null unique,
  status      text not null default 'active' check (status in ('active','archived')),
  created_at  timestamptz not null default now()
);

-- mesa_members: persistent membership (mestre + jogadores)
-- character_id is plain text (no cross-tool FK to Prisma-managed characters)
create table public.mesa_members (
  id           uuid primary key default gen_random_uuid(),
  mesa_id      uuid not null references public.mesas(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         text not null check (role in ('mestre','jogador')),
  character_id text,
  joined_at    timestamptz not null default now(),
  unique (mesa_id, user_id)
);

-- profiles: display name per user (mirrors auth.users)
create table public.profiles (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  created_at   timestamptz not null default now()
);

alter table public.mesas        enable row level security;
alter table public.mesa_members enable row level security;
alter table public.profiles     enable row level security;
