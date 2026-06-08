# Testing Patterns

**Analysis Date:** 2026-06-08

## Test Framework

**Runner:**
- Vitest ^4.1.8
- Config: Default (no `vitest.config.ts` file — uses Vitest defaults)

**Assertion Library:**
- Native Vitest matchers (expect API)

**Run Commands:**
```bash
npm test              # Run all tests (vitest run)
npm run test:watch   # Watch mode (vitest)
npm run test:coverage # Coverage report (vitest run --coverage)
```

## Test File Organization

**Location:**
- Colocated with source — test file lives in same directory as implementation

**Naming:**
- `*.test.ts` for all test files

**Structure:**
```
src/lib/engine/
├── grants.ts           # Implementation
├── grants.test.ts      # Tests
├── conditions.ts
├── conditions.test.ts
├── inventory.ts
├── inventory.test.ts
├── character.ts
└── character.test.ts

src/lib/utils/
├── character-calculator.ts
└── character-calculator.test.ts

src/store/
├── character-store.ts
└── character-store.test.ts
```

## Test Structure

**Suite Organization:**

```typescript
import { describe, it, expect, beforeEach } from "vitest";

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
- `it()` describes individual behavior assertions
- `beforeEach()` used for state reset (e.g., `beforeEach(() => { S().clearCharacter(); })`)
- Context/test data built via factory functions, not external fixtures

## Mocking

**Framework:** None — manual factory functions for test data

**Patterns:**

Zustand store tests use direct state manipulation:
```typescript
import { useCharacterStore } from "./character-store";

const S = () => useCharacterStore.getState();

beforeEach(() => {
  S().clearCharacter(); // Reset to clean state
});

// In test:
useCharacterStore.setState({
  bonusSpellsLimit: 1,
  creationInventory: [fakeItem("arcana-grimorio")],
});
expect(S().bonusSpellsLimit).toBe(1);
```

Factory functions for mock objects (no external factory library):
```typescript
function mockRace(over: Partial<Race> = {}): Race {
  return { id: "r", name: "Humano", strBonus: 0, dexBonus: 0, ... } as unknown as Race;
}

function mockCharacter(over: Partial<Character> = {}): Character {
  return { id: "c", name: "Teste", baseStr: 10, ..., ...over } as unknown as Character;
}
```

Engine function tests use context factories:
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

**What NOT to Mock:**
- Pure function inputs/outputs — use real data structures
- Catalog data — use actual `CREATION_ITEMS` and other constants from implementation
- No database mocking (no Prisma tests present)
- No API mocking (no E2E tests present)

## Fixtures and Factories

**Test Data:**

Context factory (used in `src/lib/engine/grants.test.ts`):
```typescript
const ctx = (over: Partial<ResolveContext> = {}): ResolveContext => ({
  level: 1,
  ...over,
});

// Usage:
const r = resolveGrants(grants, ctx({ level: 5 }));
```

Object factories (e.g., `src/lib/utils/character-calculator.test.ts`):
```typescript
function mockRace(over: Partial<Race> = {}): Race {
  return { id: "r", name: "Humano", strBonus: 0, dexBonus: 0, ... } as unknown as Race;
}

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
    race: mockRace(),
    classes: [],
    inventory: [],
    ...over,
  } as unknown as Character;
}
```

Store helper factory (e.g., `src/store/character-store.test.ts`):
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
  - `src/lib/engine/grants.test.ts`: `resolveGrants()`, `mergeResolved()`, attribute stacking, tier calculation, spell progression
  - `src/lib/utils/character-calculator.test.ts`: `getModifier()`, `calculateArmorClass()`, `calculateMaxHp()`, proficiency bonus
  - `src/lib/engine/conditions.test.ts`: `evalCondition()`, `isSituationalCondition()`, armor/shield conditions

**Integration Tests (Pure Logic):**
- Scope: Multi-step engine pipelines with combined inputs
- Approach: Full context/input object, derived output verification
- Examples:
  - `src/lib/engine/character.test.ts`: `deriveCharacter()` attribute pipeline (base → final → modifiers)
  - `src/lib/engine/character.test.ts`: Conditional grant evaluation (intrinsic shield bonus, situational vs-type, resistance stacking)
  - `src/lib/engine/character.test.ts`: `derivePoC()` end-to-end proof-of-concept (dwarf + acolyte + wizard path)

**Store State Tests:**
- Scope: Zustand store mutations, idempotency, invariants
- Approach: Arrange state, call action, assert final state consistency
- Examples:
  - `src/store/character-store.test.ts`: `revertClassAbilities()` idempotency (call twice = same result)
  - `src/store/character-store.test.ts`: Bonus spell accumulation guards (re-finalize does not double-count)
  - `src/store/character-store.test.ts`: Skill toggle invariants (promoting skill from INT choice to class skill clears INT slot)
  - `src/store/character-store.test.ts`: Item cleanup on revert (no orphaned arcane items)

**Not Present:**
- E2E tests (no Playwright/Cypress)
- API integration tests (no route mocking)
- React component tests (no Testing Library)
- Database integration tests

## Common Patterns

**Async Testing:**
Not used (no async operations in tested functions).

**Error Testing:**
Functions return sensible defaults or zero values on invalid input:
```typescript
// From grants.test.ts
it("nunca aplica perLevel negativo abaixo do nível 1", () => {
  expect(scalePerLevel(3, 1, 0)).toBe(3);
});

