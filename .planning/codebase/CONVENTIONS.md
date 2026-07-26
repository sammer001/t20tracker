# Coding Conventions

**Analysis Date:** 2026-07-26

## Naming Patterns

**Files:**
- Component files: PascalCase (e.g., `CharacterSheet.tsx`, `AttributeGenerator.tsx`, `SaveCharacterButton.tsx`)
- Library/utility files: kebab-case (e.g., `character-calculator.ts`, `character-store.ts`, `query-resolver.ts`)
- API routes: Follow Next.js convention (e.g., `src/app/api/characters/route.ts`, `src/app/auth/callback/route.ts`)
- Type definition files: Include suffix (e.g., `types.ts`, `index.ts` for exports)
- Test files: `*.test.ts` suffix colocated with source (e.g., `character-calculator.test.ts`, `spellAccess.test.ts`)
- E2E test files: `*.e2e.test.ts` suffix (e.g., `companions.e2e.test.ts`)

**Functions:**
- Public functions: camelCase (e.g., `calculateFinalAttributes()`, `getModifier()`, `resolveEntityQuery()`, `canLearnSpell()`)
- Private helper functions: camelCase with underscore prefix or module-internal (e.g., `itemSpaces()`, `normalizeText()`, `filterItems()`)
- React hooks: `use` prefix camelCase (e.g., `useCharacterStats()`, `useCharacterStore()`)
- Constants and pure functions: camelCase (e.g., `classSlug()`, `resolveTheme()`, `nextTheme()`)
- Factory functions in tests: `mock*`, `create*`, or context-specific (e.g., `mockCharacter()`, `ctx()`, `choice()`)

**Variables:**
- Local variables: camelCase (e.g., `baseScores`, `equippedItems`, `flexibleRacialBonuses`, `mockUser`)
- Object keys in records/maps: camelCase or lowercase based on domain (e.g., `strBonus`, `dexBonus`, `classSlug`, `draftName`)
- Portuguese domain names allowed in user-facing contexts (e.g., `divindades`, `raça`, `perícia`, `escolhas`)
- Array/collection suffixes: plural form (e.g., `races`, `classes`, `characters`, `equippedItems`, `skillNames`)
- Type/interface keys: camelCase consistently (e.g., `baseScores`, `pmClasses`, `trainedSkills`)

**Types:**
- Interfaces: PascalCase with I- prefix optional (e.g., `Character`, `RaceOption`, `ClassOption`, `SpellAccessRule`, `DeriveInput`)
- Type aliases: PascalCase (e.g., `AttributeKey`, `EquipSlot`, `WizardStepId`, `SheetTab`, `CreationStepId`)
- Union types: SCREAMING_SNAKE_CASE for large public constants (e.g., `ATTR_KEYS`, `EQUIPMENT_SLOTS`)
- Generic type parameters: Single uppercase letter or descriptive PascalCase (e.g., `T`, `K`, `Grant`)

**Constants:**
- Immutable data structures: SCREAMING_SNAKE_CASE (e.g., `PROFICIENCIES`, `CREATION_ITEMS`, `COMPANIONS`, `SPELLS`)
- Configuration objects: SCREAMING_SNAKE_CASE (e.g., `ATTR_KEYS`, `ATTR_DISPLAY`, `CLASS_PROFICIENCIES`)
- Record/map objects mapping IDs to data: SCREAMING_SNAKE_CASE with `_BY_ID` or `_BY_*` suffix (e.g., `PROFICIENCY_BY_ID`, `CLASS_DEFS`, `POWER_BY_ID`, `THEME_KEY`)

## Code Style

**Formatting:**
- No dedicated formatter configured (ESLint is present but with minimal config)
- Line length: No strict limit observed; ranges 80-120 characters across codebase
- Indentation: 2 spaces (inferred from codebase files)
- Quotes: Double quotes in JSX/TypeScript (e.g., `export const ATTR_KEYS = [...]`)
- Semicolons: Required (TypeScript/ESLint standard)

**Linting:**
- Tool: ESLint ^8.0.0 via Next.js default config (`eslint-config-next`)
- Run: `npm run lint`
- No custom `.eslintrc` file; uses Next.js provided rules

