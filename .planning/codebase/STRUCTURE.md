# Codebase Structure

**Analysis Date:** 2026-06-08

## Directory Layout

```
tormenta20-app/
├── .planning/                  # GSD planning artifacts
│   └── codebase/              # Architecture maps
├── node_modules/              # Dependencies (npm)
├── prisma/                    # Database schema & migrations
│   ├── schema.prisma          # Supabase PostgreSQL models
│   └── seed.ts                # Database initialization
├── public/                    # Static assets (not present)
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── layout.tsx         # Root HTML + metadata
│   │   ├── page.tsx           # GET / → character creation start (SSR)
│   │   ├── globals.css        # Tailwind + design token CSS vars
│   │   ├── admin/
│   │   │   └── page.tsx       # Admin panel (seed/manage data)
│   │   ├── api/
│   │   │   └── characters/
│   │   │       └── route.ts   # POST/GET character CRUD endpoints
│   │   └── characters/
│   │       ├── page.tsx       # Character list view
│   │       └── new/
│   │           └── page.tsx   # Character creation (redirects to /)
│   │
│   ├── components/
│   │   ├── character-sheet/   # Multi-step wizard components
│   │   │   ├── CharacterSheetLoader.tsx      # SSR boundary + dynamic import
│   │   │   ├── CharacterSheet.tsx            # Wizard orchestration + final tabs
│   │   │   ├── AttributeGenerator.tsx        # 4d6/point-buy step
│   │   │   ├── ClassAbilitiesManager.tsx     # Sub-choice step (Arcane Path)
│   │   │   ├── SkillSelection.tsx            # Skill training step
│   │   │   ├── OriginSelection.tsx           # Origin + 2 benefits step
│   │   │   ├── StartingEquipment.tsx         # Kit selection step
│   │   │   ├── EquipmentSheet.tsx            # Paper-doll equipping
│   │   │   ├── DevotionSelection.tsx         # Divinity + granted powers step
│   │   │   ├── SpellbookSelection.tsx        # Spell circle + known spells step
│   │   │   ├── ProficiencyList.tsx           # Display proficiencies
│   │   │   ├── CharacterStatsDisplay.tsx     # Show final stats (tabs)
│   │   │   ├── InventoryManager.tsx          # Inventory UI
│   │   │   ├── SkillsRollPanel.tsx           # Live skill roll simulator
│   │   │   └── SpellDetailPopover.tsx        # Spell details on hover
│   │   │
│   │   ├── admin/
│   │   │   └── AdminPanel.tsx   # Seed/manage database UI
│   │   │
│   │   └── ui/                 # Custom UI components (empty; add here)
│   │
│   ├── hooks/
│   │   └── useCharacterStats.ts    # Deprecated; use useDerivedCharacter instead
│   │
│   ├── lib/
│   │   ├── prisma.ts           # Singleton Prisma client
│   │   │
│   │   ├── supabase/           # Auth & DB helpers
│   │   │   └── (Supabase client imports)
│   │   │
│   │   ├── engine/             # Derivation & calculation core
│   │   │   ├── character.ts    # Pipeline: deriveCharacter(), useDerivedCharacter hook
│   │   │   ├── grants.ts       # Motor de Grants: resolveGrants() + scaling functions
│   │   │   ├── sources.ts      # Adapters: raceGrants(), classGrants(), etc.
│   │   │   ├── devotion.ts     # Divinity system + granted spells/powers
│   │   │   ├── conditions.ts   # Conditional grant evaluation (load, senses)
│   │   │   └── inventory.ts    # Load capacity & space calculations (T20)
│   │   │
│   │   ├── data/               # Domain data catalogs (Homebrew-friendly)
│   │   │   ├── classes/
│   │   │   │   ├── types.ts        # ClassDef interface
│   │   │   │   ├── index.ts        # Registry: getClassDef(name)
│   │   │   │   ├── guerreiro.ts    # Warrior class definition
│   │   │   │   ├── arcanista.ts    # Arcanista class (has Arcane Path choice)
│   │   │   │   └── clerigo.ts      # Cleric class
│   │   │   │
│   │   │   ├── races/
│   │   │   │   ├── types.ts        # RaceDef interface
│   │   │   │   ├── index.ts        # Registry + grants by level
│   │   │   │   ├── humano.ts       # Human (flexible attributes)
│   │   │   │   ├── anao.ts         # Dwarf
│   │   │   │   └── osteon.ts       # Osteon race
│   │   │   │
│   │   │   ├── divindades/     # Pantheon: Khalmyr, Tenebra, Wynna
│   │   │   │   ├── index.ts        # Registry: getDivindade(id)
│   │   │   │   ├── khalmyr.ts
│   │   │   │   ├── tenebra.ts
│   │   │   │   └── wynna.ts
│   │   │   │
│   │   │   ├── abilities.ts    # ABILITY_DEFS: all class abilities + grant expansions
│   │   │   ├── grantedPowers.ts    # GRANTED_POWERS: divinity-granted abilities
│   │   │   ├── fallbackCatalog.ts  # Hardcoded races/classes (DB fallback)
│   │   │   ├── startingKit.ts  # Starting equipment kits per class
│   │   │   ├── ruleset.ts      # T20 rule constants
│   │   │   └── (others: creatures, monsters if added)
│   │   │
│   │   ├── constants/          # Lookup tables & rules (not Homebrew-central)
│   │   │   ├── skills.ts       # SKILLS registry + SKILL_USES
│   │   │   ├── spells.ts       # SPELLS: all spells + progression
│   │   │   ├── items.ts        # CREATION_ITEMS: pool for character creation
│   │   │   ├── itemTraits.ts   # Item trait definitions (light, versatile, etc.)
│   │   │   ├── classAbilities.ts  # Class ability choices (Arcane Path options)
│   │   │   ├── origins.ts      # ORIGIN_BY_ID: character origins + benefits
│   │   │   ├── proficiencies.ts    # Proficiency registry
│   │   │   ├── raceGrants.ts   # Legacy race grants (migrate to RaceDef)
│   │   │   └── sizes.ts        # Size modifiers (Small, Medium, Large)
│   │   │
│   │   ├── utils/
│   │   │   └── character-calculator.ts  # getModifier(), computeCharacterStats()
│   │   │
│   │   └── (types imported from src/types/)
│   │
│   ├── store/
│   │   └── character-store.ts  # Zustand + Immer: creation-phase state
│   │
│   └── types/
│       ├── index.ts            # Core types: Character, Race, Class, Item, Attributes
│       ├── grants.ts           # Grant union + ResolvedChoices
│       └── devotion.ts         # DevotionState + ChosenEnergy
│
├── prisma/
│   └── schema.prisma       # Database schema (Races, Classes, Items, Gods, Characters)
│
├── .eslintrc.json          # ESLint config (Next.js preset)
├── .prettierrc             # Prettier config (if present)
├── tailwind.config.js      # Tailwind color tokens + animations
├── postcss.config.js       # PostCSS for Tailwind
├── tsconfig.json           # TypeScript compiler options
├── next.config.js          # Next.js configuration
├── package.json            # Dependencies + scripts
├── package-lock.json       # Lock file
├── README.md               # Project overview
└── .env                    # Environment variables (NEVER commit secrets)
```

