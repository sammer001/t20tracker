<!-- refreshed: 2026-06-08 -->
# Architecture

**Analysis Date:** 2026-06-08

## System Overview

```text
┌─────────────────────────────────────────────────────────────────────┐
│                         Next.js App Router                          │
│         `src/app/page.tsx` (SSR + Client boundaries)                │
└─────────────────────┬───────────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    Presentation Layer                                │
│  Character Sheet Wizard: `src/components/character-sheet/`           │
│  - CharacterSheet.tsx (multi-step stepper, state routing)            │
│  - AttributeGenerator, SkillSelection, DevotionSelection, etc.      │
│  - EquipmentSheet.tsx (paper-doll equipment equipping)              │
│  - Animations via Framer Motion                                     │
└─────────────────────┬───────────────────────────────────────────────┘
                      │
         ┌────────────┴────────────┐
         ▼                         ▼
┌─────────────────────────────┐  ┌──────────────────────────────┐
│   State Management          │  │  Calculation Engines         │
│   (Zustand + Immer)         │  │  (Pure functions)            │
│   `src/store/character-     │  │  `src/lib/engine/`           │
│    store.ts`                │  │  - character.ts (derivation) │
│  - Character state          │  │  - grants.ts (resolution)    │
│  - Inventory management     │  │  - devotion.ts (divinity)    │
│  - Choice resolution        │  │  - conditions.ts (evaluate)  │
│  - Skill/ability tracking   │  │  - inventory.ts (load calc)  │
└─────────────────────────────┘  └──────────────────────────────┘
         │                                   │
         │                    ┌──────────────┴──────────────┐
         ▼                    ▼                             ▼
  ┌─────────────────────────────────────────────────────────────────┐
  │                      Data Catalogs Layer                         │
  │  Read-only, domain-specific data: `src/lib/data/` and           │
  │  `src/lib/constants/`                                            │
  │                                                                   │
  │  Catalogs:                                                       │
  │  - Classes: `src/lib/data/classes/` (ClassDef via grants)       │
  │  - Races: `src/lib/data/races/` (RaceDef via grants)           │
  │  - Divindades: `src/lib/data/divindades/` (Hindu pantheon)     │
  │  - Spells: `src/lib/constants/spells.ts` (spell progression)   │
  │  - Items: `src/lib/constants/items.ts` (equipment catalog)     │
  │  - Origins: `src/lib/constants/origins.ts` (character origin)  │
  │  - Class Abilities: `src/lib/constants/classAbilities.ts`      │
  │  - Proficiencies: `src/lib/constants/proficiencies.ts`         │
  │  - Skills: `src/lib/constants/skills.ts`                       │
  └─────────────────────────────────────────────────────────────────┘
         │
         ▼
  ┌─────────────────────────────────────────────────────────────────┐
  │                  Database Layer (Prisma)                         │
  │  Supabase PostgreSQL via Prisma Client                           │
  │  `src/lib/prisma.ts` (singleton)                                 │
  │  - Characters, Races, Classes, Items, Gods (models in           │
  │    `prisma/schema.prisma`)                                       │
  │  - Server-side only (React Server Components)                   │
  └─────────────────────────────────────────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| CharacterSheet | Multi-step wizard orchestration; tab rendering for completed characters | `src/components/character-sheet/CharacterSheet.tsx` |
| CharacterSheetLoader | SSR boundary; dynamic import of client-side sheet | `src/components/character-sheet/CharacterSheetLoader.tsx` |
| AttributeGenerator | D&D score rolling (4d6 drop lowest); point-buy mode | `src/components/character-sheet/AttributeGenerator.tsx` |
| SkillSelection | Toggle trained skills from class list + INT bonus | `src/components/character-sheet/SkillSelection.tsx` |
| OriginSelection | Pick origin, then choose 2 benefits (skill or ability) | `src/components/character-sheet/OriginSelection.tsx` |
| StartingEquipment | Kit selection by class; resolves kit-* items to real items | `src/components/character-sheet/StartingEquipment.tsx` |
| EquipmentSheet | Paper-doll equipment slots; equip/unequip logic | `src/components/character-sheet/EquipmentSheet.tsx` |
| ClassAbilitiesManager | Sub-choices for class abilities (Arcane Path for Arcanista) | `src/components/character-sheet/ClassAbilitiesManager.tsx` |
| DevotionSelection | Choose deity; pick granted powers (if devotion is "choice") | `src/components/character-sheet/DevotionSelection.tsx` |
| SpellbookSelection | Spell circle + known spells UI (conjurers only) | `src/components/character-sheet/SpellbookSelection.tsx` |
| ProficiencyList | Display-only: class proficiencies + granted proficiencies | `src/components/character-sheet/ProficiencyList.tsx` |
| SkillsRollPanel | Live skill roll simulator using derived stats | `src/components/character-sheet/SkillsRollPanel.tsx` |
| AdminPanel | Database seeding UI; manage races, classes, items | `src/components/admin/AdminPanel.tsx` |
| useCharacterStore | Zustand store; all creation-phase state mutations | `src/store/character-store.ts` |
| useCharacterStats | Deprecated hook; replaced by `useDerivedCharacter` | `src/hooks/useCharacterStats.ts` |

## Pattern Overview

**Overall:** Data-driven **Grant Engine** architecture with strict derivation pipeline.

**Key Characteristics:**
- **No hardcoded rules.** Class, race, origin, item, devotion effects are all expressed as `Grant[]` (a union of 15+ grant types).
- **Strict pipeline order.** Pipeline in `deriveCharacter()` ensures base attrs → final attrs → derived stats, never out of order.
- **Pure functions for stat calculation.** `grants.ts` and `character.ts` are side-effect free; UI calls hooks which read from store and compute stats on each render.
- **Unify all sources under one engine.** Raças, classes, origins, items, divinity all emit grants via adapters in `sources.ts`; a single `resolveGrants()` aggregates all.
- **Catalog-driven design.** Real data lives in `src/lib/data/` and `src/lib/constants/` as standalone TypeScript objects — not hardcoded in components or utilities.

## Layers

**Presentation (React Components):**
- Purpose: Wizard UI for character creation + tabs for completed sheet
- Location: `src/components/character-sheet/`, `src/components/admin/`
- Contains: React functional components + Framer Motion animations
- Depends on: Zustand store (state), `useDerivedCharacter` hook (computation), `src/lib/data/` catalogs
- Used by: Next.js App Router pages

**State Management (Zustand):**
- Purpose: Single source of truth for creation-phase selections (race, class, skills, equipment, spells, origin, devotion)
- Location: `src/store/character-store.ts`
- Contains: Character object, inventory arrays, choice resolution dict, flags (isDirty, isSaving)
- Depends on: Immer (immutable updates), type definitions
- Used by: All presentation components via `useCharacterStore()`

**Calculation / Derivation (Pure Functions):**
- Purpose: Compute final attributes, derived stats, resolved grants — no side effects
- Location: `src/lib/engine/character.ts`, `src/lib/engine/grants.ts`, `src/lib/engine/devotion.ts`, `src/lib/engine/conditions.ts`, `src/lib/engine/inventory.ts`
- Contains: `deriveCharacter()`, `resolveGrants()`, hooks like `useDerivedCharacter()`, `maxPM()`, `skillBonus()`
- Depends on: Type definitions, catalogs (abilities, classes, origins, spells)
- Used by: Presentation components via hooks; `useCharacterStats()` for backward compatibility

**Data Catalogs (Read-Only Domain Data):**
- Purpose: Define T20 mechanics as data (classes, races, divinity, items, origins, abilities, spells, proficiencies)
- Location: `src/lib/data/classes/`, `src/lib/data/races/`, `src/lib/data/divindades/`, `src/lib/constants/`
- Contains: TypeScript objects matching `ClassDef`, `RaceDef`, etc.; fallback catalogs; starter kits; proficiency lists
- Depends on: Type definitions only
- Used by: Engine layer, components (for dropdowns/lists)

**Database / Persistence (Prisma):**
- Purpose: Load seed data (races, classes, items, gods from Supabase)
- Location: `src/lib/prisma.ts` (singleton); `src/app/api/characters/route.ts` (POST/GET endpoints)
- Contains: Prisma client; schema models
- Depends on: Supabase connection via env vars
- Used by: Server-side pages (`src/app/page.tsx`); API routes

**Utilities:**
- Purpose: Character calculations (modifier from score, AC, load capacity), math helpers
- Location: `src/lib/utils/character-calculator.ts`
- Contains: `getModifier()`, `computeCharacterStats()`
- Used by: Engine layer, hooks

## Data Flow

### Primary Request Path: Character Creation Wizard

1. **Server-side load** (`src/app/page.tsx`)
   - Fetch active races and classes from Prisma/Supabase
   - Fall back to hardcoded catalogs if DB unavailable
   - Pass to `CharacterSheetLoader` as props

2. **Client-side initialization** (`src/components/character-sheet/CharacterSheetLoader.tsx`)
   - Dynamic import of `CharacterSheet` (no SSR)
   - Provide race/class options to wizard

3. **Step 1: Attributes** (`src/components/character-sheet/AttributeGenerator.tsx`)
   - User rolls (4d6 drop-1) or uses point-buy
   - Store via `setCharacter()` with `baseStr`, `baseDex`, etc.
   - On change, `useDerivedCharacter()` recomputes final attrs + grants

4. **Step 2: Class Abilities** (`src/components/character-sheet/ClassAbilitiesManager.tsx`)
   - For each ability with `choiceType === "arcane-path"`, show options
   - `setClassAbilityChoice()` stores selection
   - If Arcanista Mago, auto-inject spell and Grimório

5. **Step 3–7: Skills, Origin, Equipment, Spells, Devotion**
   - Each toggles state in Zustand
   - `useDerivedCharacter()` re-evaluates grants + pending choices on each mutation

6. **Finalize** (auto-save or explicit POST to `/api/characters`)
   - Serialized character + inventory sent to backend
   - Created in `Character` table; items in `CharacterInventory`

### Secondary Flow: Stat Derivation (Continuous)

```
Store state (character, inventory, choices) 
  → useDerivedCharacter()
    → deriveCharacter(input) in lib/engine/character.ts
      → resolveGrants(grants[], choices) in lib/engine/grants.ts
        → Σ attribute grants → finalAttributes
        → Evaluate conditionals in lib/engine/conditions.ts (load capacity, senses, etc.)
      → computeLoad() in lib/engine/inventory.ts
      → Fetch Spellbook state from constants/spells.ts + store.knownSpells
      → Return DerivedCharacter (final stats, all resolved effects)
    → Components re-render with new data