## Import Organization

**Order:**
1. React and external library imports (e.g., `import React from "react"`, `import { useMemo, useState } from "react"`)
2. Third-party UI/animation libraries (e.g., `import { AnimatePresence, motion } from "framer-motion"`)
3. Store and hook imports from project (e.g., `import { useCharacterStore } from "../../store/character-store"`)
4. Component imports (e.g., `import { AttributeGenerator } from "./AttributeGenerator"`)
5. Utility and constant imports (e.g., `import { ATTRIBUTE_LABELS } from "../../types/index"`)
6. Type-only imports (e.g., `import type { RaceOption, ClassOption } from "..."`)
7. Local file types and constants at end (e.g., const definitions in same file)

**Test File Imports:**
- Test framework imports first: `import { describe, it, expect, beforeEach, vi } from "vitest"`
- Then application imports (same order as above)
- Example:
  ```typescript
  import { describe, it, expect, beforeEach } from "vitest";
  import { resolveGrants, mergeResolved } from "./grants";
  import type { Grant } from "../../types/grants";
  ```
- Mocking imports come after test framework: `vi.mock("@/lib/supabase/server", ...)`

**Path Aliases:**
- Configured in `tsconfig.json`: `@/*` → `./src/*`
- Used sparingly; relative imports common in codebase
- Full relative paths seen in imports (e.g., `../../store/character-store`, `../../lib/engine/character`)

## Error Handling

**Patterns:**
- Try-catch for I/O operations (e.g., `src/app/page.tsx` wraps Prisma calls, `src/app/login/page.tsx` wraps Supabase auth)
- Graceful degradation: Fallback to local data on database failure
  ```typescript
  try {
    const user = await supabase.auth.getUser();
    setError(error.message);
  } catch (err) {
    console.warn('[auth] Falha ao buscar usuário', err);
    setError('Falha de autenticação');
  }
  ```
- Zod validation for API input (e.g., `src/app/api/characters/route.ts` uses `z.object()` schemas)
- `.safeParse()` returns success/error tuple, checked before proceeding
- HTTP responses via `NextResponse.json()` with explicit status codes
- Error instanceof checks to safely stringify errors (e.g., `err instanceof Error ? err.message : err`)

**Unsafe condition checks:**
- throw statements only in test error cases (e.g., `if (!choice?.type) throw new Error("unreachable")`)
- Conditional logic uses guard clauses with type narrowing (e.g., `if (choice?.type !== "choice") throw new Error("...")`)

## Logging

**Framework:** `console` (no structured logging library)

**Patterns:**
- `console.warn()` for non-fatal issues (e.g., database unavailable, fallback triggered, auth warnings)
- Minimal logging observed; used primarily for operational diagnostics
- Log messages include context prefix (e.g., `[catalog]` in `src/app/page.tsx`, `[auth]` in login)
- Condition instanceof checks to safely stringify errors
- Test output uses stdout with structured messages (e.g., `◇ injected env (5) from .env.test`)

## Comments

**When to Comment:**
- File headers explain module purpose and context (e.g., "CHARACTER STORE — Zustand", "API Route: /api/characters", "useCharacterStats — Hook reativo")
- Section dividers using `// ─── [...] ────────` format to visually separate logical blocks
- Complex calculations receive line-by-line explanation (e.g., attribute modifier formulas, PM calculation rules, T20 scaling)
- Game rules referenced with source citations (e.g., "Fonte: Tormenta20 Livro Básico, pág. 32")
- Portuguese comments allowed when explaining domain logic; English for technical infrastructure
- Notes on deferred work or refactoring decisions (e.g., cutover decisions, migration plans)

**Test File Comments:**
- File header: `// ============================================================` block describing test scope and which gaps are closed
- Section dividers: `// ─── [Feature Name] ────────────────────────────` separate test groups
- Example from `src/lib/engine/grants.test.ts`:
  ```typescript
  // ============================================================
  // TESTES — Motor de Grants (resolvedor puro + seletores de nível)
  // ============================================================
  //
  // Cobre os gaps marcados como **High** em .planning/codebase/CONCERNS.md:
  //   - stacking do mesmo tipo de grant (ex.: dois +1 DEX → +2)
  //   - resolução de choices (aplicação + pendência + colisão de perícia)
  ```