## Directory Purposes

**`src/app/`:**
- Purpose: Next.js App Router pages and API routes
- Contains: Page components (Server + Client), Route Handlers (POST/GET)
- Key files: `page.tsx` (entry), `layout.tsx` (HTML root), `api/characters/route.ts` (CRUD)
- When to modify: Add new pages, API endpoints, or layout changes

**`src/components/character-sheet/`:**
- Purpose: Multi-step wizard steps + final character sheet display
- Contains: React functional components for each creation step
- Key files: `CharacterSheet.tsx` (orchestrator), `AttributeGenerator.tsx`, `SkillSelection.tsx`, `EquipmentSheet.tsx`
- When to modify: Add/edit wizard steps or final sheet tabs

**`src/lib/engine/`:**
- Purpose: Core calculation logic (pure functions, no side effects)
- Contains: Grant resolution, stat derivation, devotion evaluation, load capacity
- Key files: `character.ts` (main pipeline), `grants.ts` (resolver), `devotion.ts` (divinity)
- When to modify: Change how stats are calculated; add new grant types; evaluate new conditions
- Important: Changes here affect the entire character derivation; test thoroughly

**`src/lib/data/`:**
- Purpose: Domain data catalogs (classes, races, divinity, abilities)
- Contains: TypeScript object definitions for game mechanics
- Key files: `classes/index.ts`, `races/index.ts`, `divindades/index.ts`, `abilities.ts`
- When to modify: Add new classes, races, deities, or abilities; define spell progressions; add homebrew
- Pattern: All mechanics are Grant[], not hardcoded conditionals

