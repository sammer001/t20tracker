# External Integrations

**Analysis Date:** 2026-06-08

## APIs & External Services

**Supabase Authentication:**
- Service: Supabase Auth (PostgreSQL-backed)
  - What it's used for: User authentication and authorization
  - SDK/Client: `@supabase/ssr` (server-side) and `@supabase/supabase-js` (browser)
  - Auth: Configured via `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - Implementation: Session-based auth via HTTP cookies
  - Usage in code:
    - Server: `createServerClient()` from `@supabase/ssr` in `src/app/api/characters/route.ts`
    - Auth check: `supabase.auth.getUser()` returns authenticated user object
    - Protected endpoints: GET/POST `/api/characters` verify `user.id` before DB operations

**No Third-Party APIs Detected:**
- Application is self-contained except for Supabase
- No external payment processing (Stripe, etc.)
- No external image hosting (Cloudinary, etc.)
- No external logging/monitoring services
- No external map, weather, or content APIs

## Data Storage

**Databases:**
- PostgreSQL (via Supabase managed hosting)
  - Provider: Supabase (cloud PostgreSQL)
  - Connection: `DATABASE_URL` environment variable (pooled via pgbouncer on port 5432)
  - Direct connection: `DIRECT_URL` for migrations (bypass pooler, required by Prisma migrate)
  - Tables: 7 models managed by Prisma
    - `races` - T20 races with attribute bonuses, special abilities
    - `classes` - T20 classes with hit die, proficiencies, level features
    - `items` - Equipment/consumables with attribute bonuses and properties
    - `gods` - Pantheon deities with domains and divine powers
    - `characters` - Player character sheets (owned by user)
    - `character_classes` - Multiclass many-to-many join table
    - `character_inventory` - Character item slots and equipment tracking

**ORM/Client:**
- Prisma Client 5.22.0
  - Generated from `prisma/schema.prisma`
  - Singleton instance: `src/lib/prisma.ts` (safe for Next.js with development-mode caching)
  - Type-safe queries with full TypeScript IntelliSense

**File Storage:**
- Local filesystem only (no cloud storage integration)
- Avatar URLs supported in `Character.avatarUrl` field but not generated/hosted by app
- Character notes stored as JSON in `Character.notes` field (in-database)

**Caching:**
- LRU Cache 11.5.0 - In-memory client-side lookup caching (used for game constants)
- Zustand with Immer - In-memory React state store for character creation wizard (not persisted to DB until final submission)
- No Redis or distributed caching configured

## Authentication & Identity

**Auth Provider:**
- Supabase Auth (JWT-based session via HTTP cookies)
  - Implementation: Next.js middleware integration via `@supabase/ssr`
  - Session location: HTTP `Set-Cookie` headers (domain-scoped, secure in production)
  - User identification: `auth.uid()` in Supabase RLS policies, `user.id` in app queries
  - Auth flow:
    1. User logs in via Supabase Auth UI (not shown in current codebase — assumed external/separate)
    2. Supabase returns session cookie
    3. Server client reads cookie from request headers
    4. User ID from session used to filter characters and protect endpoints

**Row Level Security (RLS):**
- Recommended policies in `README.md`:
  ```sql
  -- Characters: only owner can view/edit (user_id matches auth.uid())
  -- Races/Classes/Items: Admin-only writes (checked via raw_user_meta_data->>'role')
  ```
- Implementation status: Recommended but not confirmed as applied in Supabase

**Session Management:**
- Cookie-based (set by Supabase Auth service)
- Server-side validation: `supabase.auth.getUser()` in API routes

## Monitoring & Observability

**Error Tracking:**
- Not detected — no Sentry, Datadog, or similar integration

**Logs:**
- Console logging only (no external log aggregation)
- Next.js built-in logging to stdout

**Performance Monitoring:**
- Not detected — no Web Vitals or analytics integration
- Framer Motion used but no performance tracking wired

## CI/CD & Deployment

**Hosting:**
- Target: Vercel (implied by Next.js 16.2.6 and no custom server config)
- Alternative: Any Node.js 18+ compatible host with PostgreSQL access
- Database: Supabase Cloud PostgreSQL

**CI Pipeline:**
- Not detected — no GitHub Actions, GitLab CI, or similar configuration files found
- Manual or assumed platform-default CI (Vercel auto-deploys from git)

## Webhooks & Callbacks

**Incoming:**
- None detected

**Outgoing:**
- None detected

## External Data Sources

**Game Data:**
- Tormenta20 (T20) game system data sourced from published rules (Livro Básico, supplements)
- Data stored in PostgreSQL and versioned in codebase constants:
  - `src/lib/data/races/` - T20 race definitions (Humano, Anão, Elfo, Goblin, Lefou, etc.)
  - `src/lib/data/classes/` - T20 class definitions (Guerreiro, Clérigo, Arcanista, etc.)
  - `src/lib/data/divindades/` - T20 pantheon (Khalmyr, Tenebra, Wynna, etc.)
  - `src/lib/constants/skills.ts` - T20 skill list
  - `src/lib/constants/spells.ts` - T20 spell definitions
  - `src/lib/constants/items.ts` - T20 starting equipment
  - Fallback catalog in `src/lib/data/fallbackCatalog.ts` for graceful degradation when Supabase unavailable

## Communication & Message Delivery

**Real-time Communication:**
- Not detected — no WebSockets or Supabase Realtime integration

**Email:**
- Not detected — no SendGrid, Mailgun, or email service integration

## Environment Configuration

**Required Environment Variables:**

| Variable | Purpose | Example |
|----------|---------|---------|
| `DATABASE_URL` | PostgreSQL pooled connection | `postgresql://user:pwd@db.supabase.co:5432/postgres?pgbouncer=true` |
| `DIRECT_URL` | PostgreSQL direct connection (migrations) | `postgresql://user:pwd@db.supabase.co:5432/postgres` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | `https://[project-id].supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public key | `eyJhbGc...` (long JWT) |

**Secrets Storage:**
- `.env` file (development)
- Environment variables set in host platform (production):
  - Vercel: Project Settings → Environment Variables
  - Other platforms: `.env` file or container secrets manager

**Public vs. Private:**
- `NEXT_PUBLIC_*` variables are exposed to browser (safe: no secrets)
- Other variables are server-only (safe: database credentials, if non-pooled URL used)

## Integration Patterns

**Server-Side Integration:**
```typescript
// src/app/api/characters/route.ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { prisma } from "../../lib/prisma";

export async function GET(request: NextRequest) {
  const cookieStore = cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { get: (name) => cookieStore.get(name)?.value } }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const characters = await prisma.character.findMany({
    where: { userId: user.id },
    // ... rest of query
  });
}
```

**Key Integration Points:**
1. Cookie extraction from Next.js request context
2. User authentication via Supabase session
3. User ID passed to Prisma queries for data isolation
4. API response with typed Prisma data

**Graceful Degradation:**
- If Supabase/database unavailable during character creation, app falls back to local `FALLBACK_RACES` and `FALLBACK_CLASSES` constants in `src/lib/data/fallbackCatalog.ts`
- Prevents 500 errors; user can still interact with UI using in-memory defaults

---

*Integration audit: 2026-06-08*