**Comment Style:**
```typescript
// ============================================================
// MODULE NAME — Brief Description
// ============================================================

// ─── Functional Section ────────────────────────────────────
// Line-by-line explanation of complex logic below.

// Single-line explanation for local variable or calculation
const value = computed;

// NOTE: Special clarification for edge cases or compatibility
```

**JSDoc/TSDoc:**
- No systematic JSDoc observed in codebase
- Type information inferred from TypeScript signatures
- Comments inline rather than function-level documentation

## Function Design

**Size:** Functions vary; utility functions typically 10-30 lines; components 50-150 lines; test suites 50-200 lines

**Parameters:**
- Use destructuring for object parameters (e.g., `{ spaces?: number }`)
- Optional properties marked with `?` in types
- Default values in destructuring or function signature
- Type annotations on all parameters and return types
- Overrides/partial parameters use `Partial<T>` convention in factories

**Test Functions:**
- Factory functions return full typed objects with `...over` pattern for overrides:
  ```typescript
  function mockCharacter(over: Partial<Character> = {}): Character {
    return {
      id: "c",
      name: "Teste",
      baseStr: 10,
      ...over,
    } as unknown as Character;
  }
  ```
- Context factories for engine inputs:
  ```typescript
  const ctx = (over: Partial<ResolveContext> = {}): ResolveContext => ({
    level: 1,
    ...over,
  });
  ```
- Minimal factories for domain types:
  ```typescript
  const choice = (over: Partial<PendingChoice>): PendingChoice => ({
    choiceId: "x",
    pick: 1,
    remaining: 1,
    options: [],
    ...over,
  });
  ```

**Return Values:**
- Pure functions return immutable data structures (e.g., Record, array, object)
- React hooks return single value or tuple (e.g., `null` for uninitialized, state tuple `[data, setData]`)
- API handlers return `NextResponse.json()` or typed responses
- Filter operations return filtered arrays (e.g., `.filter((p): p is Proficiency => p !== undefined)`)
- Query resolvers return arrays of resolved options (e.g., `resolveEntityQuery()` returns array of union types)

## Module Design

**Exports:**
- Modules export constants, types, and functions
- Barrel files (`index.ts`) re-export from submodules
- Example: `src/lib/data/classes/index.ts` exports `CLASS_DEFS`, `getClassDef()`, `classDefGrants()`
- Type exports use `export type` keyword to signal type-only imports

**Barrel Files:**
- Used to consolidate class definitions: `src/lib/data/classes/index.ts`
- Used to consolidate constants: `src/lib/constants/`, `src/types/index.ts`
- Used for data catalogs: `src/lib/data/powers/index.ts`, `src/lib/data/divindades/index.ts`
- Single source of truth for record/map indexes (e.g., `PROFICIENCY_BY_ID`, `POWER_BY_ID`, `COMPANIONS`)

## Domain-Specific Patterns

**Grants and Choices:**
- Grant objects always have `type` discriminator (e.g., `type: "skillBonus"`, `type: "choice"`, `type: "spellAccess"`)
- Choices use `choiceId` to identify the pending choice (e.g., `"bardo-escolas"`, `"batedor:arma"`)
- Overrides pattern used for partial selections (e.g., `swapOption()`, resolved choice application)

**Spell Access and Casting:**
- SpellAccessRule defines traditions and optional schools (e.g., `{ traditions: ["arcana"], schools?: ["Evocação"] }`)
- Spell definitions use `tradition: "arcana" | "divina" | "ambas"` and `circle: 1-5`
- Casting attribute propagated via `castingAttr` (e.g., `"int"`, `"cha"`) for tatuagem-mística

**Creation Items and Companions:**
- CreationItem has `category`, `equipSlot`, `weight`, `price`, optional `grants`
- Companions merge into CREATION_ITEMS catalog (indexed by name)
- Companion grants include `skillBonus` with `bonusType: "parceiro"` for stacking rules

---

*Convention analysis: 2026-07-26*