**`src/lib/constants/`:**
- Purpose: Lookup tables and rule constants (skills, spells, items, origins, proficiencies)
- Contains: Array/object literals for dropdowns, validation, progression tables
- Key files: `skills.ts`, `spells.ts`, `items.ts`, `origins.ts`
- When to modify: Extend skill lists, add new spells, expand origins, change item pool
- Note: Overlaps with `data/`; consolidation planned (move homebrew-critical items to `data/`)

**`src/store/`:**
- Purpose: State management (Zustand + Immer)
- Contains: Single store definition with all creation-phase state
- Key file: `character-store.ts` (only file)
- When to modify: Add new state field (e.g., new choice type), add action, or change state shape
- Important: Use Immer to mutate; never mutate directly

**`src/types/`:**
- Purpose: TypeScript type definitions for domain model
- Contains: Interfaces for Character, Race, Class, Item, Grant, Devotion
- Key files: `index.ts` (core types), `grants.ts` (grant system), `devotion.ts` (divinity)
- When to modify: Add new domain types; extend interfaces (e.g., add field to Item)

**`prisma/`:**
- Purpose: Database schema and migrations
- Contains: `schema.prisma` (Prisma schema for Supabase PostgreSQL)
- Key file: `schema.prisma` (defines Race, Class, Item, God, Character models)
- When to modify: Change database structure; add new tables; run migrations
- Important: Run `npm run db:push` or `npm run db:migrate` after changes

## Key File Locations

**Entry Points:**
- `src/app/page.tsx`: Main page; fetches races/classes; renders CharacterSheetLoader
- `src/app/api/characters/route.ts`: POST to create character; GET to list characters
- `src/app/admin/page.tsx`: Admin panel for database seeding

**Configuration:**
- `tsconfig.json`: TypeScript settings; path aliases (`@/*` → `src/`)
- `tailwind.config.js`: Color tokens as CSS vars (brand, pv, pm, alert colors)
- `next.config.js`: Next.js configuration
- `prisma/schema.prisma`: Database model definitions

**Core Logic:**
- `src/lib/engine/character.ts`: `deriveCharacter()` + `useDerivedCharacter()` hook
- `src/lib/engine/grants.ts`: `resolveGrants()` — heart of the grant engine
- `src/store/character-store.ts`: Zustand store for all selections
- `src/lib/data/classes/index.ts`: Class registry (`getClassDef()`)
- `src/lib/data/races/index.ts`: Race registry; race grants by level

**Testing:**
- No dedicated test directory; `.test.ts` or `.spec.ts` files should coexist with source
- Test framework not configured (Jest, Vitest, etc.)

**Styles:**
- `src/app/globals.css`: Design token CSS vars + Tailwind resets
- `tailwind.config.js`: Color theme extension

## Naming Conventions

**Files:**
- Components: PascalCase `.tsx` (e.g., `CharacterSheet.tsx`, `AttributeGenerator.tsx`)
- Utilities/helpers: camelCase `.ts` (e.g., `character-calculator.ts`, `sources.ts`)
- Hooks: camelCase `.ts`, prefix `use` (e.g., `useCharacterStats.ts`, `useDerivedCharacter`)
- Catalogs: camelCase `.ts` or descriptive (e.g., `abilities.ts`, `guerreiro.ts`, `humano.ts`)
- API routes: Use directory structure (e.g., `src/app/api/characters/route.ts`)

