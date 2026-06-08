# Auth + Multiplayer Foundation (Mesas) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the smallest end-to-end multiplayer slice — real magic-link auth, plus creating/joining a persistent "mesa" with live presence — on top of Supabase RLS.

**Architecture:** Two new domains. (1) Auth via `@supabase/ssr` (browser + server clients + middleware session refresh + route protection). (2) Mesa domain lives entirely in Supabase (SQL migrations for `mesas`/`mesa_members`/`profiles`, RLS policies, and 3 `SECURITY DEFINER` functions), accessed only through the **Supabase client** so RLS is enforced (never Prisma, which bypasses RLS). Realtime Presence rides a per-mesa channel and is kept separate from the persistent roster.

**Tech Stack:** Next.js 16 (App Router), React 18, TypeScript, `@supabase/ssr` 0.10.x, `@supabase/supabase-js` 2.x, PostgreSQL (Supabase), Zod, Vitest 4 (unit + new DB-integration suite), Supabase CLI (local stack).

**Source spec:** `docs/superpowers/specs/2026-06-08-auth-multiplayer-foundation-design.md`

---

## Integration notes (read before starting)

These decisions resolve real cross-tool friction and are assumed by every task below:

1. **No DB-level FK on `mesa_members.character_id`.** `characters` is Prisma-managed; `mesas` is Supabase-migration-managed. A hard FK across the two toolchains creates migration-ordering pain. Integrity is enforced inside `join_mesa` (ownership check) + app validation. The column is plain `text`.
2. **All mesa-domain functions are `plpgsql`.** plpgsql bodies are not deeply validated at creation time, so the functions create cleanly even on a fresh DB where the Prisma `characters` table doesn't exist yet.
3. **The local test DB is built in two layers:** `supabase db reset` (applies mesa migrations) **then** `npx prisma db push` (materializes `characters`, `races`, `classes`, etc.). No FK between the layers means order is flexible; we standardize on reset-then-push.
4. **Test data is seeded with the service-role client** (bypasses RLS). Prisma `@default(uuid())` is generated client-side, so the DB columns have **no default** — every seeded `id` must be provided explicitly (`crypto.randomUUID()`).
5. **UI tasks use manual verification, not automated tests.** The codebase has no component/E2E test framework and the spec puts those out of scope. Logic and DB layers are covered by Vitest.

**Prerequisites the executor must have:** Docker (for `supabase start`), the Supabase CLI (`npx supabase`), and the existing Supabase project env vars in `.env`.

---

## File map

**Create:**
- `supabase/migrations/*_mesas_tables.sql` — tables + enable RLS
- `supabase/migrations/*_mesas_policies.sql` — helper fns + RLS policies
- `supabase/migrations/*_profiles_trigger.sql` — auto-create profile on signup
- `supabase/migrations/*_mesas_functions.sql` — create_mesa / join_mesa / get_mesa_roster
- `src/lib/supabase/client.ts` — browser client factory
- `src/lib/supabase/server.ts` — server client factory (async cookies)
- `src/lib/supabase/middleware.ts` — `updateSession()` (refresh + protect)
- `middleware.ts` (repo root) — wires `updateSession`
- `src/app/login/page.tsx` — magic-link login
- `src/app/auth/callback/route.ts` — exchange code → session
- `src/app/auth/signout/route.ts` — logout
- `src/lib/mesa/schemas.ts` — Zod input schemas
- `src/lib/mesa/api.ts` — typed RPC wrappers
- `src/lib/mesa/schemas.test.ts` — Zod unit tests
- `src/hooks/useMesaPresence.ts` — Realtime presence hook
- `src/components/mesa/CreateMesaForm.tsx`, `JoinMesaForm.tsx`, `RosterList.tsx`, `InviteCode.tsx`
- `src/app/mesas/page.tsx` — my mesas (list + create + join)
- `src/app/mesas/[id]/page.tsx` — the room (roster + presence)
- `tests/integration/helpers.ts` — two-user harness + character seed
- `tests/integration/mesas.rls.test.ts`, `mesas.functions.test.ts`, `roster.test.ts`
- `vitest.config.ts`, `.env.test`

**Modify:**
- `src/app/api/characters/route.ts` — use `@/lib/supabase/server` + fix `@/lib/prisma` import
- `package.json` — add `test:int` script + supabase devDep

---

## Phase 0 — Setup & prerequisites

### Task 1: Initialize git + baseline commit

**Files:**
- Create: `.gitignore` (if missing entries)

- [ ] **Step 1: Initialize the repository**

This project is not yet a git repo (commits in later steps depend on it).

Run:
```bash
git init
git config user.name "Dev" 2>/dev/null || true
```
Expected: `Initialized empty Git repository ...`

- [ ] **Step 2: Ensure `.gitignore` ignores secrets and build output**

Create or append to `.gitignore`:
```gitignore
node_modules/
.next/
.env
.env.test
.vs/
*.tsbuildinfo
```

- [ ] **Step 3: Baseline commit of current code**

Run:
```bash
git add -A
git commit -m "chore: baseline commit before auth/multiplayer foundation"
```
Expected: a commit is created with the existing tree.

---

### Task 2: Supabase local stack + Vitest integration config

**Files:**
- Create: `vitest.config.ts`, `.env.test`
- Modify: `package.json`

- [ ] **Step 1: Initialize the Supabase local project**

Run:
```bash
npx supabase init
npx supabase start
```
Expected: `supabase start` prints `API URL`, `anon key`, and `service_role key`. Keep this output.

- [ ] **Step 2: Capture local credentials into `.env.test`**