```

**State Management:**
- Store holds **selections** (baseAttr, chosen skills, equipped items, resolved choices)
- Engine computes **derived state** (final attrs, skill modifiers, load, defense, spells)
- Store is immutable via Immer; mutations are atomic (e.g., `toggleSkill()` is one action)
- No async state in store; all fetches are SSR or API calls

## Key Abstractions

**Grant System:**
- Purpose: Unified representation of all character effects (attribute bonuses, skills, proficiencies, items, spells, conditions)
- Location: `src/types/grants.ts` (type union) + `src/lib/engine/grants.ts` (resolver)
- Pattern: Each source emits `Grant[]`; a single aggregator resolves all choices and scales by level
- Examples: `{ type: "attribute", attr: "str", value: 2 }`, `{ type: "skill", skill: "Religião" }`, `{ type: "choice", choiceId: "race:humano:flex", pick: 3, options: [...] }`

**Catalog Definitions:**
- Purpose: Modular, extensible data schemas (ClassDef, RaceDef, OriginDef, AbilityDef)
- Examples:
  - `ClassDef` in `src/lib/data/classes/types.ts` — contains `grantsByLevel` instead of hardcoded bonus arrays
  - `RaceDef` in `src/lib/data/races/types.ts` — contains `grants: Grant[]` for all racial effects
  - `OriginDef` in `src/lib/constants/origins.ts` — contains 2 benefit options (skill or ability)
- Pattern: Each definition is 100% compatible with the grant engine

**DerivedCharacter:**
- Purpose: Read-only snapshot of all computed stats for a character at a moment
- Location: `src/lib/engine/character.ts` (interface `DerivedCharacter`)
- Contains: final attrs, modifiers, skill modifiers, load, defense, spells, resolved grants
- Lifetime: Computed on every render if store changes (React.useMemo)

**Devotion (Divinity) System:**
- Purpose: Cross-cutting layer for divine casters (Cleric, Paladin, Druid)
- Location: `src/lib/engine/devotion.ts`
- Pattern: Gods emit grants (attribute bonuses, granted spells, granted powers); deviation (violateObligation) blocks PM recovery
- Usage: Store holds `devotion: DevotionState | null`; engine evaluates via `devotionGrants()` and condition checks

**Inventory & Load Capacity (T20 Rules):**
- Purpose: Track equipped items and backpack, enforce load limits
- Location: `src/lib/engine/inventory.ts`
- Rules: Load = (item spaces × quantity) for each item; max load depends on STR + Backpack bonus; equipment is counted

## Entry Points

**Page Load** (`src/app/page.tsx`):
- Type: Server Component
- Triggers: HTTP GET on `/`
- Responsibilities: Fetch race/class seed; pass to CharacterSheetLoader

**Character Creation Wizard** (`src/components/character-sheet/CharacterSheet.tsx`):
- Type: Client Component (dynamic, no SSR)
- Triggers: Initial mount after SSR boundary
- Responsibilities: Orchestrate multi-step form; manage step state; render appropriate UI per step

**API Endpoint** (`src/app/api/characters/route.ts`):
- Type: Next.js Route Handler
- Triggers: POST `/api/characters` with creation payload
- Responsibilities: Validate input (Zod schema); create Character row + inventory items in Prisma

**Admin Panel** (`src/app/admin/page.tsx`):
- Type: Client Component
- Triggers: Mount of `/admin`
- Responsibilities: Seed/manage race, class, item, god data

## Architectural Constraints

- **Threading:** Single-threaded event loop (JavaScript); no worker threads used. All computation is sync within React render cycle.
- **Global state:** Zustand store is a singleton (one instance per browser tab). Immer middleware ensures mutations are atomic.
- **Circular imports:** None known; data flows strictly downward from catalogs → engine → store → components.
- **Database connection:** Prisma client is a singleton (`src/lib/prisma.ts`); initialized once per server process (with reconnect on dev hot reload via if-check for NODE_ENV).
- **No Server Components in Forms:** All interactive steps (AttributeGenerator, SkillSelection, etc.) are Client Components to use hooks and state.
- **Load Calculation:** Occupies `creationInventory` (items chosen) + `equippedItems` (paper-doll slots). Both must be kept in sync; mutations happen in store.

## Anti-Patterns

### Hardcoding Class/Race Rules in Components

**What happens:** Rules like "Warrior gets 20 PV + 5 per level" appear as inline conditionals in render functions.

**Why it's wrong:** When homebrew systems or new classes are added, multiple components break. Rules are scattered across the codebase.

**Do this instead:** Use `ClassDef.pvBase` and `ClassDef.pvPerLevel` from the catalog; calculate via the engine. Examples:
- `src/lib/data/classes/guerreiro.ts` defines `pvBase: 20, pvPerLevel: 5`
- `src/lib/engine/character.ts` uses these to derive PV
- Components never see these values directly

### Mixing Store Updates with Computation

**What happens:** A component toggles a skill AND recalculates modifiers in the same action.

**Why it's wrong:** Logic is duplicated; rendering becomes non-deterministic; tests fail.

**Do this instead:** Store holds selections only (e.g., `classTrainedSkills: string[]`). Hooks (`useDerivedCharacter()`) compute everything. Example:
```typescript
// ❌ Don't:
const toggleSkill = () => {
  setSkill(skill);
  const newMod = calculateSkillModifier(skill); // computation in action
  setSkillModifier(newMod);
};