**Directories:**
- Feature directories: PascalCase (e.g., `character-sheet/`, `admin/`)
- Layer directories: lowercase (e.g., `engine/`, `data/`, `constants/`, `lib/`, `store/`)
- Catalog subdirs: plural or specific (e.g., `classes/`, `races/`, `divindades/`)

**Functions:**
- Hooks: `use` prefix (e.g., `useCharacterStore()`, `useDerivedCharacter()`)
- Adapters (Grant emitters): `[source]Grants()` (e.g., `raceGrants()`, `classGrants()`, `originGrants()`)
- Pure functions: camelCase (e.g., `resolveGrants()`, `deriveCharacter()`, `getModifier()`)
- React components: PascalCase (e.g., `AttributeGenerator`, `SkillSelection`)

**Types:**
- Interfaces: PascalCase, no `I` prefix (e.g., `Character`, `ClassDef`, `Grant`)
- Type unions/aliases: PascalCase (e.g., `AttrKey`, `GrantType`)
- Enums: PascalCase (avoid enums; use const arrays or union types instead)

**Variables:**
- Store actions: verb prefix (e.g., `setCharacter()`, `toggleSkill()`, `updateLevel()`)
- State fields: noun (e.g., `character`, `classTrainedSkills`, `equippedItems`)
- Constants: UPPER_SNAKE_CASE (e.g., `ATTRS`, `CREATION_ITEMS`, `DEFAULT_HP`)

## Where to Add New Code

**New Feature / Mechanic:**
- Define catalogs first: Add `RaceDef` in `src/lib/data/races/`, or `ClassDef` in `src/lib/data/classes/`
- Express via grants: All effects must be `Grant[]` (use sources.ts adapters)
- Update engine if needed: Only if new grant type required (e.g., `type: "newEffect"`)
- Expose in UI: Create component in `src/components/` to let user select/configure
- Register in store: Add state field + action in `character-store.ts`
- Prime example: Adding a new race = add file in `src/lib/data/races/`, define grants, register in index.ts, done

**New Component:**
- Place in `src/components/` under appropriate subdirectory (e.g., `src/components/character-sheet/NewStep.tsx`)
- If step in wizard: Add to `WizardStepId` type in `CharacterSheet.tsx`; add case in step renderer
- Use `useCharacterStore()` to read/write state
- Use `useDerivedCharacter()` to read computed stats
- Use Framer Motion for animations (pattern established in existing steps)

**Utilities / Helpers:**
- Pure functions: `src/lib/utils/` or `src/lib/engine/`
- Engine-critical logic (grants, conditions): `src/lib/engine/`
- Math helpers (modifiers, load): `src/lib/utils/`
- No circular dependencies; import downward only

**Database Changes:**
- Update `prisma/schema.prisma` model
- Run `npm run db:generate` to regenerate Prisma client
- Run `npm run db:push` to apply changes to Supabase
- Update seed.ts if new table needs initial data

**Tests:**
- Create `.test.ts` file colocated with source (e.g., `src/lib/engine/grants.test.ts`)
- Use existing test framework (Jest config not found; add if needed)
- Mock store/database calls; test pure functions with multiple cases

## Special Directories

**`.planning/codebase/`:**
- Purpose: Generated codebase analysis documents (Architecture, Structure, Conventions, Testing, Concerns)
- Generated: By `/gsd-map-codebase` command
- Committed: Yes (source of truth for code structure)
- Edit by hand: No; regenerate via mapping tool if outdated

**`node_modules/`:**
- Purpose: Installed npm dependencies
- Generated: By `npm install`; from `package-lock.json`
- Committed: No; use `.gitignore`

**`.next/`:**
- Purpose: Next.js build cache and dev artifacts
- Generated: Automatically by `next dev` / `next build`
- Committed: No; use `.gitignore`

**`prisma/`:**
- Purpose: Database schema and migrations
- Contains: `schema.prisma` (source of truth), `seed.ts` (initialization script), migrations/ (auto-generated)
- Committed: Yes (schema is source of truth)
- Edit: Modify `schema.prisma`, then run migrations

---

*Structure analysis: 2026-06-08*
