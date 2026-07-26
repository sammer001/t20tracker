# Testing Patterns

**Analysis Date:** 2026-07-26

## Test Framework

**Runner:**
- Vitest ^4.1.8
- Config: `src/vitest.config.ts` (explicit alias configuration, fileParallelism disabled)
- Environment: Node

**Assertion Library:**
- Native Vitest matchers (expect API)

**Mocking:**
- Vitest's built-in `vi` module for mocking modules and functions

**Run Commands:**
```bash
npm test                # Run all tests (vitest run)
npm run test:watch     # Watch mode (vitest)
npm run test:coverage  # Coverage report (vitest run --coverage)
npm run test:int       # Integration tests only (vitest run tests/integration)
```

## Test File Organization

**Location:**
- Colocated with source — test file lives in same directory as implementation
- Integration tests in `tests/integration/` (separate directory)

**Naming:**
- Unit/feature tests: `*.test.ts` for all test files
- E2E tests within unit suite: `*.e2e.test.ts` suffix (e.g., `companions.e2e.test.ts`)
- Integration tests: `*.test.ts` in `tests/integration/` directory

**Structure:**
```
src/lib/engine/
├── grants.ts           # Implementation
├── grants.test.ts      # Unit tests
├── conditions.ts
├── conditions.test.ts
├── character.ts
├── character.test.ts
├── companions.e2e.test.ts  # E2E test within src/
└── claimedChoices.test.ts

src/store/
├── character-store.ts
└── character-store.test.ts

tests/integration/
├── roster.test.ts      # API integration tests
└── mesas.rls.test.ts   # RLS policy tests
```

## Test Structure

**Suite Organization:**

```typescript
import { describe, it, expect, beforeEach, vi } from "vitest";

describe("Feature Name", () => {
  it("behavior description", () => {
    // arrange
    const input = ...;
    
    // act
    const result = fn(input);
    
    // assert
    expect(result).toBe(expected);
  });
});
```

**Patterns:**
- `describe()` organizes tests by feature/function
- `it()` describes individual behavior assertions (plain English or Portuguese for domain logic)
- `beforeEach()` used for state reset (e.g., `beforeEach(() => { S().resetToDraft(); })`)
- Context/test data built via factory functions, not external fixtures
- `vi.mock()` used for module mocking (e.g., Supabase server client)

## Mocking

**Framework:** Vitest `vi` module — manual factory functions for data; vitest mocks for module dependencies

**Mocking Modules:**
```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";

let mockUser: { id: string } | null = null;
let mockRows: { book: string }[] = [];

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: async () => ({ data: { user: mockUser } }) },
    from: () => ({ select: async () => ({ data: mockRows }) }),
  }),
}));

describe("entitledBooks", () => {
  beforeEach(() => {
    mockUser = null;
    mockRows = [];
  });

  it("visitante deslogado vê só o core", async () => {
    expect(await entitledBooks()).toEqual([CORE_BOOK]);
  });
});
```

**Patterns for Zustand Store Tests:**
```typescript
import { useCharacterStore } from "./character-store";

const S = () => useCharacterStore.getState();

beforeEach(() => {
  S().clearCharacter();  // or .resetToDraft()
});

// In test:
useCharacterStore.setState({
  bonusSpellsLimit: 1,
  creationInventory: [fakeItem("arcana-grimorio")],
});
expect(S().bonusSpellsLimit).toBe(1);
```

**Patterns for Engine Function Tests:**
```typescript
const ctx = (over: Partial<ResolveContext> = {}): ResolveContext => ({
  level: 1,
  ...over,
});

const r = resolveGrants(grants, ctx({ level: 5 }));
```

**What to Mock:**
- Zustand store state (directly via `setState`)
- Type objects with partial overrides via factory functions
- Context objects passed to engine functions (e.g., `ResolveContext`, `ConditionContext`)
- External modules like Supabase server client (via `vi.mock()`)

**What NOT to Mock:**
- Pure function inputs/outputs — use real data structures
- Catalog data — use actual `CREATION_ITEMS`, `COMPANIONS`, `SPELLS` and other constants from implementation
- No database mocking for unit tests (Prisma queries tested via integration tests only)
- No API mocking for unit tests (API routes tested via integration tests)

## Fixtures and Factories