// From character-calculator.test.ts
it("nunca retorna negativo (mod muito baixo)", () => {
  expect(maxPM([{ pmPerLevel: 0, level: 1 }], -3)).toBe(0);
});

// From inventory.test.ts
it("retorna null para id desconhecido / moeda (ex.: '15 TO')", () => {
  expect(resolveGrantItemDef("15 TO")).toBeNull();
  expect(resolveGrantItemDef("id-que-nao-existe")).toBeNull();
});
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

**Idempotency Testing (Store):**
```typescript
// From character-store.test.ts
S().revertClassAbilities();
const afterFirst = JSON.stringify({
  choices: S().classAbilitiesChoices,
  limit: S().bonusSpellsLimit,
  inv: S().creationInventory,
  equip: S().equippedItems,
});
S().revertClassAbilities();
const afterSecond = JSON.stringify({
  choices: S().classAbilitiesChoices,
  limit: S().bonusSpellsLimit,
  inv: S().creationInventory,
  equip: S().equippedItems,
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

## Test Coverage by Module

| Module | File | Coverage | Focus |
|--------|------|----------|-------|
| Grant Engine | `src/lib/engine/grants.test.ts` (381 lines) | Attribute stacking, choice resolution, recursive ability expansion, conditional deferral, spell casting, PM scaling | Closes High-priority gaps: grant stacking, choice collision, conditional adiamento, ability recursion guards |
| Conditions | `src/lib/engine/conditions.test.ts` (67 lines) | Armor/shield conditions, size, proficiencies, intrinsic vs situational evaluation | Vocabulary validation, type-vs recognition |
| Inventory | `src/lib/engine/inventory.test.ts` (66 lines) | Item resolution from grants, creation list expansion, deduplication by instanceId | Handles grimoire and arcane focus catalogs, filters unresolved currency |
| Character Derivation | `src/lib/engine/character.test.ts` (161 lines) | Attribute pipeline, conditional evaluation (intrinsic active, intrinsic false, situational exposed), load/overload mechanics, PM max, end-to-end PoC | Closes High-priority gap: "Character Derivation Pipeline Untested" |
| Calculator | `src/lib/utils/character-calculator.test.ts` (188 lines) | Modifiers (T20 formula), armor class, HP progression, proficiency bonus, equipment bonuses, integrated stats | Comprehensive D&D/Tormenta20 mechanics coverage |
| Store | `src/store/character-store.test.ts` (176 lines) | Revert idempotency, bonus accumulation guards, skill toggle invariants, arcane path effects, origin/devotion cleanup | Closes High-priority gap: "State Reversion Idempotency" |

**Gaps:**
- API routes (`src/app/api/*`) — not tested
- React components — not tested
- Prisma database calls — not tested
- E2E user flows — not tested

---

*Testing analysis: 2026-06-08*
