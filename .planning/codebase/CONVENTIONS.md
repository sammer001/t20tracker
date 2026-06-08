# Coding Conventions

**Analysis Date:** 2026-06-08

## Naming Patterns

**Files:**
- Component files: PascalCase (e.g., `CharacterSheet.tsx`, `AttributeGenerator.tsx`)
- Library/utility files: kebab-case (e.g., `character-calculator.ts`, `character-store.ts`)
- API routes: Follow Next.js convention (e.g., `src/app/api/characters/route.ts`)
- Type definition files: Include suffix (e.g., `types.ts`, `index.ts` for exports)
- Test files: `*.test.ts` suffix colocated with source (e.g., `character-calculator.test.ts`)

**Functions:**
- Public functions: camelCase (e.g., `calculateFinalAttributes()`, `getModifier()`, `getProficiencyBonus()`)
- Private helper functions: camelCase with underscore prefix or module-internal (e.g., `itemSpaces()`, `sumUniqueAttrMods()`)
- React hooks: `use` prefix camelCase (e.g., `useCharacterStats()`, `useCharacterStore()`)
- Constants and pure functions: camelCase (e.g., `classSlug()`, `devotionDisplayName()`)
- Factory functions in tests: `mock*` or `*` prefix (e.g., `mockCharacter()`, `ctx()`, `fakeItem()`)

**Variables:**
- Local variables: camelCase (e.g., `baseScores`, `equippedItems`, `flexibleRacialBonuses`)
- Object keys in records/maps: camelCase or lowercase based on domain (e.g., `strBonus`, `dexBonus`, `classSlug`)
- Portuguese domain names allowed in user-facing contexts (e.g., `divindades`, `raça`, `perícia`)
- Array/collection suffixes: plural form (e.g., `races`, `classes`, `characters`, `equippedItems`)

**Types:**
- Interfaces: PascalCase with I- prefix optional (e.g., `Character`, `RaceOption`, `CharacterStats`, `ArmorPiece`)
- Type aliases: PascalCase (e.g., `AttributeKey`, `EquipSlot`, `WizardStepId`, `SheetTab`)
- Union types: SCREAMING_SNAKE_CASE for large public constants (e.g., `ATTR_KEYS`, `EQUIPMENT_SLOTS`)
- Generic type parameters: Single uppercase letter or descriptive PascalCase (e.g., `T`, `K`, `Grant`)

**Constants:**
- Immutable data structures: SCREAMING_SNAKE_CASE (e.g., `PROFICIENCIES`, `CREATION_ITEMS`, `STEP_COST`)
- Configuration objects: SCREAMING_SNAKE_CASE (e.g., `ATTR_KEYS`, `ATTR_DISPLAY`, `CLASS_PROFICIENCIES`)
- Record/map objects mapping IDs to data: SCREAMING_SNAKE_CASE with `_BY_ID` or `_BY_*` suffix (e.g., `PROFICIENCY_BY_ID`, `CLASS_DEFS`)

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
- Test framework imports first: `import { describe, it, expect, beforeEach } from "vitest"`
- Then application imports (same order as above)
- Example:
  ```typescript
  import { describe, it, expect } from "vitest";
  import { resolveGrants, mergeResolved } from "./grants";
  import type { Grant } from "../../types/grants";
  ```

**Path Aliases:**
- Configured in `tsconfig.json`: `@/*` → `./src/*`
- Used sparingly; relative imports common in codebase
- Full relative paths seen in imports (e.g., `../../store/character-store`, `../../lib/engine/character`)

## Error Handling

**Patterns:**
- Try-catch for I/O operations (e.g., `src/app/page.tsx` wraps Prisma calls)
- Graceful degradation: Fallback to local data on database failure
  ```typescript
  try {
    [races, classes] = await Promise.all([...]);
  } catch (err) {
    console.warn('[catalog] Banco indisponível — usando catálogo local.', err instanceof Error ? err.message : err);
    races = FALLBACK_RACES;
    classes = FALLBACK_CLASSES;
  }
  ```
- Zod validation for API input (e.g., `src/app/api/characters/route.ts` uses `z.object()` schemas)
- `.safeParse()` returns success/error tuple, checked before proceeding
- HTTP responses via `NextResponse.json()` with explicit status codes
- No custom error classes observed; relies on built-in `Error` type

**Test Error Assertions:**
- Use `expect().toBeNull()` for optional return values
- Use `expect().toEqual({})` for empty collections
- Return sensible defaults (0, null, empty Set) on invalid input

## Logging

**Framework:** `console` (no structured logging library)

**Patterns:**
- `console.warn()` for non-fatal issues (e.g., database unavailable, fallback triggered)
- Minimal logging observed; used primarily for operational diagnostics
- Log messages include context prefix (e.g., `[catalog]` in `src/app/page.tsx`)
- Condition instanceof checks to safely stringify errors