**Test Data Factories:**

Context factory (used in `src/lib/engine/grants.test.ts`):
```typescript
const ctx = (over: Partial<ResolveContext> = {}): ResolveContext => ({
  level: 1,
  ...over,
});

// Usage:
const r = resolveGrants(grants, ctx({ level: 5 }));
```

Object factories (minimal, domain-specific defaults):
```typescript
function mockCharacter(over: Partial<Character> = {}): Character {
  return {
    id: "c",
    name: "Teste",
    baseStr: 10,
    baseDex: 10,
    baseCon: 10,
    baseInt: 10,
    baseWis: 10,
    baseCha: 10,
    level: 1,
    ...over,
  } as unknown as Character;
}

function choice(over: Partial<PendingChoice>): PendingChoice {
  return { choiceId: "x", pick: 1, remaining: 1, options: [], ...over };
}

const spell = (over: Partial<{ school: string; circle: number; tradition: "arcana" | "divina" | "ambas" }> = {}) => ({
  school: "Evocação",
  circle: 1,
  tradition: "arcana" as const,
  ...over,
});
```

Store helper factory:
```typescript
const fakeItem = (instanceId: string, name = "X"): CreationItem =>
  ({ instanceId, name, category: "gear", weight: 0, price: "—" } as unknown as CreationItem);
```

**Location:**
- Factories defined at top of test file, before test suites
- Minimal/zero-state factories for domain types
- Overrides passed as partial objects to customize per test
- No separate fixtures directory — inline factories preferred for brevity

## Coverage

**Requirements:** Not enforced in `package.json`

**View Coverage:**
```bash
npm run test:coverage
```

## Test Types

**Unit Tests:**
- Scope: Individual functions and pure logic
- Approach: Direct function calls with expected outputs
- Examples:
  - `src/lib/engine/grants.test.ts`: `scalePerLevel()`, `tierOf()`, `resolveScaled()`, `maxCircle()`, spell progression tables
  - `src/lib/engine/queryResolver.test.ts`: `parsePriceTO()`, `resolveEntityQuery()` (item filtering by category/price/tags, spell filtering by circle/tradition/castingAttr)
  - `src/lib/utils/character-calculator.test.ts`: `getModifier()`, `calculateArmorClass()`, `calculateMaxHp()`, proficiency bonus, equipment modifiers
  - `src/lib/engine/conditions.test.ts`: `evalCondition()`, `isSituationalCondition()`, armor/shield conditions
  - `src/lib/engine/spellAccess.test.ts`: `canLearnSpell()`, `shouldFallbackToFullList()`, spell tradition/school/circle matching
  - `src/lib/engine/claimedChoices.test.ts`: `isClaimedChoice()`, `shouldPickerHandle()` — choice routing logic
  - `src/lib/ui/choiceSearch.test.ts`: `normalizeText()`, `filterItems()` — search and filter utilities
  - `src/lib/theme.test.ts`: `resolveTheme()`, `nextTheme()` — theme resolution and toggle

**Integration Tests (Pure Logic):**
- Scope: Multi-step engine pipelines with combined inputs
- Approach: Full context/input object, derived output verification
- Examples:
  - `src/lib/engine/character.test.ts`: `deriveCharacter()` attribute pipeline (base → final → modifiers), conditional evaluation (intrinsic active, intrinsic false, situational exposed), load/overload mechanics, PM max, end-to-end PoC
  - `src/lib/engine/companions.e2e.test.ts`: Companion equipment granting skill bonuses, bonus stacking (same bonusType does not double)
  - `src/lib/character/buildCharacter.test.ts`: Full character derivation from raw inputs

**Store State Tests:**
- Scope: Zustand store mutations, idempotency, invariants
- Approach: Arrange state, call action, assert final state consistency
- Examples:
  - `src/store/character-store.test.ts`: Revert idempotency (call twice = same result), bonus spell accumulation guards (re-finalize does not double-count)
  - `src/store/creationDraft.test.ts`: Draft state transitions, `materializeCharacter()`, `resetToDraft()` cleanup