Create `.env.test` using the values printed by `supabase start`:
```dotenv
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_ANON_KEY=<anon key from supabase start>
SUPABASE_SERVICE_ROLE_KEY=<service_role key from supabase start>
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
```

- [ ] **Step 3: Add a Vitest config that separates unit vs integration**

Create `vitest.config.ts`:
```ts
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  test: {
    environment: "node",
    // Unit tests are colocated *.test.ts under src/.
    // Integration tests live under tests/integration and need the local stack.
    include: ["src/**/*.test.ts", "tests/integration/**/*.test.ts"],
    // Integration tests must not run in parallel against the shared local DB.
    fileParallelism: false,
  },
});
```

- [ ] **Step 4: Add scripts + supabase devDependency**

In `package.json`, add to `"scripts"`:
```json
"test:int": "vitest run tests/integration",
"db:test:setup": "supabase db reset && prisma db push --skip-generate"
```
Then run:
```bash
npm install --save-dev supabase --legacy-peer-deps
```
Expected: `supabase` added under devDependencies.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: add supabase local stack + vitest integration config"
```

---

## Phase 1 — Database migrations

### Task 3: Tables + enable RLS

**Files:**
- Create: `supabase/migrations/*_mesas_tables.sql`

- [ ] **Step 1: Create the migration file**

Run:
```bash
npx supabase migration new mesas_tables
```
Expected: prints a path like `supabase/migrations/<timestamp>_mesas_tables.sql`.

- [ ] **Step 2: Write the tables + enable RLS**

Put this in the generated `*_mesas_tables.sql`:
```sql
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
```

- [ ] **Step 3: Apply migrations to the local DB**

Run:
```bash
npx supabase db reset
```
Expected: migrations apply with no error; final line indicates the reset completed.

- [ ] **Step 4: Verify the tables exist**

Run:
```bash
npx supabase db reset && echo "OK tables migration applies cleanly"
```
Expected: ends with `OK tables migration applies cleanly`.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations
git commit -m "feat(db): mesas, mesa_members, profiles tables with RLS enabled"
```

---

### Task 4: Helper functions + RLS policies

**Files:**
- Create: `supabase/migrations/*_mesas_policies.sql`

- [ ] **Step 1: Create the migration file**

Run:
```bash
npx supabase migration new mesas_policies
```

- [ ] **Step 2: Write the SECURITY DEFINER helpers**

Put this at the top of the generated `*_mesas_policies.sql`:
```sql
-- Membership check that bypasses RLS (avoids policy recursion on mesa_members)
create or replace function public.is_mesa_member(_mesa_id uuid)
returns boolean language sql security definer stable
set search_path = public as $$
  select exists (
    select 1 from public.mesa_members
    where mesa_id = _mesa_id and user_id = auth.uid()
  );
$$;

-- GM check that bypasses RLS
create or replace function public.is_mesa_mestre(_mesa_id uuid)
returns boolean language sql security definer stable
set search_path = public as $$
  select exists (
    select 1 from public.mesas
    where id = _mesa_id and mestre_id = auth.uid()
  );
$$;
```

- [ ] **Step 3: Write the RLS policies (append to the same file)**

```sql
-- mesas
create policy "mesas_select" on public.mesas for select
  using (mestre_id = auth.uid() or public.is_mesa_member(id));
create policy "mesas_insert" on public.mesas for insert
  with check (mestre_id = auth.uid());
create policy "mesas_update" on public.mesas for update
  using (mestre_id = auth.uid()) with check (mestre_id = auth.uid());
create policy "mesas_delete" on public.mesas for delete
  using (mestre_id = auth.uid());

-- mesa_members
create policy "members_select" on public.mesa_members for select
  using (public.is_mesa_member(mesa_id));
create policy "members_insert" on public.mesa_members for insert
  with check (user_id = auth.uid());
create policy "members_update" on public.mesa_members for update
  using (user_id = auth.uid() or public.is_mesa_mestre(mesa_id))
  with check (user_id = auth.uid() or public.is_mesa_mestre(mesa_id));
create policy "members_delete" on public.mesa_members for delete
  using (user_id = auth.uid() or public.is_mesa_mestre(mesa_id));

-- profiles
create policy "profiles_select" on public.profiles for select
  using (auth.role() = 'authenticated');
create policy "profiles_update" on public.profiles for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
```

- [ ] **Step 4: Apply and verify**

Run:
```bash
npx supabase db reset && echo "OK policies migration applies cleanly"
```
Expected: ends with `OK policies migration applies cleanly`.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations
git commit -m "feat(db): RLS helpers + policies for mesas/mesa_members/profiles"
```

---

### Task 5: Profile auto-creation trigger

**Files:**
- Create: `supabase/migrations/*_profiles_trigger.sql`

- [ ] **Step 1: Create the migration file**

Run:
```bash
npx supabase migration new profiles_trigger
```

- [ ] **Step 2: Write the trigger**

Put this in the generated file:
```sql
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = public as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, split_part(coalesce(new.email, 'jogador'), '@', 1))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

- [ ] **Step 3: Apply and verify**

Run:
```bash
npx supabase db reset && echo "OK trigger migration applies cleanly"
```
Expected: ends with `OK trigger migration applies cleanly`.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations
git commit -m "feat(db): auto-create profile on auth.users insert"
```

---

### Task 6: Domain functions (create_mesa / join_mesa / get_mesa_roster)

**Files:**
- Create: `supabase/migrations/*_mesas_functions.sql`

- [ ] **Step 1: Create the migration file**

Run:
```bash
npx supabase migration new mesas_functions
```

- [ ] **Step 2: Write the invite-code generator + create_mesa**

Put this in the generated file:
```sql
-- 6-char code, ambiguous chars (I,O,0,1) excluded
create or replace function public.gen_invite_code()
returns text language plpgsql as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  i int;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, floor(random()*length(alphabet))::int + 1, 1);
    end loop;
    exit when not exists (select 1 from public.mesas where invite_code = code);
  end loop;
  return code;
end;
$$;

create or replace function public.create_mesa(name text)
returns public.mesas language plpgsql security definer
set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_mesa public.mesas;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  insert into public.mesas (name, mestre_id, invite_code)
  values (name, v_uid, public.gen_invite_code())
  returning * into v_mesa;
  insert into public.mesa_members (mesa_id, user_id, role)
  values (v_mesa.id, v_uid, 'mestre');
  return v_mesa;
end;
$$;
```

- [ ] **Step 3: Write join_mesa (append to the same file)**

```sql
create or replace function public.join_mesa(code text, character_id text)
returns public.mesa_members language plpgsql security definer
set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_mesa public.mesas;
  v_member public.mesa_members;
  v_owner text;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;

  select * into v_mesa from public.mesas where invite_code = code;
  if v_mesa.id is null then raise exception 'invalid_code'; end if;
  if v_mesa.status <> 'active' then raise exception 'mesa_archived'; end if;

  -- character must exist and belong to caller (characters.user_id is text)
  select user_id into v_owner from public.characters where id = character_id;
  if v_owner is null then raise exception 'character_not_found'; end if;
  if v_owner <> v_uid::text then raise exception 'character_not_owned'; end if;

  -- idempotent: already a member → return existing membership
  select * into v_member from public.mesa_members
    where mesa_id = v_mesa.id and user_id = v_uid;
  if v_member.id is not null then
    return v_member;
  end if;

  insert into public.mesa_members (mesa_id, user_id, role, character_id)
  values (v_mesa.id, v_uid, 'jogador', character_id)
  returning * into v_member;
  return v_member;
end;
$$;
```

- [ ] **Step 4: Write get_mesa_roster (append to the same file)**

```sql
create or replace function public.get_mesa_roster(_mesa_id uuid)
returns table (
  user_id uuid, display_name text, role text,
  character_id text, character_name text, class_name text, level int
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
    c.level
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
  order by mm.role desc, mm.joined_at;  -- 'mestre' sorts after 'jogador'? force below
end;
$$;
```

> Note: `order by mm.role desc` puts `mestre` before `jogador` alphabetically-reversed; if you want mestre always first regardless, change to `order by (mm.role = 'mestre') desc, mm.joined_at`.

- [ ] **Step 5: Apply and verify**

Run:
```bash
npx supabase db reset && echo "OK functions migration applies cleanly"
```
Expected: ends with `OK functions migration applies cleanly` (functions create even though `characters`/`classes` don't exist yet — they are plpgsql).

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations
git commit -m "feat(db): create_mesa, join_mesa, get_mesa_roster functions"
```

---

## Phase 2 — Database integration tests (TDD)

### Task 7: Integration test harness

**Files:**
- Create: `tests/integration/helpers.ts`

- [ ] **Step 1: Write the harness**

Create `tests/integration/helpers.ts`:
```ts
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { config } from "dotenv";

config({ path: ".env.test" });

const URL = process.env.SUPABASE_URL!;
const ANON = process.env.SUPABASE_ANON_KEY!;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export const admin = createClient(URL, SERVICE, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Create (idempotently) a confirmed user and return a client authed as them.
export async function userClient(email: string): Promise<{ client: SupabaseClient; userId: string }> {
  const password = "test-password-123";
  // create the user (ignore "already registered")
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  let userId = created.data.user?.id ?? "";
  if (!userId) {
    // already exists → look it up
    const list = await admin.auth.admin.listUsers();
    userId = list.data.users.find((u) => u.email === email)?.id ?? "";
  }
  const client = createClient(URL, ANON, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const signin = await client.auth.signInWithPassword({ email, password });
  if (signin.error) throw signin.error;
  return { client, userId };
}

// Seed a minimal race + class + character (owned by userId). Returns characterId.
export async function seedCharacter(userId: string): Promise<string> {
  const raceId = randomUUID();
  const classId = randomUUID();
  const charId = randomUUID();
  await admin.from("races").insert({ id: raceId, name: `race-${raceId}`, description: "x" });
  await admin.from("classes").insert({ id: classId, name: `class-${classId}`, description: "x", hit_die: "d8" });
  await admin.from("characters").insert({
    id: charId, user_id: userId, race_id: raceId, name: "Hero", current_hp: 10, max_hp: 10,
  });
  await admin.from("character_classes").insert({
    id: randomUUID(), character_id: charId, class_id: classId, class_level: 3,
  });
  return charId;
}

// Wipe mesa-domain rows between tests (FK cascade handles members).
export async function cleanMesas() {
  await admin.from("mesa_members").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await admin.from("mesas").delete().neq("id", "00000000-0000-0000-0000-000000000000");
}
```

- [ ] **Step 2: Install dotenv if absent**

Run:
```bash
npm install --save-dev dotenv --legacy-peer-deps
```

- [ ] **Step 3: Build the test DB (reset + push)**

Run:
```bash
npx supabase db reset
npx prisma db push --skip-generate
```
Expected: reset applies all migrations; `prisma db push` reports the database is in sync (creates `characters`, `races`, `classes`, etc.).

- [ ] **Step 4: Commit**

```bash
git add tests/integration/helpers.ts package.json package-lock.json
git commit -m "test(int): supabase two-user harness + character seed"
```

---

### Task 8: RLS boundary tests (mesas / mesa_members)

**Files:**
- Test: `tests/integration/mesas.rls.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `tests/integration/mesas.rls.test.ts`:
```ts
import { describe, it, expect, beforeEach } from "vitest";
import { userClient, cleanMesas } from "./helpers";

describe("RLS: mesa isolation between users", () => {
  beforeEach(async () => {
    await cleanMesas();
  });

  it("user B cannot SELECT user A's mesa", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");

    const created = await a.client.rpc("create_mesa", { name: "Mesa do A" });
    expect(created.error).toBeNull();
    const mesaId = created.data.id as string;

    const asB = await b.client.from("mesas").select("*").eq("id", mesaId);
    expect(asB.data ?? []).toHaveLength(0); // RLS hides it
  });

  it("non-member cannot read mesa_members of a mesa", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");

    const created = await a.client.rpc("create_mesa", { name: "Mesa do A" });
    const mesaId = created.data.id as string;

    const asB = await b.client.from("mesa_members").select("*").eq("mesa_id", mesaId);
    expect(asB.data ?? []).toHaveLength(0);
  });
});
```

- [ ] **Step 2: Run to verify it fails (if functions/policies are wrong)**

Run:
```bash
npm run test:int -- mesas.rls
```
Expected: PASS if Phase 1 is correct. If it FAILS, the RLS policies or `create_mesa` are wrong — fix the migration, re-run `npx supabase db reset && npx prisma db push --skip-generate`, then re-run.

- [ ] **Step 3: Commit**

```bash
git add tests/integration/mesas.rls.test.ts
git commit -m "test(int): mesa isolation RLS boundaries"
```

---

### Task 9: create_mesa / join_mesa behavior tests

**Files:**
- Test: `tests/integration/mesas.functions.test.ts`

- [ ] **Step 1: Write the tests**

Create `tests/integration/mesas.functions.test.ts`:
```ts
import { describe, it, expect, beforeEach } from "vitest";
import { userClient, seedCharacter, cleanMesas, admin } from "./helpers";

async function codeFor(mesaId: string): Promise<string> {
  const { data } = await admin.from("mesas").select("invite_code").eq("id", mesaId).single();
  return data!.invite_code as string;
}

describe("create_mesa / join_mesa", () => {
  beforeEach(async () => { await cleanMesas(); });

  it("create_mesa makes the caller a mestre member with a unique code", async () => {
    const a = await userClient("a@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    expect(created.error).toBeNull();
    expect((created.data.invite_code as string)).toHaveLength(6);

    const members = await a.client.from("mesa_members").select("*").eq("mesa_id", created.data.id);
    expect(members.data).toHaveLength(1);
    expect(members.data![0].role).toBe("mestre");
  });

  it("join_mesa with a valid code links the chosen character", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const code = await codeFor(created.data.id);
    const charB = await seedCharacter(b.userId);

    const joined = await b.client.rpc("join_mesa", { code, character_id: charB });
    expect(joined.error).toBeNull();
    expect(joined.data.role).toBe("jogador");
    expect(joined.data.character_id).toBe(charB);
  });

  it("join_mesa rejects a character that isn't mine", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const code = await codeFor(created.data.id);
    const charA = await seedCharacter(a.userId); // belongs to A, not B

    const joined = await b.client.rpc("join_mesa", { code, character_id: charA });
    expect(joined.error?.message).toContain("character_not_owned");
  });

  it("join_mesa rejects an invalid code", async () => {
    const b = await userClient("b@test.dev");
    const charB = await seedCharacter(b.userId);
    const joined = await b.client.rpc("join_mesa", { code: "ZZZZZZ", character_id: charB });
    expect(joined.error?.message).toContain("invalid_code");
  });

  it("join_mesa is idempotent (joining twice returns same membership)", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const code = await codeFor(created.data.id);
    const charB = await seedCharacter(b.userId);

    const first = await b.client.rpc("join_mesa", { code, character_id: charB });
    const second = await b.client.rpc("join_mesa", { code, character_id: charB });
    expect(first.data.id).toBe(second.data.id);
  });

  it("join_mesa refuses an archived mesa", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const code = await codeFor(created.data.id);
    await a.client.from("mesas").update({ status: "archived" }).eq("id", created.data.id);
    const charB = await seedCharacter(b.userId);

    const joined = await b.client.rpc("join_mesa", { code, character_id: charB });
    expect(joined.error?.message).toContain("mesa_archived");
  });
});
```

- [ ] **Step 2: Run the tests**

Run:
```bash
npm run test:int -- mesas.functions
```
Expected: all 6 tests PASS. Fix the `mesas_functions` migration and re-run `db reset` + `prisma db push` if any fail.

- [ ] **Step 3: Commit**

```bash
git add tests/integration/mesas.functions.test.ts
git commit -m "test(int): create_mesa/join_mesa behavior + security"
```

---

### Task 10: get_mesa_roster tests

**Files:**
- Test: `tests/integration/roster.test.ts`

- [ ] **Step 1: Write the tests**

Create `tests/integration/roster.test.ts`:
```ts
import { describe, it, expect, beforeEach } from "vitest";
import { userClient, seedCharacter, cleanMesas, admin } from "./helpers";

async function codeFor(mesaId: string): Promise<string> {
  const { data } = await admin.from("mesas").select("invite_code").eq("id", mesaId).single();
  return data!.invite_code as string;
}

describe("get_mesa_roster", () => {
  beforeEach(async () => { await cleanMesas(); });

  it("returns members with basic character info to a member", async () => {
    const a = await userClient("a@test.dev");
    const b = await userClient("b@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });
    const mesaId = created.data.id as string;
    const code = await codeFor(mesaId);
    const charB = await seedCharacter(b.userId);
    await b.client.rpc("join_mesa", { code, character_id: charB });

    const roster = await a.client.rpc("get_mesa_roster", { _mesa_id: mesaId });
    expect(roster.error).toBeNull();
    const rows = roster.data as Array<Record<string, unknown>>;
    expect(rows.length).toBe(2); // mestre + jogador

    const jogador = rows.find((r) => r.role === "jogador")!;
    expect(jogador.character_name).toBe("Hero");
    expect(jogador.level).toBe(1);
    // basic columns only — no sensitive sheet fields leak
    expect(Object.keys(jogador).sort()).toEqual(
      ["character_id", "character_name", "class_name", "display_name", "level", "role", "user_id"]
    );
  });

  it("denies the roster to a non-member", async () => {
    const a = await userClient("a@test.dev");
    const c = await userClient("c@test.dev");
    const created = await a.client.rpc("create_mesa", { name: "Aventura" });

    const roster = await c.client.rpc("get_mesa_roster", { _mesa_id: created.data.id });
    expect(roster.error?.message).toContain("not_a_member");
  });
});
```

- [ ] **Step 2: Run the tests**

Run:
```bash
npm run test:int -- roster
```
Expected: both tests PASS.

- [ ] **Step 3: Run the whole integration suite once**

Run:
```bash
npm run test:int
```
Expected: all integration tests PASS.

- [ ] **Step 4: Commit**

```bash
git add tests/integration/roster.test.ts
git commit -m "test(int): get_mesa_roster access + column scope"
```

---

## Phase 3 — Supabase client helpers + auth

### Task 11: Supabase client helpers + refactor characters route

**Files:**
- Create: `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/middleware.ts`
- Modify: `src/app/api/characters/route.ts`

- [ ] **Step 1: Browser client factory**

Create `src/lib/supabase/client.ts`:
```ts
import { createBrowserClient } from "@supabase/ssr";

export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

- [ ] **Step 2: Server client factory (async cookies — correct for Next 16)**

Create `src/lib/supabase/server.ts`:
```ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // called from a Server Component render — middleware refreshes instead
          }
        },
      },
    }
  );
}
```

- [ ] **Step 3: Middleware session helper**

Create `src/lib/supabase/middleware.ts`:
```ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = ["/mesas"];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  const isProtected = PROTECTED_PREFIXES.some((p) =>
    request.nextUrl.pathname.startsWith(p)
  );
  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  return response;
}
```

- [ ] **Step 4: Refactor the characters route to use the helper + fix the prisma import**

Replace the top of `src/app/api/characters/route.ts` and both client constructions. Change the imports:
```ts
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
```
Then in `GET`, replace lines 34–39 with:
```ts
  const supabase = await createSupabaseServerClient();
```
And in `POST`, replace lines 54–59 with:
```ts
  const supabase = await createSupabaseServerClient();
```
(Delete the now-unused `import { createServerClient } from "@supabase/ssr"` and `import { cookies } from "next/headers"` lines.)

- [ ] **Step 5: Type-check**

Run:
```bash
npx tsc --noEmit
```
Expected: no NEW errors versus the known baseline (the broken `../../lib/supabase/prisma` import is now fixed). Per project memory, the baseline is ~12 pre-existing errors; this task should not add any.

- [ ] **Step 6: Commit**

```bash
git add src/lib/supabase src/app/api/characters/route.ts
git commit -m "refactor(auth): shared supabase client helpers; fix characters route imports"
```

---

### Task 12: Root middleware (session refresh + route protection)

**Files:**
- Create: `middleware.ts` (repo root)

- [ ] **Step 1: Wire the helper**

Create `middleware.ts` at the repo root:
```ts
import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

- [ ] **Step 2: Type-check**

Run:
```bash
npx tsc --noEmit
```
Expected: no new errors.

- [ ] **Step 3: Manually verify redirect**

Run `npm run dev`, then in a private browser window open `http://localhost:3000/mesas`.
Expected: redirected to `http://localhost:3000/login?next=/mesas`.

- [ ] **Step 4: Commit**

```bash
git add middleware.ts
git commit -m "feat(auth): middleware session refresh + protect /mesas"
```

---

### Task 13: Login page + callback + logout

**Files:**
- Create: `src/app/login/page.tsx`, `src/app/auth/callback/route.ts`, `src/app/auth/signout/route.ts`

- [ ] **Step 1: Login page (magic link)**

Create `src/app/login/page.tsx`:
```tsx
"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setLoading(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  if (sent) {
    return (
      <main className="mx-auto max-w-sm p-8">
        <p className="text-surface">Confira seu email para o link de acesso.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="mb-4 text-xl font-bold">Entrar</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="seu@email.com"
          className="rounded border border-surface bg-canvas p-2"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded bg-brand p-2 font-medium disabled:opacity-50"
        >
          {loading ? "Enviando..." : "Enviar link mágico"}
        </button>
        {error && <p className="text-alert1">{error}</p>}
      </form>
    </main>
  );
}
```

- [ ] **Step 2: Auth callback route**

Create `src/app/auth/callback/route.ts`:
```ts
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/mesas";

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/login?error=auth`);
}
```

- [ ] **Step 3: Logout route**

Create `src/app/auth/signout/route.ts`:
```ts
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(`${new URL(request.url).origin}/login`, { status: 303 });
}
```

- [ ] **Step 4: Type-check**

Run:
```bash
npx tsc --noEmit
```
Expected: no new errors.

- [ ] **Step 5: Manually verify login**

With `npm run dev` running and the local Supabase stack up, open `http://localhost:3000/login`, submit your email. Inbucket (local mail) is at `http://127.0.0.1:54324` — open it, click the magic link.
Expected: redirected to `/mesas` (which will 404 until Phase 5 — that's fine; the URL confirms the session was set).

- [ ] **Step 6: Commit**

```bash
git add src/app/login src/app/auth
git commit -m "feat(auth): magic-link login, callback, signout"
```

---

## Phase 4 — Mesa TS lib + unit tests

### Task 14: Zod schemas (TDD) + RPC wrappers + types

**Files:**
- Create: `src/lib/mesa/schemas.ts`, `src/lib/mesa/schemas.test.ts`, `src/lib/mesa/api.ts`

- [ ] **Step 1: Write the failing unit test**

Create `src/lib/mesa/schemas.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { CreateMesaSchema, JoinMesaSchema } from "./schemas";

describe("mesa input schemas", () => {
  it("accepts a valid mesa name", () => {
    expect(CreateMesaSchema.safeParse({ name: "Aventura" }).success).toBe(true);
  });

  it("rejects an empty mesa name", () => {
    expect(CreateMesaSchema.safeParse({ name: "" }).success).toBe(false);
  });

  it("accepts a 6-char code + uuid character id", () => {
    const r = JoinMesaSchema.safeParse({
      code: "X7K2Q9",
      characterId: "11111111-1111-1111-1111-111111111111",
    });
    expect(r.success).toBe(true);
  });

  it("rejects a code of the wrong length", () => {
    expect(
      JoinMesaSchema.safeParse({ code: "ABC", characterId: "11111111-1111-1111-1111-111111111111" }).success
    ).toBe(false);
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run:
```bash
npm test -- src/lib/mesa/schemas
```
Expected: FAIL with "Cannot find module './schemas'".

- [ ] **Step 3: Implement the schemas**

Create `src/lib/mesa/schemas.ts`:
```ts
import { z } from "zod";

export const CreateMesaSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export const JoinMesaSchema = z.object({
  code: z.string().trim().length(6),
  characterId: z.string().uuid(),
});

export type CreateMesaInput = z.infer<typeof CreateMesaSchema>;
export type JoinMesaInput = z.infer<typeof JoinMesaSchema>;
```

- [ ] **Step 4: Run to verify it passes**

Run:
```bash
npm test -- src/lib/mesa/schemas
```
Expected: 4 tests PASS.

- [ ] **Step 5: Implement the RPC wrappers**

Create `src/lib/mesa/api.ts`:
```ts
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type RosterRow = {
  user_id: string;
  display_name: string;
  role: "mestre" | "jogador";
  character_id: string | null;
  character_name: string | null;
  class_name: string | null;
  level: number | null;
};

export async function createMesa(name: string) {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("create_mesa", { name });
  if (error) throw error;
  return data as { id: string; name: string; invite_code: string; status: string };
}

export async function joinMesa(code: string, characterId: string) {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("join_mesa", { code, character_id: characterId });
  if (error) throw error;
  return data as { id: string; mesa_id: string };
}

export async function getRoster(mesaId: string) {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("get_mesa_roster", { _mesa_id: mesaId });
  if (error) throw error;
  return (data ?? []) as RosterRow[];
}

export async function listMyMesas() {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("mesas")
    .select("id, name, invite_code, status")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
```

- [ ] **Step 6: Type-check + commit**

Run:
```bash
npx tsc --noEmit
git add src/lib/mesa
git commit -m "feat(mesa): zod input schemas (tested) + typed RPC wrappers"
```

---

## Phase 5 — Mesa UI

### Task 15: `/mesas` page — list + create + join

**Files:**
- Create: `src/components/mesa/CreateMesaForm.tsx`, `src/components/mesa/JoinMesaForm.tsx`, `src/app/mesas/page.tsx`

- [ ] **Step 1: Create-mesa form**

Create `src/components/mesa/CreateMesaForm.tsx`:
```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createMesa } from "@/lib/mesa/api";
import { CreateMesaSchema } from "@/lib/mesa/schemas";

export function CreateMesaForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = CreateMesaSchema.safeParse({ name });
    if (!parsed.success) return setError("Nome inválido (1–80 caracteres).");
    try {
      const mesa = await createMesa(parsed.data.name);
      router.push(`/mesas/${mesa.id}`);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <h2 className="font-semibold">Criar mesa</h2>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Nome da mesa"
        className="rounded border border-surface bg-canvas p-2"
      />
      <button type="submit" className="rounded bg-brand p-2">Criar</button>
      {error && <p className="text-alert1">{error}</p>}
    </form>
  );
}
```

- [ ] **Step 2: Join-mesa form (code + character picker)**

Create `src/components/mesa/JoinMesaForm.tsx`:
```tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { joinMesa } from "@/lib/mesa/api";
import { JoinMesaSchema } from "@/lib/mesa/schemas";

type Character = { id: string; name: string; level: number };

export function JoinMesaForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [characters, setCharacters] = useState<Character[]>([]);
  const [characterId, setCharacterId] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/characters")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: Character[]) => {
        setCharacters(data);
        if (data[0]) setCharacterId(data[0].id);
      })
      .catch(() => setCharacters([]));
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = JoinMesaSchema.safeParse({ code: code.toUpperCase(), characterId });
    if (!parsed.success) return setError("Código (6 caracteres) e personagem são obrigatórios.");
    try {
      const m = await joinMesa(parsed.data.code, parsed.data.characterId);
      router.push(`/mesas/${m.mesa_id}`);
    } catch (err) {
      const msg = (err as Error).message;
      setError(
        msg.includes("invalid_code") ? "Código inválido." :
        msg.includes("mesa_archived") ? "Esta mesa está arquivada." :
        msg.includes("character_not_owned") ? "Esse personagem não é seu." :
        msg
      );
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <h2 className="font-semibold">Entrar em uma mesa</h2>
      <input
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Código de convite"
        maxLength={6}
        className="rounded border border-surface bg-canvas p-2 uppercase"
      />
      <select
        value={characterId}
        onChange={(e) => setCharacterId(e.target.value)}
        className="rounded border border-surface bg-canvas p-2"
      >
        {characters.length === 0 && <option value="">Sem personagens</option>}
        {characters.map((c) => (
          <option key={c.id} value={c.id}>{c.name} (nv {c.level})</option>
        ))}
      </select>
      <button type="submit" disabled={!characterId} className="rounded bg-brand p-2 disabled:opacity-50">
        Entrar
      </button>
      {error && <p className="text-alert1">{error}</p>}
    </form>
  );
}
```

- [ ] **Step 3: The `/mesas` page**

Create `src/app/mesas/page.tsx`:
```tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { listMyMesas } from "@/lib/mesa/api";
import { CreateMesaForm } from "@/components/mesa/CreateMesaForm";
import { JoinMesaForm } from "@/components/mesa/JoinMesaForm";

type Mesa = { id: string; name: string; invite_code: string; status: string };

export default function MesasPage() {
  const [mesas, setMesas] = useState<Mesa[]>([]);

  useEffect(() => {
    listMyMesas().then((d) => setMesas(d as Mesa[])).catch(() => setMesas([]));
  }, []);

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="mb-6 text-2xl font-bold">Minhas mesas</h1>

      <ul className="mb-8 flex flex-col gap-2">
        {mesas.map((m) => (
          <li key={m.id}>
            <Link href={`/mesas/${m.id}`} className="text-brand underline">
              {m.name}{m.status === "archived" ? " (arquivada)" : ""}
            </Link>
          </li>
        ))}
        {mesas.length === 0 && <li className="text-surface">Você ainda não está em nenhuma mesa.</li>}
      </ul>

      <div className="grid gap-8 sm:grid-cols-2">
        <CreateMesaForm />
        <JoinMesaForm />
      </div>
    </main>
  );
}
```

- [ ] **Step 4: Type-check + manual verify**

Run:
```bash
npx tsc --noEmit
```
Then with `npm run dev` + logged in, open `/mesas`, create a mesa.
Expected: redirected to `/mesas/<id>` (404 until Task 16 — confirms create works).

- [ ] **Step 5: Commit**

```bash
git add src/app/mesas/page.tsx src/components/mesa/CreateMesaForm.tsx src/components/mesa/JoinMesaForm.tsx
git commit -m "feat(mesa): /mesas page with create + join flows"
```

---

### Task 16: Room components + `/mesas/[id]` page (roster)

**Files:**
- Create: `src/components/mesa/RosterList.tsx`, `src/components/mesa/InviteCode.tsx`, `src/app/mesas/[id]/page.tsx`

- [ ] **Step 1: Invite-code display**

Create `src/components/mesa/InviteCode.tsx`:
```tsx
"use client";

export function InviteCode({ code }: { code: string }) {
  return (
    <div className="rounded border border-surface p-3">
      <span className="text-sm text-surface">Código de convite</span>
      <p className="font-mono text-lg tracking-widest">{code}</p>
    </div>
  );
}
```

- [ ] **Step 2: Roster list (merges persistent roster + online set)**

Create `src/components/mesa/RosterList.tsx`:
```tsx
"use client";

import type { RosterRow } from "@/lib/mesa/api";

export function RosterList({
  roster,
  onlineUserIds,
}: {
  roster: RosterRow[];
  onlineUserIds: Set<string>;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {roster.map((r) => (
        <li key={r.user_id} className="flex items-center gap-2">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              onlineUserIds.has(r.user_id) ? "bg-ok" : "bg-surface"
            }`}
            aria-label={onlineUserIds.has(r.user_id) ? "online" : "offline"}
          />
          <span className="font-medium">{r.display_name}</span>
          <span className="text-sm text-surface">
            {r.role === "mestre"
              ? "— Mestre"
              : r.character_name
              ? `— ${r.character_name}${r.class_name ? `, ${r.class_name}` : ""} nv ${r.level ?? "?"}`
              : "— (sem personagem)"}
          </span>
        </li>
      ))}
    </ul>
  );
}
```

- [ ] **Step 3: The room page (roster only; presence added in Task 17)**

Create `src/app/mesas/[id]/page.tsx`:
```tsx
"use client";

import { use, useEffect, useState } from "react";
import { getRoster, listMyMesas, type RosterRow } from "@/lib/mesa/api";
import { RosterList } from "@/components/mesa/RosterList";
import { InviteCode } from "@/components/mesa/InviteCode";

export default function MesaRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [inviteCode, setInviteCode] = useState<string | null>(null);

  useEffect(() => {
    getRoster(id).then(setRoster).catch(() => setRoster([]));
    listMyMesas()
      .then((ms) => {
        const mine = (ms as Array<{ id: string; invite_code: string }>).find((m) => m.id === id);
        setInviteCode(mine?.invite_code ?? null);
      })
      .catch(() => setInviteCode(null));
  }, [id]);

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="mb-4 text-2xl font-bold">Sala</h1>
      {inviteCode && <div className="mb-6"><InviteCode code={inviteCode} /></div>}
      <h2 className="mb-2 font-semibold">Participantes</h2>
      <RosterList roster={roster} onlineUserIds={new Set()} />
    </main>
  );
}
```

- [ ] **Step 4: Type-check + manual verify**

Run:
```bash
npx tsc --noEmit
```
With two browser profiles (mestre + jogador), create a mesa as the mestre, copy the invite code, join as the jogador (selecting a character), and open the room.
Expected: both see the roster with mestre + jogador and the jogador's character name/level. (Presence dots are all grey until Task 17.)

- [ ] **Step 5: Commit**

```bash
git add src/app/mesas/[id]/page.tsx src/components/mesa/RosterList.tsx src/components/mesa/InviteCode.tsx
git commit -m "feat(mesa): room page with persistent roster + invite code"
```

---

### Task 17: Realtime presence

**Files:**
- Create: `src/hooks/useMesaPresence.ts`
- Modify: `src/app/mesas/[id]/page.tsx`

- [ ] **Step 1: Presence hook**

Create `src/hooks/useMesaPresence.ts`:
```ts
"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type PresentUser = { user_id: string; display_name: string };

export function useMesaPresence(mesaId: string, me: PresentUser | null) {
  const [online, setOnline] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!me) return;
    const supabase = createSupabaseBrowserClient();
    const channel = supabase.channel(`mesa:${mesaId}`, {
      config: { presence: { key: me.user_id } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<PresentUser>();
        const ids = new Set<string>();
        for (const key of Object.keys(state)) {
          const meta = state[key][0];
          if (meta) ids.add(meta.user_id);
        }
        setOnline(ids);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") await channel.track(me);
      });

    return () => {
      supabase.removeChannel(channel);
    };
    // re-subscribe only when the mesa or the user identity changes
  }, [mesaId, me?.user_id, me?.display_name]);

  return online;
}
```

- [ ] **Step 2: Resolve the current user and wire presence into the room**

Edit `src/app/mesas/[id]/page.tsx`. Add imports at the top:
```tsx
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useMesaPresence, type PresentUser } from "@/hooks/useMesaPresence";
```
Inside the component, add a `me` state and resolve it from the session + roster, then call the hook. Replace the component body's state/effects/return with:
```tsx
  const { id } = use(params);
  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [me, setMe] = useState<PresentUser | null>(null);

  useEffect(() => {
    getRoster(id).then(setRoster).catch(() => setRoster([]));
    listMyMesas()
      .then((ms) => {
        const mine = (ms as Array<{ id: string; invite_code: string }>).find((m) => m.id === id);
        setInviteCode(mine?.invite_code ?? null);
      })
      .catch(() => setInviteCode(null));
  }, [id]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      const fromRoster = roster.find((r) => r.user_id === data.user!.id);
      setMe({
        user_id: data.user.id,
        display_name: fromRoster?.display_name ?? (data.user.email ?? "Jogador").split("@")[0],
      });
    });
  }, [roster]);

  const onlineUserIds = useMesaPresence(id, me);

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="mb-4 text-2xl font-bold">Sala</h1>
      {inviteCode && <div className="mb-6"><InviteCode code={inviteCode} /></div>}
      <h2 className="mb-2 font-semibold">Participantes</h2>
      <RosterList roster={roster} onlineUserIds={onlineUserIds} />
    </main>
  );
```

- [ ] **Step 3: Type-check**

Run:
```bash
npx tsc --noEmit
```
Expected: no new errors.

- [ ] **Step 4: Manual verify presence**

With two browser profiles in the same room: both rows should show a green dot. Close one tab.
Expected: within a moment, the closed user's dot turns grey in the other window; the roster itself is unchanged.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useMesaPresence.ts src/app/mesas/[id]/page.tsx
git commit -m "feat(mesa): realtime presence overlay on the roster"
```

---

## Phase 6 — Verification & handoff

### Task 18: Full walkthrough + final checks

- [ ] **Step 1: Run all automated tests**

Run:
```bash
npx supabase db reset && npx prisma db push --skip-generate
npm test            # unit
npm run test:int    # db integration
```
Expected: all unit and integration tests PASS.

- [ ] **Step 2: Type-check the whole project**

Run:
```bash
npx tsc --noEmit
```
Expected: no errors beyond the documented baseline.

- [ ] **Step 3: End-to-end manual walkthrough against acceptance criteria**

With the local stack + `npm run dev`, verify each spec acceptance criterion:
- Log in via magic link (login → Inbucket link → `/mesas`).
- `/mesas` and `/mesas/[id]` redirect to `/login` when logged out.
- A profile row exists after first login (`select * from profiles` via `npx supabase db ...` or Studio at `http://127.0.0.1:54323`).
- Create a mesa → invite code shown.
- Join with the code + character selection; membership persists.
- Reopen the room (no code, no re-pick).
- Roster shows roles + character name/class/level (no full sheet).
- Presence dots go green/grey on connect/disconnect.
- Archive the mesa (`update mesas set status='archived'`), confirm `join_mesa` refuses a new joiner.

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "chore: auth + multiplayer foundation (Fatia 1) complete"
```

---

## Self-review (completed by plan author)

**Spec coverage:** Every spec section maps to tasks — A (Task 3) · B RLS+functions (Tasks 4, 6) · profiles trigger (Task 5) · C auth helpers/flow (Tasks 11–13) · D mesa flows + presence (Tasks 15–17) · E structure/errors/tests (file map + Tasks 7–10, 14). All 11 acceptance criteria are exercised in Task 18 Step 3 and the integration suite.

**Placeholder scan:** No TBD/TODO; every code step contains complete code; error handling is concrete (specific `raise exception` codes mapped to UI messages in Task 15).

**Type consistency:** `RosterRow` (Task 14) matches `get_mesa_roster` columns (Task 6) and `RosterList` props (Task 16). RPC names (`create_mesa`, `join_mesa`, `get_mesa_roster`) and params (`code`, `character_id`, `_mesa_id`) are identical across SQL (Task 6), wrappers (Task 14), and tests (Tasks 8–10). `createSupabaseServerClient`/`createSupabaseBrowserClient` names are consistent across helpers and all consumers.
</content>