## Comments

**When to Comment:**
- File headers explain module purpose and context (e.g., "CHARACTER STORE — Zustand", "API Route: /api/characters")
- Section dividers using `// ─── [...] ────────` format to visually separate logical blocks
- Complex calculations receive line-by-line explanation (e.g., attribute modifier formulas, PM calculation rules)
- Game rules referenced with source citations (e.g., "Fonte: Tormenta20 Livro Básico, pág. 32")
- Portuguese comments allowed when explaining domain logic; English for technical infrastructure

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
  //   - adiamento de condicionais (Parte B)
  //   - expansão recursiva de habilidades com guarda de ciclo (Parte A)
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
```

**JSDoc/TSDoc:**
- No systematic JSDoc observed in codebase
- Type information inferred from TypeScript signatures
- Comments inline rather than function-level documentation

## Function Design

**Size:** Functions vary; utility functions typically 10-30 lines; components 50-150 lines

**Parameters:**
- Use destructuring for object parameters (e.g., `{ spaces?: number }`)
- Optional properties marked with `?` in types
- Default values in destructuring or function signature
- Type annotations on all parameters and return types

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

**Return Values:**
- Pure functions return immutable data structures (e.g., Record, array, object)
- React hooks return single value or tuple (e.g., `null` for uninitialized, state tuple `[data, setData]`)
- API handlers return `NextResponse.json()` or typed responses
- Filter operations return filtered arrays (e.g., `.filter((p): p is Proficiency => p !== undefined)`)

## Module Design

**Exports:**
- Modules export constants, types, and functions
- Barrel files (`index.ts`) re-export from submodules
- Example: `src/lib/data/classes/index.ts` exports `CLASS_DEFS`, `getClassDef()`, `classDefGrants()`
- Type exports use `export type` keyword to signal type-only imports

**Barrel Files:**
- Used to consolidate class definitions: `src/lib/data/classes/index.ts`
- Used to consolidate constants: `src/types/index.ts`
- Single source of truth for record/map indexes (e.g., `PROFICIENCY_BY_ID`)

## Test Files

**Organization:**
- Colocated with source: `[module].ts` alongside `[module].test.ts`
- Test file mirrors module structure (same directory)
- Location examples:
  - Source: `src/lib/engine/grants.ts` → Tests: `src/lib/engine/grants.test.ts`
  - Source: `src/store/character-store.ts` → Tests: `src/store/character-store.test.ts`

**Test Suite Structure:**
- Top-level imports (framework, then source, then types)
- Factory functions defined before test suites
- `describe()` blocks organize by feature/function
- `it()` blocks describe single behaviors
- Use `beforeEach()` for shared setup (e.g., store cleanup)

**Test Naming:**
- Test suite: Matches function/feature name (e.g., `describe("resolveGrants")`)
- Test case: Uses plain English describing the behavior, not the "should" convention
  - Good: `it("aplica os grants já escolhidos via resolvedChoices")`
  - Avoid: `it("should apply chosen grants via resolvedChoices")`
- Portuguese allowed in test descriptions for domain logic (matches codebase language)

**Factory Conventions:**
- Name factory functions: `mock*`, `create*`, or context-specific (e.g., `ctx()`, `fakeItem()`)
- Place all factories at top of file, before test suites
- Use `Partial<Type>` for overrides parameter
- Always provide sensible defaults in base object
- Example pattern:
  ```typescript
  const mockCharacter = (over: Partial<Character> = {}): Character => ({
    id: "c",
    name: "Teste",
    baseStr: 10,
    baseDex: 10,
    // ... all required fields
    ...over,
  }) as unknown as Character;
  ```

**Assertion Patterns:**
- Use Vitest matchers: `.toBe()`, `.toEqual()`, `.toHaveLength()`, `.toContain()`
- Expect format: `expect(actual).matcher(expected)`
- For null/undefined: `.toBeNull()`, `.toBeUndefined()`
- For arrays/sets: `.toHaveLength()`, `.toContain()`, `.some()` checks
- For objects: `.toEqual()` for deep equality

**Test Data Realism:**
- Use actual game constants where possible (e.g., real `CREATION_ITEMS` for inventory tests)
- Use realistic domain values (e.g., T20 attribute ranges 1-20, level 1-20)
- Avoid mock strings like "test-id-123" when domain-specific alternatives exist

## Documentation Patterns

**Game Rules:**
- Comments cite Tormenta20 source material with page numbers
- Portuguese abbreviations for attributes (e.g., "FOR", "DES", "CON") mapped to full names
- Rule calculations include escape clauses for undefined/fallback scenarios

**Schema and Data:**
- Comments explain database relationships and Prisma inclusion patterns
- Comments note when data is "source of truth" vs. cached/derived

---

*Convention analysis: 2026-06-08*