**Catalog Consistency Tests:**
- Scope: Data integrity and linkage validation
- Approach: Catalog indexing, forward references, type validation
- Examples:
  - `src/lib/data/powers/catalog.test.ts`: Canonical power IDs exist, category consistency, no duplicates
  - `src/lib/data/classes/catalog-parity.test.ts`: Class catalog structure and grants mapping
  - `src/lib/constants/companions.test.ts`: Companion category/equipSlot correspondence, reference integrity (skill bonus references valid skills)
  - `src/lib/constants/raceGrants.suraggel.test.ts`: Race-specific grants validation
  - `src/lib/constants/spells.traditions.test.ts`: Spell tradition/circle consistency

**Permission and Entitlement Tests:**
- Scope: Access control and feature gates
- Approach: Mock auth state, verify feature availability
- Examples:
  - `src/lib/entitlements.test.ts`: Core book visibility for anonymous/logged-out users, purchased book visibility for authenticated users

**API Integration Tests:**
- Scope: Full HTTP request/response with database (requires .env.test setup)
- Approach: Test database setup, API calls, RLS policy enforcement
- Location: `tests/integration/`
- Examples:
  - `tests/integration/roster.test.ts`: Roster API access control (members see roster, non-members denied)
  - `tests/integration/mesas.rls.test.ts`: RLS policy isolation (user B cannot SELECT user A's mesa)
- Status: Some tests timeout (5s limit); full setup via `npm run db:test:setup` required

**Not Present:**
- React component tests (no Testing Library)
- E2E user flows (no Playwright/Cypress in unit suite; integration tests are API-level only)

## Common Patterns

**Async Testing:**
```typescript
// Async factory using await import
const { entitledBooks, CORE_BOOK } = await import("./entitlements");

// Async test with mocked async functions
it("visitante deslogado vê só o core", async () => {
  expect(await entitledBooks()).toEqual([CORE_BOOK]);
});
```

**Error Testing (Defense Against Invalid Input):**
Functions return sensible defaults or zero values on invalid input; tests verify safe behavior:
```typescript
// From grants.test.ts
it("nunca aplica perLevel negativo abaixo do nível 1", () => {
  expect(scalePerLevel(3, 1, 0)).toBe(3);
});

// From queryResolver.test.ts
it("filtra por maxPrice (item sem preço numérico sempre passa)", () => {
  const out = resolveEntityQuery({ entity: "item", maxPrice: 10 }, cat);
  const ids = out.map((g) => (g as { itemId: string }).itemId);
  expect(ids).toContain("Adaga");           // 5 TO
  expect(ids).toContain("Cão de Caça");     // "—" → 0
  expect(ids).not.toContain("Espada Longa"); // 50 TO
});

// From spellAccess.test.ts — guard against unreachable code
if (choice?.type !== "choice") throw new Error("choice ausente");
```

**Conditional Logic Testing:**
```typescript
// From character.test.ts
// Intrinsic true → applies bonus
const comEscudo = deriveCharacter(input({ grants: [cond], equippedShield: shieldPiece }));
expect(comEscudo.defense - semEscudo.defense).toBe(2);

// Intrinsic false → no bonus
const d = deriveCharacter(input({ grants: [cond], equippedShield: null }));
expect(d.defenseBreakdown.other).toBe(0);

// Situational → exposed, not summed
expect(d.situationalBonuses).toHaveLength(1);
expect(d.defense).toBe(baseDefense);
```

**Union Type Testing (Discriminator-Based):**
```typescript
// From sources.test.ts
const choice = grants.find((g) => g.type === "choice" && g.choiceId === "bardo-escolas");
expect(choice).toBeDefined();
if (choice?.type !== "choice") throw new Error("unreachable");
expect(choice.pick).toBe(3);
```

**Idempotency Testing (Store):**
```typescript
// From character-store.test.ts
S().revertClassAbilities();
const afterFirst = JSON.stringify({
  choices: S().classAbilitiesChoices,
  limit: S().bonusSpellsLimit,
  inv: S().creationInventory,
});
S().revertClassAbilities();
const afterSecond = JSON.stringify({
  choices: S().classAbilitiesChoices,
  limit: S().bonusSpellsLimit,
  inv: S().creationInventory,
});
expect(afterSecond).toBe(afterFirst);
```

**Data Accumulation Testing:**
```typescript
// From character-store.test.ts
// Test that re-applying does not accumulate
S().setClassAbilityChoice("arcanista-caminho", { path: "mago" } as never);
S().finalizeAbilityChoice("arcanista-caminho");
expect(S().bonusSpellsLimit).toBe(1);

// Simulate fragile path: re-execute without revert
const choices = S().classAbilitiesChoices;
useCharacterStore.setState({
  classAbilitiesChoices: {
    ...choices,
    "arcanista-caminho": { ...choices["arcanista-caminho"], isFinalized: false },
  },
});
S().finalizeAbilityChoice("arcanista-caminho");

expect(S().bonusSpellsLimit).toBe(1); // not 2
```

**Catalog Linkage Testing:**
```typescript
// From companions.test.ts
it("todo skillBonus de companion referencia uma perícia real", () => {
  const skillNames = new Set(SKILLS.map((s) => s.name));
  for (const def of Object.values(COMPANIONS)) {
    for (const g of def.grants ?? []) {
      if (g.type === "skillBonus") {
        expect(skillNames.has(g.skill)).toBe(true);
      }
    }
  }
});
```

## Test Coverage by Module

| Module | File | Lines | Focus |
|--------|------|-------|-------|
| Query Resolver | `src/lib/engine/queryResolver.test.ts` | ~80 | Entity queries: item category/price/tags filtering, spell circle/tradition/castingAttr propagation |
| Spell Access | `src/lib/engine/spellAccess.test.ts` | ~80 | Tradition/school/circle matching, class fallback, max circle progression (1-5 by level) |
| Grants (Pure) | `src/lib/engine/grants.test.ts` | 381+ | Attribute stacking, choice resolution, recursive ability expansion, conditional deferral, spell casting, PM scaling, tier calculation |
| Conditions | `src/lib/engine/conditions.test.ts` | ~70 | Armor/shield conditions, size, proficiencies, intrinsic vs situational evaluation |
| Companions E2E | `src/lib/engine/companions.e2e.test.ts` | ~35 | Companion equipment → skill bonus application, bonus stacking (parceiro bonusType) |
| Character Derivation | `src/lib/engine/character.test.ts` | 161+ | Attribute pipeline, conditional evaluation, load/overload mechanics, PM max, end-to-end PoC |
| Claimed Choices | `src/lib/engine/claimedChoices.test.ts` | ~30 | Choice routing (beneficios-suffixed, picker-eligible) |
| Character Builder | `src/lib/character/buildCharacter.test.ts` | ~60 | Full character creation from race/class selections |
| Creation Flow | `src/lib/character/creationFlow.test.ts` | ~30 | Step status tracking, revert logic |
| Calculator | `src/lib/utils/character-calculator.test.ts` | 188+ | Modifiers (T20 formula), armor class, HP progression, proficiency bonus, equipment bonuses |
| Store | `src/store/character-store.test.ts` | 176+ | State revert idempotency, bonus accumulation guards, skill toggle invariants |
| Creation Draft | `src/store/creationDraft.test.ts` | ~45 | Draft state mutations, character materialization, cleanup |
| Powers Catalog | `src/lib/data/powers/catalog.test.ts` | ~25 | Canonical ID existence, category consistency, no duplicates |
| Classes Catalog | `src/lib/data/classes/catalog-parity.test.ts` | ~28 | Class grants and ability linkage |
| Companions Catalog | `src/lib/constants/companions.test.ts` | ~30 | Category/equipSlot correspondence, skill reference integrity |
| Entitlements | `src/lib/entitlements.test.ts` | ~35 | Access control (core book, purchased books by user) |
| UI Utilities | `src/lib/ui/choiceSearch.test.ts`, `src/lib/ui/originBenefitFlow.test.ts`, `src/lib/ui/pickerOptions.test.ts` | ~100 | Search normalization, filter logic, origin benefit flow |
| Theme | `src/lib/theme.test.ts` | ~20 | Theme resolution and toggle |
| RLS Policies | `tests/integration/mesas.rls.test.ts` | — | Mesa isolation between users (RLS enforcement) |
| API Access | `tests/integration/roster.test.ts` | — | Roster API access control |

**Coverage Gaps:**
- React component rendering — no Testing Library
- API route handlers — no HTTP client tests
- Prisma database calls (unit-level) — integration tests only
- E2E user flows — no Playwright/Cypress

---

*Testing analysis: 2026-07-26*