// ✅ Do:
const toggleSkill = () => {
  setSkill(skill); // only store selection
};
const { skillModifiers } = useDerivedCharacter(); // hook computes
```

### Bypassing the Grant Engine for Special Cases

**What happens:** "Arcanista Mago gets +1 spell known" is hardcoded as `if (classPath === "mago") bonusSpells = 1` in store or component.

**Why it's wrong:** Grant engine exists for exactly this; bypassing it means Homebrew creators can't extend behavior.

**Do this instead:** Express via `Grant { type: "spell", bonusKnown: 1 }` in `arcanePathGrants("mago")`. Let the engine aggregate. Example:
- `src/lib/engine/sources.ts` → `arcanePathGrants()` emits the grant
- `src/lib/engine/grants.ts` → `resolveGrants()` aggregates all `bonusKnown` values
- Store/UI never hard-check the path

## Error Handling

**Strategy:** Graceful degradation with fallbacks.

**Patterns:**
- **DB unavailable:** Page load catches PrismaClientKnownRequestError, falls back to `FALLBACK_RACES` and `FALLBACK_CLASSES` (hardcoded in `src/lib/data/fallbackCatalog.ts`).
- **Invalid user input:** API route validates with Zod; returns 400 with detailed error shape.
- **Missing catalog data:** If a `ClassDef` or `RaceDef` is not found, engine returns sensible defaults (e.g., 0 PM if class not defined, empty grants array).
- **Circular dependencies in grants:** `resolveGrants()` does not detect these; tests must prevent.

## Cross-Cutting Concerns

**Logging:** No centralized logging framework. Warnings logged to console via `console.warn()` (e.g., in page.tsx when DB fails).

**Validation:** Input validated at API route entry point using Zod schemas. Front-end has no runtime validation; TypeScript covers most cases.

**Authentication:** Supabase Auth via `createServerClient()` in API route. User ID extracted from auth token; all queries filtered by `userId`. No explicit auth middleware; relies on Supabase JWT validation.

---

*Architecture analysis: 2026-06-08*
