# Technology Stack

**Analysis Date:** 2026-06-08

## Languages

**Primary:**
- TypeScript 5.4.0 - Full codebase (server & client)
- JavaScript/JSX - Configuration files and build tools

## Runtime

**Environment:**
- Node.js v24.11.1 (development verified)
- Next.js 16.2.6 - Full-stack framework (React 18.3.0)

**Package Manager:**
- npm 11.6.2
- Lockfile: `package-lock.json` (present)

## Frameworks

**Core:**
- Next.js 16.2.6 - React framework with App Router, server components, API routes
- React 18.3.0 - UI component library
- React DOM 18.3.0 - DOM rendering

**State Management:**
- Zustand 4.5.2 - Lightweight client-side state with Immer middleware for immutable updates
  - Used in `src/store/character-store.ts` for character creation wizard state
  - Handles flexibleRacialBonuses, classTrainedSkills, equippedItems, knownSpells

**Form & Validation:**
- Zod 3.23.0 - TypeScript-first schema validation
  - Schema definitions in API routes (`src/app/api/characters/route.ts`)
  - Used for character creation, race/class/item CRUD operations

**UI & Animation:**
- Tailwind CSS 3.4.x - Utility-first CSS framework (devDependency `tailwindcss`; v3-style config + PostCSS plugin)
  - Config: `tailwind.config.js` with custom T20-themed color palette
  - Colors: `canvas`, `surface`, `brand`, `pv`, `pm`, `alert1`, `alert2`, `ok`
  - Custom keyframes: `mana-pulse` animation
- Tailwind Merge 2.3.0 - Utility for merging Tailwind classes without conflicts
- Framer Motion 12.40.0 - React animation library
  - Used in CharacterSheet (`src/components/character-sheet/CharacterSheet.tsx`) with `AnimatePresence` and `motion` components
  - Motion detection: `useReducedMotion()` hook for accessibility

**UI Components:**
- Lucide React 0.383.0 - SVG icon library

**Drag & Drop:**
- @dnd-kit/core 6.1.0 - Modern drag-and-drop library (headless)
- @dnd-kit/sortable 8.0.0 - Sortable addon for dnd-kit
- @dnd-kit/utilities 3.2.2 - Utilities for dnd-kit
- React DnD 16.0.1 - Alternative drag-and-drop library
- React DnD HTML5 Backend 16.0.1 - HTML5 backend for React DnD

**Data Management:**
- Immer 10.1.1 - Immutable state updates (via Zustand middleware)
- LRU Cache 11.5.0 - Client-side caching for in-memory lookups

**Utilities:**
- clsx 2.1.1 - Conditional CSS class merging

## Database & ORM

**Database:**
- PostgreSQL (via Supabase)
  - Connection: `DATABASE_URL` (connection pooled via pgbouncer)
  - Direct: `DIRECT_URL` (for migrations)

**ORM:**
- Prisma 5.22.0 - Database abstraction and query builder
  - Schema: `prisma/schema.prisma`
  - Models: Race, Class, Item, God, Character, CharacterClass, CharacterInventory
  - Singleton client: `src/lib/prisma.ts` (development-safe with global caching)
  - Seeding: `prisma/seed.ts` with T20 game data

## Authentication & Backend-as-a-Service

**Auth Provider:**
- Supabase (PostgreSQL + Auth)
  - Server client: `@supabase/ssr` 0.10.3
    - Used in API routes for user authentication via cookies
    - `createServerClient` in `src/app/api/characters/route.ts`
  - Browser client: `@supabase/supabase-js` 2.43.0
    - Configuration requires `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - Authentication: Session-based via Auth cookies
  - Auth method: `supabase.auth.getUser()` for protected endpoints

## Build & Development Tools

**Build:**
- TypeScript 5.4.0 - Type checking via `tsc --noEmit`
  - Config: `tsconfig.json` with `"strict": false` (relaxed), path alias `@/*` → `src/*`
  - Module resolution: `bundler` with ESNext target ES2017

**CSS Processing:**
- PostCSS 8.4.0 - CSS transformations
  - Config: `postcss.config.js` with Tailwind and Autoprefixer
- Autoprefixer 10.4.0 - Vendor prefix injection

**Code Generation:**
- Prisma Client Generator - Auto-generates typed DB client from schema

**Testing:**
- Vitest 4.1.8 - Unit and integration test runner (uses Vite-compatible config)
  - No vitest.config file present (uses Vitest defaults)
  - Test files: Located alongside source in `src/` (e.g., `src/lib/engine/grants.test.ts`)
  - Run: `npm run test` (single run), `npm run test:watch` (watch mode), `npm run test:coverage` (with coverage report)

**Linting & Formatting:**
- ESLint 8.0.0 - JavaScript/TypeScript linting
- eslint-config-next 16.2.6 - Next.js ESLint rules (extends recommended config)
- No explicit Prettier or Biome configuration found (relies on Next.js defaults)

**Development Server:**
- Next.js Dev Server - `npm run dev` starts at http://localhost:3000
- Fast Refresh enabled for React components
- API route hot-reload

**CLI Tools:**
- tsx 4.10.0 - TypeScript executor for Node.js scripts
  - Used for Prisma seeding: `npm run db:seed`

## Configuration Files

**TypeScript:**
- `tsconfig.json` - Compiler options, path aliases, plugin registration
- Type definitions: `next-env.d.ts` (auto-generated)

**Styling:**
- `tailwind.config.js` - Tailwind theme extension with T20-specific colors and animations
- `postcss.config.js` - PostCSS plugin chain

**Build:**
- `next.config.js` - Not found (uses Next.js defaults)

**Database:**
- `prisma/schema.prisma` - Full schema definition (provider: postgresql, generator: prisma-client-js)

## Environment Variables

**Required for Development:**
- `DATABASE_URL` - PostgreSQL connection string (pgbouncer pooling)
- `DIRECT_URL` - PostgreSQL direct connection (for migrations only)
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase public anonymous key

**Secrets Location:**
- `.env` file (exists, not committed to git per .gitignore)
- Environment variables prefixed `NEXT_PUBLIC_` are exposed to browser; others are server-only

**Development:**
- `NODE_ENV` - Checked in Prisma client for caching behavior

## Platform Requirements

**Development:**
- Node.js ≥ v18 (tested with v24.11.1)
- npm ≥ 7
- Supabase project (free tier compatible)
- PostgreSQL client/tools optional but helpful (CLI: `supabase` for local dev)

**Production:**
- Deployment target: Vercel (Next.js native), or Node.js 18+ compatible hosting
- PostgreSQL database (Supabase cloud or self-hosted)
- Environment variables must be set in host platform

## Installation & Running

**Dependencies Installation:**
```bash
npm install
```

**Database Setup:**
```bash
npm run db:generate   # Generate Prisma Client
npm run db:push       # Apply schema to database
npm run db:seed       # Populate with T20 game data
```

**Development:**
```bash
npm run dev           # Start dev server (http://localhost:3000)
npm run lint          # Run ESLint
npm run test          # Run all tests (single run)
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Run tests with coverage report
```

**Production Build:**
```bash
npm run build         # Compile to .next/
npm run start         # Start production server
```

**Database Management:**
```bash
npm run db:migrate    # Create and apply migration
npm run db:studio     # Open Prisma Studio (GUI)
```

---

*Stack analysis: 2026-06-08*
