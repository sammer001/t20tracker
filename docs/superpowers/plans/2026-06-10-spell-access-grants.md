# Spell Access Grants (Fatia 1.5) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Spell-list access becomes a Grant — Bardo (3 locked arcane schools), Druida (3 locked schools, arcane+divine), Clérigo (all divine), Arcanista (all arcane) — with the spellbook UI filtering by derived rules instead of showing the whole catalog.

**Architecture:** New `spellAccess` member in the `Grant` union + a `spellAccessRules` bucket in the resolver (`ResolvedGrants`). The 3-school pick is a standard `choice` node resolved through the existing `resolvedChoices` machinery (this slice is its **first live UI consumer** — `store.resolveChoice` exists but was never called from a component). Live source of class grants stays `classGrants` (sources.ts) fed by `CLASS_ABILITIES` constants, exactly like the Caminho do Arcanista precedent; the new-style catalog (`src/lib/data/classes/`) is updated as a mirror for the future cutover. Spells get a required `tradition` field, drafted by Claude and reviewed by the user against the Livro Básico.

**Tech Stack:** TypeScript (tsc must stay at **0 errors**), Vitest 4 (colocated `*.test.ts`, PT descriptions, factory style), Zustand + Immer store, Next.js 16 App Router.

**Source spec:** `docs/superpowers/specs/2026-06-10-spell-access-grants-design.md`

---

## Verified integration facts (read before starting)

These were verified in the live code; the plan depends on them:

1. `maxCircle(level)` **already exists** in `src/lib/engine/grants.ts:351` with exactly the spec's formula (1º@1, 2º@5, 3º@9, 4º@13, 5º@17). **Reuse it — do not create a duplicate.**
2. `resolveGrants` has an **exhaustive switch** (`const _exhaustive: never = g` at `grants.ts:278`). Adding a union member without a new `case` breaks tsc — that's by design.
3. `DerivedCharacter` already exposes `resolved: ResolvedGrants` — components reach the new rules via `useDerivedCharacter().resolved.spellAccessRules`. **No `DerivedCharacter` interface change needed.**
4. `store.resolveChoice(choiceId, grants)` exists (`character-store.ts:538`) but **no component calls it yet**. The schools card will be the first. `revertClassAbilities` currently deletes only `resolvedChoices["arcanista-caminho"]` — it must also delete the two new ids.
5. `CLASS_ABILITIES` already has empty slots `bardo: []` and `druida: []` (`classAbilities.ts:87,91`). `classGrants` (sources.ts:59) builds grants from these entries — the `arcane-path` branch is the precedent for the new `spell-schools` branch.
6. `FinalizedSummary` already renders `string[]` data via `formatList` (pt-BR "A, B e C") — the sealed summary of chosen schools needs **zero changes**.
7. `AbilityChoiceData` already includes `string[]` — schools fit without type changes to the store.
8. `SpellbookSelection.tsx` already filters by `maxAllowedCircle` + UI school chips (`ALL_SCHOOLS`, `SCHOOL_COLORS`) and computes `budget = getSpellBudget(name) + bonusSpellsLimit`. `CLASS_SPELL_BUDGET` already contains all four casters (Arcanista 3, Bardo 2, Clérigo 3, Druida 2) — **no budget change**.
9. Known data quirk (observe, do NOT fix in this slice): two spells share `id: "teia"` (circle 1 and circle 2 Convocação). Tag both entries; note it in the review doc.
10. Expected behavior change to communicate: after tradition tagging, the **Clérigo's learnable list shrinks a lot** (the current catalog is arcane-heavy; few divine spells exist yet). That is rules-correct; filling divine content is future work.

---

## File map

**Create:**
- `src/lib/engine/spellAccess.ts` — `SpellAccessRule`, `canLearnSpell`, `shouldFallbackToFullList`
- `src/lib/engine/spellAccess.test.ts` — rule-matching + circle + fallback tests
- `src/lib/engine/sources.test.ts` — `classGrants` emission tests (new file; sources had none)
- `src/lib/constants/spells.traditions.test.ts` — sanity: every spell tagged
- `src/lib/data/classes/bardo.ts`, `src/lib/data/classes/druida.ts` — catalog mirrors
- `docs/spell-traditions-review.md` — the tagging review table for the user

**Modify:**
- `src/types/grants.ts` — `spellAccess` union member + `SpellTradition`
- `src/lib/engine/grants.ts` — `ResolvedGrants.spellAccessRules` + `emptyResolved` + switch case + `mergeResolved`
- `src/lib/engine/grants.test.ts` — resolver cases for spellAccess
- `src/lib/constants/spells.ts` — `SpellDef.tradition` (required) + tag all entries
- `src/lib/constants/classAbilities.ts` — `"spell-schools"` choice type, `spellTraditions`/`schoolPick` fields, bardo/druida entries, `CLASS_SPELL_TRADITIONS`
- `src/lib/engine/sources.ts` — `classGrants`: spell-schools branch + direct-tradition emission
- `src/store/character-store.ts` — `revertClassAbilities` clears the new resolved ids
- `src/store/character-store.test.ts` — revert clears school choices
- `src/lib/data/classes/clerigo.ts`, `arcanista.ts` — mirror `spellAccess` grants
- `src/lib/data/classes/index.ts` — register BARDO/DRUIDA
- `src/components/character-sheet/ClassAbilitiesManager.tsx` — `SpellSchoolsChoice` card + dispatch
- `src/components/character-sheet/SpellbookSelection.tsx` — filter by derived rules + badge + guard + fallback

---

## Task 0: Feature branch

- [ ] **Step 1: Create the branch**

```bash
git checkout -b feat/spell-access-grants
```
Expected: `Switched to a new branch 'feat/spell-access-grants'`. All commits below land here.

---

## Task 1: `spellAccess` no contrato + bucket no resolvedor (TDD)

**Files:**
- Modify: `src/types/grants.ts`
- Modify: `src/lib/engine/grants.ts`
- Test: `src/lib/engine/grants.test.ts`

- [ ] **Step 1: Write the failing resolver tests**

Append to `src/lib/engine/grants.test.ts` (inside the file, after the existing describes — imports at top of file already include `resolveGrants`, `mergeResolved`; extend the import if `Grant` type is needed):

```ts
describe("spellAccess (acesso a listas de magia)", () => {
  it("coleta regras diretas de spellAccess", () => {
    const r = resolveGrants(
      [{ type: "spellAccess", traditions: ["divina"] }],
      ctx()
    );
    expect(r.spellAccessRules).toEqual([{ traditions: ["divina"], schools: undefined }]);
  });

  it("coleta regras vindas de um choice resolvido (escolas do Bardo)", () => {
    const choice: Grant = {
      type: "choice",
      choiceId: "bardo-escolas",
      pick: 3,
      options: [
        { type: "spellAccess", traditions: ["arcana"], schools: ["Abjuração"] },
        { type: "spellAccess", traditions: ["arcana"], schools: ["Evocação"] },
        { type: "spellAccess", traditions: ["arcana"], schools: ["Ilusão"] },
        { type: "spellAccess", traditions: ["arcana"], schools: ["Necromancia"] },
      ],
    };
    const r = resolveGrants([choice], ctx({
      resolvedChoices: {
        "bardo-escolas": [
          { type: "spellAccess", traditions: ["arcana"], schools: ["Evocação"] },
          { type: "spellAccess", traditions: ["arcana"], schools: ["Ilusão"] },
          { type: "spellAccess", traditions: ["arcana"], schools: ["Necromancia"] },
        ],
      },
    }));
    expect(r.spellAccessRules).toHaveLength(3);
    expect(r.spellAccessRules.map((x) => x.schools?.[0])).toEqual(
      ["Evocação", "Ilusão", "Necromancia"]
    );
    expect(r.pendingChoices).toHaveLength(0); // 3 de 3 escolhidas
  });

  it("mergeResolved concatena spellAccessRules de várias fontes", () => {
    const a = resolveGrants([{ type: "spellAccess", traditions: ["arcana"] }], ctx());
    const b = resolveGrants([{ type: "spellAccess", traditions: ["divina"], schools: ["Evocação"] }], ctx());
    const m = mergeResolved([a, b]);
    expect(m.spellAccessRules).toHaveLength(2);
  });
});
```

(`ctx` is the existing context factory at the top of `grants.test.ts`: `const ctx = (over = {}) => ({ level: 1, ...over })`. If the test file imports `Grant` as a type already, reuse; otherwise add `import type { Grant } from "../../types/grants";`.)

- [ ] **Step 2: Run to verify it fails**

Run: `npm test -- src/lib/engine/grants`
Expected: FAIL — TS error (no `spellAccess` in the Grant union / no `spellAccessRules` on ResolvedGrants).

- [ ] **Step 3: Add the union member to `src/types/grants.ts`**

Add the type alias near the top (after `WeaponCategory`, line ~25):

```ts
// Tradição de conjuração (lado do CONJURADOR). O lado da MAGIA usa
// "arcana" | "divina" | "ambas" (ver SpellDef.tradition em constants/spells).
export type SpellTradition = "arcana" | "divina";
```

Add the union member inside `export type Grant =` (after the `spell` member, line ~54):

```ts
  // Acesso a uma LISTA de magias (≠ 'spell', que concede magia específica/slots).
  // schools ausente = todas as escolas. Vários spellAccess se SOMAM (união).
  // A escolha "3 escolas" do Bardo/Druida é um nó 'choice' cujas options são
  // spellAccess de uma escola cada — a trava vem do isFinalized existente.
  | { type: "spellAccess"; traditions: SpellTradition[]; schools?: string[] }
```

(Use `string[]` for schools here to keep `types/grants.ts` free of a dependency on `constants/spells`; the engine module narrows it.)

- [ ] **Step 4: Add the bucket to `src/lib/engine/grants.ts`**

Add `SpellTradition` to the existing `import type {...} from "../../types/grants"` at the top, then in `ResolvedGrants` (after `pmCostReductions`, line ~43):

```ts
  // Regras de acesso a listas de magia (tradição × escolas) — ver engine/spellAccess.ts.
  spellAccessRules: { traditions: SpellTradition[]; schools?: string[] }[];
```

In `emptyResolved()` (line ~80):

```ts
    spellAccessRules: [],
```

In the `apply` switch (after `case "pmCostReduction"`, line ~226):

```ts
      case "spellAccess":
        out.spellAccessRules.push({ traditions: g.traditions, schools: g.schools });
        break;
```

In `mergeResolved` (after `pmCostReductions`, line ~336):

```ts
    out.spellAccessRules.push(...p.spellAccessRules);
```

- [ ] **Step 5: Run to verify it passes**

Run: `npm test -- src/lib/engine/grants`
Expected: PASS (new describe 3/3; all pre-existing grants tests still green).

- [ ] **Step 6: Type-check + commit**

```bash
npx tsc --noEmit   # expected: 0 errors
git add src/types/grants.ts src/lib/engine/grants.ts src/lib/engine/grants.test.ts
git commit -m "feat(engine): spellAccess grant + spellAccessRules no resolvedor"
```

---

## Task 2: Módulo `spellAccess` — canLearnSpell (TDD)

**Files:**
- Create: `src/lib/engine/spellAccess.ts`
- Test: `src/lib/engine/spellAccess.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `src/lib/engine/spellAccess.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { canLearnSpell, shouldFallbackToFullList, type SpellAccessRule } from "./spellAccess";
import { maxCircle } from "./grants";

// Magia mínima estrutural (não precisa de SpellDef completo).
const spell = (over: Partial<{ school: string; circle: number; tradition: "arcana" | "divina" | "ambas" }> = {}) => ({
  school: "Evocação",
  circle: 1,
  tradition: "arcana" as const,
  ...over,
});

const rule = (over: Partial<SpellAccessRule> = {}): SpellAccessRule => ({
  traditions: ["arcana"],
  ...over,
});

describe("maxCircle (fronteiras da progressão — função existente)", () => {
  it("1º círculo nos níveis 1–4", () => {
    expect(maxCircle(1)).toBe(1);
    expect(maxCircle(4)).toBe(1);
  });
  it("2º no 5–8, 3º no 9, 4º no 13, 5º no 17–20", () => {
    expect(maxCircle(5)).toBe(2);
    expect(maxCircle(8)).toBe(2);
    expect(maxCircle(9)).toBe(3);
    expect(maxCircle(13)).toBe(4);
    expect(maxCircle(17)).toBe(5);
    expect(maxCircle(20)).toBe(5);
  });
});

describe("canLearnSpell — matriz tradição × escola × círculo", () => {
  it("regra arcana aceita magia arcana e recusa divina", () => {
    expect(canLearnSpell(spell({ tradition: "arcana" }), [rule()], 1)).toBe(true);
    expect(canLearnSpell(spell({ tradition: "divina" }), [rule()], 1)).toBe(false);
  });

  it('"ambas" na magia casa com qualquer tradição da regra', () => {
    expect(canLearnSpell(spell({ tradition: "ambas" }), [rule({ traditions: ["arcana"] })], 1)).toBe(true);
    expect(canLearnSpell(spell({ tradition: "ambas" }), [rule({ traditions: ["divina"] })], 1)).toBe(true);
  });

  it("regra com schools restringe à escola; sem schools libera todas", () => {
    const soEvocacao = rule({ schools: ["Evocação"] });
    expect(canLearnSpell(spell({ school: "Evocação" }), [soEvocacao], 1)).toBe(true);
    expect(canLearnSpell(spell({ school: "Ilusão" }), [soEvocacao], 1)).toBe(false);
    expect(canLearnSpell(spell({ school: "Ilusão" }), [rule()], 1)).toBe(true);
  });

  it("círculo acima do permitido pelo nível é recusado", () => {
    expect(canLearnSpell(spell({ circle: 2 }), [rule()], 1)).toBe(false);
    expect(canLearnSpell(spell({ circle: 2 }), [rule()], 5)).toBe(true);
  });

  it("UNIÃO de regras: alguma casar basta (Druida: 3 escolas, 2 tradições)", () => {
    const druida: SpellAccessRule[] = [
      { traditions: ["arcana", "divina"], schools: ["Evocação"] },
      { traditions: ["arcana", "divina"], schools: ["Ilusão"] },
      { traditions: ["arcana", "divina"], schools: ["Necromancia"] },
    ];
    expect(canLearnSpell(spell({ tradition: "divina", school: "Ilusão" }), druida, 1)).toBe(true);
    expect(canLearnSpell(spell({ tradition: "arcana", school: "Abjuração" }), druida, 1)).toBe(false);
  });

  it("sem regras: nada é aprendível (o fallback é decisão da UI)", () => {
    expect(canLearnSpell(spell(), [], 1)).toBe(false);
  });
});

describe("shouldFallbackToFullList — compat com classes não migradas", () => {
  it("conjurador (budget>0) sem regras → fallback", () => {
    expect(shouldFallbackToFullList([], true)).toBe(true);
  });
  it("com regras, ou não-conjurador → sem fallback", () => {
    expect(shouldFallbackToFullList([rule()], true)).toBe(false);
    expect(shouldFallbackToFullList([], false)).toBe(false);
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test -- src/lib/engine/spellAccess`
Expected: FAIL with "Cannot find module './spellAccess'".

- [ ] **Step 3: Implement `src/lib/engine/spellAccess.ts`**

```ts
// ============================================================
// ACESSO A LISTAS DE MAGIA — regras derivadas dos grants 'spellAccess'
// ============================================================
//
// Uma regra = { traditions, schools? }. A lista de regras do personagem é a
// UNIÃO de todos os grants 'spellAccess' (diretos + escolhidos via 'choice').
// Uma magia é aprendível se ALGUMA regra casa (tradição ∧ escola) e o círculo
// cabe no nível (maxCircle — fonte única da progressão, em ./grants).

import type { SpellTradition } from "../../types/grants";
import { maxCircle } from "./grants";

export interface SpellAccessRule {
  traditions: SpellTradition[];
  schools?: string[];
}

// Lado da MAGIA: "ambas" casa com qualquer tradição do conjurador.
export interface SpellLike {
  school: string;
  circle: number;
  tradition: "arcana" | "divina" | "ambas";
}

function traditionMatches(spell: SpellLike, rule: SpellAccessRule): boolean {
  if (spell.tradition === "ambas") return rule.traditions.length > 0;
  return rule.traditions.includes(spell.tradition);
}

function schoolMatches(spell: SpellLike, rule: SpellAccessRule): boolean {
  if (!rule.schools || rule.schools.length === 0) return true;
  return rule.schools.includes(spell.school);
}

export function canLearnSpell(
  spell: SpellLike,
  rules: SpellAccessRule[],
  level: number
): boolean {
  if (spell.circle > maxCircle(level)) return false;
  return rules.some((r) => traditionMatches(spell, r) && schoolMatches(spell, r));
}

// Degradação graciosa: conjurador (budget>0) de classe ainda NÃO migrada
// (zero regras) mantém o comportamento antigo (lista inteira). A UI decide
// e loga um console.warn — ver SpellbookSelection.
export function shouldFallbackToFullList(
  rules: SpellAccessRule[],
  isCaster: boolean
): boolean {
  return isCaster && rules.length === 0;
}
```

- [ ] **Step 4: Run to verify it passes**

Run: `npm test -- src/lib/engine/spellAccess`
Expected: PASS (todas).

- [ ] **Step 5: Type-check + commit**

```bash
npx tsc --noEmit   # 0 errors
git add src/lib/engine/spellAccess.ts src/lib/engine/spellAccess.test.ts
git commit -m "feat(engine): canLearnSpell + fallback de compatibilidade (spellAccess)"
```

---

## Task 3: Tradição no catálogo de magias (dados + sanidade + doc de revisão)

**Files:**
- Modify: `src/lib/constants/spells.ts`
- Test: `src/lib/constants/spells.traditions.test.ts` (create)
- Create: `docs/spell-traditions-review.md`

- [ ] **Step 1: Write the failing sanity test**

Create `src/lib/constants/spells.traditions.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { SPELLS } from "./spells";

describe("catálogo de magias — etiqueta de tradição", () => {
  it("toda magia tem tradition válida (arcana | divina | ambas)", () => {
    const valid = new Set(["arcana", "divina", "ambas"]);
    const missing = SPELLS.filter((s) => !valid.has((s as { tradition?: string }).tradition ?? ""));
    expect(missing.map((s) => s.id)).toEqual([]);
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test -- src/lib/constants/spells.traditions`
Expected: FAIL — the `missing` list contains every spell id (no `tradition` yet).

- [ ] **Step 3: Add the field to `SpellDef`**

In `src/lib/constants/spells.ts`, inside `export interface SpellDef` (after `school`, line ~138):

```ts
  // Tradição da magia no Livro Básico. "ambas" = consta nas duas listas.
  // Lado do conjurador usa SpellTradition (types/grants) — "ambas" casa com qualquer.
  tradition: "arcana" | "divina" | "ambas";
```

Also export the type alias for the UI badge:

```ts
export type SpellTraditionTag = SpellDef["tradition"];
```

- [ ] **Step 4: Tag EVERY spell per this draft table**

Add `tradition: "<valor>",` right below the `school:` line of each entry. Entries flagged `⚠` ALSO get the comment `// REVISAR(livro): tradição a confirmar` on the same line. Apply exactly:

| id | name | circle | school | tradition | confiança |
|---|---|---|---|---|---|
| armadura-arcana | Armadura Arcana | 1 | Abjuração | arcana | alta |
| alarme | Alarme | 1 | Abjuração | arcana | ⚠ média |
| resistencia-energia | Resistência a Energia | 1 | Abjuração | ambas | ⚠ média |
| tranca-arcana | Tranca Arcana | 1 | Abjuração | arcana | alta |
| aviso | Aviso | 1 | Adivinhação | divina | ⚠ média |
| compreensao | Compreensão | 1 | Adivinhação | ambas | ⚠ média |
| concentracao-combate | Concentração de Combate | 1 | Adivinhação | divina | ⚠ média |
| visao-mistica | Visão Mística | 1 | Adivinhação | ambas | ⚠ média |
| conjurar-monstro | Conjurar Monstro | 1 | Convocação | arcana | alta |
| area-escorregadia | Área Escorregadia | 1 | Convocação | arcana | média |
| nevoa | Névoa | 1 | Convocação | arcana | ⚠ média |
| teia | Teia | 1 | Convocação | arcana | alta |
| sono | Sono | 1 | Encantamento | arcana | alta |
| adaga-mental | Adaga Mental | 1 | Encantamento | arcana | média |
| enfeiticar | Enfeitiçar | 1 | Encantamento | arcana | alta |
| hipnotismo | Hipnotismo | 1 | Encantamento | arcana | ⚠ média |
| explosao-chamas | Explosão de Chamas | 1 | Evocação | arcana | alta |
| luz | Luz | 1 | Evocação | ambas | alta |
| seta-infalivel | Seta Infalível de Talude | 1 | Evocação | arcana | alta |
| toque-chocante | Toque Chocante | 1 | Evocação | arcana | alta |
| criar-ilusao | Criar Ilusão | 1 | Ilusão | arcana | alta |
| disfarce-ilusorio | Disfarce Ilusório | 1 | Ilusão | arcana | média |
| imagem-espelhada | Imagem Espelhada | 1 | Ilusão | arcana | média |
| leque-cromatico | Leque Cromático | 1 | Ilusão | arcana | média |
| amedrontar | Amedrontar | 1 | Necromancia | arcana | ⚠ média |
| escuridao | Escuridão | 1 | Necromancia | ambas | ⚠ média |
| raio-enfraquecimento | Raio do Enfraquecimento | 1 | Necromancia | arcana | média |
| vitalidade-fantasma | Vitalidade Fantasma | 1 | Necromancia | arcana | ⚠ média |
| arma-magica | Arma Mágica | 1 | Transmutação | ambas | ⚠ média |
| primor-atletico | Primor Atlético | 1 | Transmutação | ambas | ⚠ média |
| queda-suave | Queda Suave | 1 | Transmutação | arcana | média |
| transmutar-objetos | Transmutar Objetos | 1 | Transmutação | arcana | média |
| resistencia-elementos | Resistência a Elementos | 2 | Abjuração | ambas | ⚠ média |
| teia (2º) | Teia | 2 | Convocação | arcana | alta |
| sugestao | Sugestão | 2 | Encantamento | arcana | alta |
| invisibilidade | Invisibilidade | 2 | Ilusão | arcana | alta |
| silencio | Silêncio | 2 | Ilusão | ambas | ⚠ média |
| drenagem-de-energia | Drenagem de Energia | 2 | Necromancia | arcana | média |
| levitar | Levitar | 2 | Transmutação | arcana | média |
| bola-de-fogo | Bola de Fogo | 3 | Evocação | arcana | alta |
| relampago | Relâmpago | 3 | Evocação | arcana | alta |
| animacao-de-mortos | Animação de Mortos | 3 | Necromancia | ambas | ⚠ média |
| voo | Voo | 3 | Transmutação | arcana | alta |
| muro-de-fogo | Muro de Fogo | 4 | Evocação | arcana | ⚠ média |
| fantasma-devorador | Fantasma Devorador | 4 | Necromancia | arcana | média |
| meteorito | Chuva de Meteoros | 5 | Evocação | arcana | alta |
| parar-o-tempo | Parar o Tempo | 5 | Transmutação | arcana | alta |

(If the file contains entries beyond this table — e.g. circle-0 truques added later — tag them with your best judgment and add them to the review doc with `⚠`. The sanity test guarantees nothing is missed.)

- [ ] **Step 5: Write the review doc for the user**

Create `docs/spell-traditions-review.md` with: a 1-paragraph intro (what to review and why), the FULL table above (all rows, including the high-confidence ones), the note about the duplicate `teia` id, and the note that the Clérigo list will visibly shrink until divine content is added. End with: "Corrija qualquer linha respondendo com `id → tradição` e a fatia é ajustada antes do merge."

- [ ] **Step 6: Run tests**

Run: `npm test -- src/lib/constants/spells.traditions`
Expected: PASS. Also run `npm test` (full unit suite) — the added required field must not break any existing test (spells are consumed by id/school/circle elsewhere; the new field is additive).

- [ ] **Step 7: Type-check + commit**

```bash
npx tsc --noEmit   # 0 errors — TS força tradition em TODA entrada (campo obrigatório)
git add src/lib/constants/spells.ts src/lib/constants/spells.traditions.test.ts docs/spell-traditions-review.md
git commit -m "feat(data): tradição (arcana/divina/ambas) em todo o catálogo de magias"
```

---

## Task 4: Fonte viva — classAbilities + classGrants + store (TDD)

**Files:**
- Modify: `src/lib/constants/classAbilities.ts`
- Modify: `src/lib/engine/sources.ts`
- Modify: `src/store/character-store.ts`
- Test: `src/lib/engine/sources.test.ts` (create), `src/store/character-store.test.ts` (append)

- [ ] **Step 1: Write the failing sources tests**

Create `src/lib/engine/sources.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { classGrants } from "./sources";
import type { Class } from "../../types/index";

// Classe mínima estrutural (mesmo padrão de factories do projeto).
function mockClass(name: string): Class {
  return {
    id: "c",
    name,
    description: "",
    hitDie: "d8",
    primaryAttribute: "cha",
    proficiencies: [],
    levelFeatures: {},
    initialHp: 12, hpPerLevel: 3, initialMana: 3, manaPerLevel: 3,
    fixedSkills: [], classSkills: [], flexibleSkillChoices: 0, initialEquipment: [],
    supplementSource: "Livro Básico",
    isCaster: true,
  } as unknown as Class;
}

describe("classGrants — spellAccess", () => {
  it("Bardo emite um choice de 3 escolas com options spellAccess arcanas", () => {
    const grants = classGrants(mockClass("Bardo"));
    const choice = grants.find((g) => g.type === "choice" && g.choiceId === "bardo-escolas");
    expect(choice).toBeDefined();
    if (choice?.type !== "choice") throw new Error("unreachable");
    expect(choice.pick).toBe(3);
    expect(choice.options).toHaveLength(8); // ALL_SCHOOLS
    expect(choice.options.every(
      (o) => o.type === "spellAccess" && o.traditions.length === 1 && o.traditions[0] === "arcana"
    )).toBe(true);
  });

  it("Druida emite o choice com traditions arcana+divina", () => {
    const grants = classGrants(mockClass("Druida"));
    const choice = grants.find((g) => g.type === "choice" && g.choiceId === "druida-escolas");
    if (choice?.type !== "choice") throw new Error("choice ausente");
    expect(choice.options.every(
      (o) => o.type === "spellAccess" &&
        o.traditions.includes("arcana") && o.traditions.includes("divina")
    )).toBe(true);
  });

  it("Clérigo emite spellAccess divina direto (todas as escolas)", () => {
    const grants = classGrants(mockClass("Clérigo"));
    const acc = grants.find((g) => g.type === "spellAccess");
    expect(acc).toEqual({ type: "spellAccess", traditions: ["divina"] });
  });

  it("Arcanista emite spellAccess arcana direto", () => {
    const grants = classGrants(mockClass("Arcanista"));
    const acc = grants.find((g) => g.type === "spellAccess");
    expect(acc).toEqual({ type: "spellAccess", traditions: ["arcana"] });
  });

  it("classe não-conjuradora não emite spellAccess", () => {
    const grants = classGrants(mockClass("Guerreiro"));
    expect(grants.some((g) => g.type === "spellAccess")).toBe(false);
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test -- src/lib/engine/sources`
Expected: FAIL (no choice "bardo-escolas", no direct spellAccess).

- [ ] **Step 3: Update `src/lib/constants/classAbilities.ts`**

3a. Extend the choice type (line 13):

```ts
export type AbilityChoiceType = "text" | "skills" | "arcane-path" | "spell-schools";
```

3b. Extend the `Ability` interface (after `maxSkillChoices`, line ~57):

```ts
  // Para choiceType "spell-schools": tradições concedidas e nº de escolas.
  spellTraditions?: import("../../types/grants").SpellTradition[];
  schoolPick?: number;
```

(Prefer a named type import at the top: `import type { SpellTradition } from "../../types/grants";` and use `SpellTradition[]`.)

3c. Fill the `bardo` and `druida` slots (replace the empty arrays at lines 87 and 91):

```ts
  bardo: [
    {
      id: "bardo-escolas",
      name: "Magias",
      description:
        "Escolha três escolas de magia. Uma vez feita, essa escolha não pode ser mudada. Você pode lançar magias arcanas de 1º círculo que pertençam a essas escolas. À medida que sobe de nível, pode lançar magias de círculos maiores.",
      hasChoices: true,
      choiceType: "spell-schools",
      schoolPick: 3,
      spellTraditions: ["arcana"],
    },
  ],
```

```ts
  druida: [
    {
      id: "druida-escolas",
      name: "Magias",
      description:
        "Escolha três escolas de magia. Uma vez feita, essa escolha não pode ser mudada. Você pode lançar magias arcanas e divinas de 1º círculo que pertençam a essas escolas. À medida que sobe de nível, pode lançar magias de círculos maiores.",
      hasChoices: true,
      choiceType: "spell-schools",
      schoolPick: 3,
      spellTraditions: ["arcana", "divina"],
    },
  ],
```

3d. Add the direct-tradition map (after `CLASS_ABILITIES`, before `ARCANE_FOCI`):

```ts
// ─── Acesso direto a tradição (sem escolha de escolas) ─────────
// Conjuradores cujo acesso é a lista INTEIRA de uma tradição.
// (Bardo/Druida NÃO entram: o acesso deles flui pelo choice de escolas.)
export const CLASS_SPELL_TRADITIONS: Record<string, SpellTradition[]> = {
  clerigo: ["divina"],
  arcanista: ["arcana"],
};
```

- [ ] **Step 4: Update `classGrants` in `src/lib/engine/sources.ts`**

4a. Add imports at the top:

```ts
import { getClassAbilities, CLASS_SPELL_TRADITIONS, classSlug } from "../constants/classAbilities";
import { ALL_SCHOOLS } from "../constants/spells";
```

(`getClassAbilities` is already imported — extend that line. Verify `classSlug` is exported from classAbilities; it is, `data/classes/index.ts` imports it from there.)

4b. In `classGrants`, add a branch in the abilities loop (alongside the `arcane-path` branch, line ~66):

```ts
    } else if (ability.choiceType === "spell-schools") {
      grants.push({
        type: "choice",
        choiceId: ability.id, // "bardo-escolas" / "druida-escolas"
        pick: ability.schoolPick ?? 3,
        options: ALL_SCHOOLS.map((school) => ({
          type: "spellAccess",
          traditions: ability.spellTraditions ?? ["arcana"],
          schools: [school],
        })),
      });
    } else {
```

(The final `else` keeps the existing `{ type: "ability" }` push.)

4c. After the abilities loop, emit direct access:

```ts
  // Acesso direto à lista de uma tradição (Clérigo/Arcanista).
  const directTraditions = CLASS_SPELL_TRADITIONS[classSlug(cls.name)];
  if (directTraditions) {
    grants.push({ type: "spellAccess", traditions: directTraditions });
  }
```

- [ ] **Step 5: Run sources tests to verify they pass**

Run: `npm test -- src/lib/engine/sources`
Expected: 5/5 PASS.

- [ ] **Step 6: Store — revert clears the new resolved choices (TDD)**

6a. Append to `src/store/character-store.test.ts`:

```ts
describe("revertClassAbilities — escolhas de escolas", () => {
  it("limpa resolvedChoices de bardo-escolas e druida-escolas", () => {
    useCharacterStore.setState({
      resolvedChoices: {
        "bardo-escolas": [{ type: "spellAccess", traditions: ["arcana"], schools: ["Evocação"] }],
        "druida-escolas": [{ type: "spellAccess", traditions: ["arcana", "divina"], schools: ["Ilusão"] }],
        "race:humano:flex": [{ type: "attribute", attr: "str", value: 1 }],
      } as never,
    });
    S().revertClassAbilities();
    expect(S().resolvedChoices["bardo-escolas"]).toBeUndefined();
    expect(S().resolvedChoices["druida-escolas"]).toBeUndefined();
    // Escolhas de OUTRAS fontes (raça) não são tocadas pelo revert de classe.
    expect(S().resolvedChoices["race:humano:flex"]).toBeDefined();
  });
});
```

Run `npm test -- src/store/character-store` → the new test FAILS (revert doesn't clear them yet).

6b. In `src/store/character-store.ts`, inside `revertClassAbilities` (after `delete state.resolvedChoices["arcanista-caminho"];`, line ~520):

```ts
        delete state.resolvedChoices["bardo-escolas"];
        delete state.resolvedChoices["druida-escolas"];
```

Run `npm test -- src/store/character-store` → PASS.

- [ ] **Step 7: Type-check + full unit suite + commit**

```bash
npx tsc --noEmit   # 0 errors
npm test           # toda a suíte verde
git add src/lib/constants/classAbilities.ts src/lib/engine/sources.ts src/lib/engine/sources.test.ts src/store/character-store.ts src/store/character-store.test.ts
git commit -m "feat(classes): Bardo/Druida escolha de 3 escolas + acesso direto Clérigo/Arcanista (fonte viva)"
```

---

## Task 5: Catálogo espelho (dados puros, sem consumidor vivo)

**Files:**
- Create: `src/lib/data/classes/bardo.ts`, `src/lib/data/classes/druida.ts`
- Modify: `src/lib/data/classes/clerigo.ts`, `arcanista.ts`, `index.ts`

O catálogo novo (`grantsByLevel`) ainda não é consumido na criação (cutover pendente) — estas entradas espelham a fonte viva para a futura virada, exatamente como `arcanista.ts` já espelha o `arcanista-caminho` das constantes.

- [ ] **Step 1: Create `src/lib/data/classes/bardo.ts`**

```ts
// ============================================================
// BARDO — conjurador arcano restrito a escolas (espelho do live)
// ============================================================
//
// O nó 'choice' espelha a fonte viva (CLASS_ABILITIES "bardo-escolas" →
// classGrants). choiceId IDÊNTICO — a resolução em resolvedChoices vale
// para os dois caminhos. Números espelhados do seed (prisma/seed.ts).

import type { ClassDef } from "./types";
import { ALL_SCHOOLS } from "../../constants/spells";

export const BARDO: ClassDef = {
  id: "bardo",
  name: "Bardo",
  description:
    "Artista e aventureiro, o bardo usa música e palavras para inspirar aliados e confundir inimigos. Conjura magias arcanas de três escolas à sua escolha, usando Carisma.",

  pvBase: 12,
  pvPerLevel: 3,
  pmPerLevel: 3,
  pmAttribute: "cha",

  trainedSkillsCount: 6,
  skillList: [
    "Acrobacia", "Atletismo", "Atuação", "Diplomacia", "Enganação", "Iniciativa",
    "Investigação", "Jogatina", "Misticismo", "Nobreza", "Percepção", "Religião",
  ],
  fixedSkills: ["Atuação"],

  proficiencyIds: ["simple-weapons"],

  grantsByLevel: {
    1: [
      {
        type: "choice",
        choiceId: "bardo-escolas",
        pick: 3,
        options: ALL_SCHOOLS.map((school) => ({
          type: "spellAccess",
          traditions: ["arcana"],
          schools: [school],
        })),
      },
    ],
    // Fora do escopo desta fatia: Inspiração de Bardo e demais habilidades.
  },

  isCaster: true,
  isDivineCaster: false,
  supplementSource: "Livro Básico",
};
```

- [ ] **Step 2: Create `src/lib/data/classes/druida.ts`**

```ts
// ============================================================
// DRUIDA — conjurador arcano+divino restrito a escolas (espelho)
// ============================================================

import type { ClassDef } from "./types";
import { ALL_SCHOOLS } from "../../constants/spells";

export const DRUIDA: ClassDef = {
  id: "druida",
  name: "Druida",
  description:
    "Guardião da natureza que canaliza as forças do mundo selvagem. Conjura magias arcanas e divinas de três escolas à sua escolha, usando Sabedoria.",

  pvBase: 12,
  pvPerLevel: 3,
  pmPerLevel: 3,
  pmAttribute: "wis",

  trainedSkillsCount: 4,
  skillList: [
    "Adestramento", "Atletismo", "Iniciativa", "Misticismo",
    "Percepção", "Religião", "Sobrevivência", "Vontade",
  ],
  fixedSkills: ["Sobrevivência", "Vontade"],

  proficiencyIds: ["simple-weapons"],

  grantsByLevel: {
    1: [
      {
        type: "choice",
        choiceId: "druida-escolas",
        pick: 3,
        options: ALL_SCHOOLS.map((school) => ({
          type: "spellAccess",
          traditions: ["arcana", "divina"],
          schools: [school],
        })),
      },
    ],
    // Fora do escopo desta fatia: Forma Selvagem e demais habilidades.
  },

  isCaster: true,
  isDivineCaster: true,
  supplementSource: "Livro Básico",
};
```

- [ ] **Step 3: Mirror the direct access in `clerigo.ts` and `arcanista.ts`**

In `clerigo.ts`, inside `grantsByLevel[1]` (before the ability entries):

```ts
      // Acesso à lista divina inteira (espelha CLASS_SPELL_TRADITIONS).
      { type: "spellAccess", traditions: ["divina"] },
```

In `arcanista.ts`, inside `grantsByLevel[1]` (before the choice node):

```ts
      // Acesso à lista arcana inteira (espelha CLASS_SPELL_TRADITIONS).
      { type: "spellAccess", traditions: ["arcana"] },
```

- [ ] **Step 4: Register in `src/lib/data/classes/index.ts`**

```ts
import { BARDO } from "./bardo";
import { DRUIDA } from "./druida";
```

and in `CLASS_DEFS`:

```ts
  bardo: BARDO,
  druida: DRUIDA,
```

Also update the header TODO comment removing Bardo/Druida from the pending list.

- [ ] **Step 5: Type-check + full suite + commit**

```bash
npx tsc --noEmit   # 0 errors
npm test           # verde — catálogo é dado puro
git add src/lib/data/classes
git commit -m "feat(catalog): BARDO e DRUIDA no catálogo + espelho de spellAccess em Clérigo/Arcanista"
```

---

## Task 6: UI — card de escolas + grimório filtrado

**Files:**
- Modify: `src/components/character-sheet/ClassAbilitiesManager.tsx`
- Modify: `src/components/character-sheet/SpellbookSelection.tsx`

- [ ] **Step 1: Add the `SpellSchoolsChoice` card to `ClassAbilitiesManager.tsx`**

1a. Add imports at the top of the file:

```ts
import { ALL_SCHOOLS, SCHOOL_COLORS } from "../../lib/constants/spells";
import type { SpellSchool } from "../../lib/constants/spells";
```

1b. In `AbilityChoiceSection` (line ~147), add the dispatch alongside the others:

```tsx
            {ability.choiceType === "arcane-path" && <ArcanePathChoice ability={ability} />}
            {ability.choiceType === "skills" && <SkillsChoice ability={ability} />}
            {ability.choiceType === "spell-schools" && <SpellSchoolsChoice ability={ability} />}
```

1c. Add the component (after `ArcanePathChoice`'s helpers, before `FinalizedSummary`):

```tsx
// ─── Escolha de escolas de magia (Bardo/Druida) ───────────────
// Pick N escolas (chips); Confirmar sela a escolha (isFinalized) e grava os
// grants spellAccess em resolvedChoices — primeiro consumidor vivo do fluxo.
function SpellSchoolsChoice({ ability }: { ability: Ability }) {
  const entry = useCharacterStore((s) => s.classAbilitiesChoices[ability.id]);
  const setChoice = useCharacterStore((s) => s.setClassAbilityChoice);
  const finalize = useCharacterStore((s) => s.finalizeAbilityChoice);
  const resolveChoice = useCharacterStore((s) => s.resolveChoice);

  const pick = ability.schoolPick ?? 3;
  const chosen: string[] = Array.isArray(entry?.data) ? entry.data : [];

  function toggleSchool(school: SpellSchool) {
    const next = chosen.includes(school)
      ? chosen.filter((s) => s !== school)
      : chosen.length < pick
      ? [...chosen, school]
      : chosen; // já no limite — ignora
    setChoice(ability.id, next);
  }

  function confirm() {
    finalize(ability.id);
    // Mapeia as escolas escolhidas para os grants do contrato.
    resolveChoice(
      ability.id,
      chosen.map((school) => ({
        type: "spellAccess" as const,
        traditions: ability.spellTraditions ?? ["arcana"],
        schools: [school],
      }))
    );
  }

  return (
    <div className="mt-3 pt-3 border-t border-line">
      <p className="text-[9px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
        Escolha {pick} escolas <span className="text-inkSoft">· permanente</span>
      </p>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label={ability.name}>
        {ALL_SCHOOLS.map((school) => {
          const active = chosen.includes(school);
          const colors = SCHOOL_COLORS[school];
          const atLimit = !active && chosen.length >= pick;
          return (
            <button
              key={school}
              type="button"
              aria-pressed={active}
              onClick={() => toggleSchool(school)}
              disabled={atLimit}
              className={`text-[10px] font-sans font-semibold px-2.5 py-1 rounded-full border transition-all duration-150 ${
                active
                  ? colors.pill
                  : atLimit
                  ? "bg-canvas border-line text-inkSoft opacity-40 cursor-not-allowed"
                  : "bg-canvas border-line text-inkSoft hover:border-brand/50 hover:text-ink"
              }`}
            >
              {school}
            </button>
          );
        })}
      </div>

      <p className="mt-2 text-[10px] font-sans italic text-inkSoft">
        {chosen.length}/{pick} escolhidas
        {chosen.length < pick ? " — selecione as escolas das suas magias." : "."}
      </p>

      {/* Confirmar só com exatamente `pick` escolas. */}
      {chosen.length === pick && <ConfirmButton onClick={confirm} />}
    </div>
  );
}
```

(`FinalizedSummary` already renders the `string[]` as "A, B e C" — no change.)

- [ ] **Step 2: Filter the spellbook — rewrite the data layer of `SpellbookSelection.tsx`**

2a. Add imports:

```ts
import { useEffect } from "react"; // junte ao import de react existente
import { useDerivedCharacter } from "../../lib/engine/character";
import { canLearnSpell, shouldFallbackToFullList } from "../../lib/engine/spellAccess";
import { getClassAbilities } from "../../lib/constants/classAbilities";
```

2b. Inside the component, AFTER the existing block that declares `primaryClass`, `baseBudget` and `budget` (lines ~32–35 — the new code reads `primaryClass` and `baseBudget`, so it must come below them), add:

```ts
  // ── Regras de acesso derivadas (tradição × escolas) ──
  const derived = useDerivedCharacter();
  const accessRules = derived?.resolved.spellAccessRules ?? [];

  // Guarda defensiva: classe tem escolha de escolas ainda não selada?
  const classAbilitiesChoices = useCharacterStore((s) => s.classAbilitiesChoices);
  const schoolsAbility = getClassAbilities(primaryClass?.name ?? "").find(
    (a) => a.choiceType === "spell-schools"
  );
  const schoolsPending =
    !!schoolsAbility && !classAbilitiesChoices[schoolsAbility.id]?.isFinalized;

  // Compat: conjurador de classe não migrada (sem regras) → lista inteira + warn.
  const useFallback = shouldFallbackToFullList(accessRules, baseBudget > 0);
  useEffect(() => {
    if (useFallback) {
      console.warn(
        `[spellAccess] ${primaryClass?.name}: conjurador sem regras de acesso — exibindo lista completa (classe não migrada).`
      );
    }
  }, [useFallback, primaryClass?.name]);

  // Escolas permitidas: união das regras (regra sem schools = todas).
  const allowedSchools: SpellSchool[] = useMemo(() => {
    if (useFallback || accessRules.some((r) => !r.schools || r.schools.length === 0)) {
      return [...ALL_SCHOOLS];
    }
    const set = new Set<string>();
    for (const r of accessRules) for (const s of r.schools ?? []) set.add(s);
    return ALL_SCHOOLS.filter((s) => set.has(s));
  }, [accessRules, useFallback]);
```

(No reordering of the existing lines is needed with this placement.)

2c. Replace the `visibleSpells` memo with:

```ts
  const visibleSpells = useMemo(
    () =>
      SPELLS.filter((s) =>
        useFallback
          ? s.circle <= maxAllowedCircle
          : canLearnSpell(s, accessRules, character?.level ?? 1)
      ).filter((s) => {
        if (s.circle !== circle) return false;
        if (activeSchools.length > 0 && !activeSchools.includes(s.school)) return false;
        return true;
      }),
    [circle, activeSchools, maxAllowedCircle, accessRules, useFallback, character?.level]
  );
```

2d. Render only allowed school chips — in the school filter block (line ~151), change `ALL_SCHOOLS.map(...)` to `allowedSchools.map(...)`.

2e. Guard render — right after the `if (!character || !primaryClass) return null;` line, add:

```tsx
  // Estado teoricamente impossível (o wizard sela as escolas antes deste passo),
  // mas defensivo: melhor um aviso claro do que uma lista vazia muda.
  if (schoolsPending) {
    return (
      <div className="min-h-screen bg-canvas text-ink font-serif px-4 py-12">
        <div className="max-w-xl mx-auto text-center bg-canvas border border-line rounded-xl p-8">
          <p className="text-2xl mb-2">✦</p>
          <p className="font-bold text-brand mb-1">Escolas de magia pendentes</p>
          <p className="text-sm font-sans text-inkSoft">
            Volte ao passo <span className="font-semibold">Habilidades de Classe</span> e
            finalize a escolha das escolas de magia antes de montar o grimório.
          </p>
        </div>
      </div>
    );
  }
```

2f. Tradition badge on the card — in `SpellCard`, inside the top row `div` (next to the circle badge, line ~303), add before the circle span:

```tsx
          <span className="text-[9px] font-sans text-inkSoft bg-canvas/70 border border-line px-1.5 py-0.5 rounded capitalize">
            {spell.tradition}
          </span>
```

- [ ] **Step 3: Type-check + full suite**

```bash
npx tsc --noEmit   # 0 errors
npm test           # verde
```

- [ ] **Step 4: Manual verification (dev server)**

Run `npm run dev` and walk through:
1. Criar personagem **Bardo** → passo Habilidades de Classe mostra o card "Magias" com 8 chips; selecionar 2 → Confirmar não aparece; selecionar 3 → Confirmar → resumo selado "A, B e C".
2. Avançar até o **Grimório**: só magias **arcanas** das 3 escolas, 1º círculo; chips de escola mostram só as 3; cards têm badge "arcana"; orçamento 2.
3. Criar **Druida** → escolher 3 escolas → grimório mostra arcanas **e** divinas/ambas dessas escolas (badges visíveis).
4. Criar **Clérigo** → sem card de escolha → grimório só com magias `divina`/`ambas` (lista visivelmente menor — esperado, ver review doc), 8 chips.
5. Criar **Arcanista** → grimório só `arcana`/`ambas`; fluxo do Caminho intacto (Mago ainda dá +1 magia).
6. Voltar do passo de habilidades (revert) num Bardo selado → escolha reabre e o grimório (se reaberto) volta a exigir a seleção.

- [ ] **Step 5: Commit**

```bash
git add src/components/character-sheet/ClassAbilitiesManager.tsx src/components/character-sheet/SpellbookSelection.tsx
git commit -m "feat(ui): escolha travada de escolas (Bardo/Druida) + grimório filtrado por tradição/escola"
```

---

## Task 7: Verificação completa + entrega da revisão

- [ ] **Step 1: Full automated check**

```bash
npm test           # toda a suíte (unit + as 17 de integração se o stack local estiver up; senão `npm test -- src` para unit-only)
npx tsc --noEmit   # 0 errors
npm run build      # build de produção verde
```

Expected: tudo verde. (As integrações de mesa não tocam nesta fatia; se o Docker/supabase local não estiver rodando, rode a suíte unit com `npx vitest run src` e registre isso no relato.)

- [ ] **Step 2: Acceptance criteria walkthrough**

Confirm each spec criterion (manual onde indicado): Bardo 3-escolas-travadas/arcanas/budget 2 ✓ · Druida ambas ✓ · Clérigo só divinas ✓ · Arcanista só arcanas ✓ · badge de tradição ✓ · catálogo 100% etiquetado + `docs/spell-traditions-review.md` entregue ✓ · fronteiras de `maxCircle` testadas ✓ · fallback testado ✓ · suíte verde + tsc 0 ✓.

- [ ] **Step 3: Final commit + handoff note**

```bash
git add -A && git status   # só artefatos da fatia; nada de .env/segredos
git commit -m "chore: fatia 1.5 (spell access grants) completa" --allow-empty
```

Report to the user: the slice is done pending **their review of `docs/spell-traditions-review.md`** (the ⚠ rows). Corrections are `id → tradição` one-liners applied before merge.

---

## Self-review (completed by plan author)

**Spec coverage:** Seção A → Tasks 1–2 (união + resolvedor + canLearnSpell + fallback; `maxCircle` reusado, não duplicado). Seção B → Task 3 (campo obrigatório + tabela completa + sanidade + doc de revisão). Seção C → Tasks 4–5 (fonte viva via classAbilities/sources — precedente arcane-path — e catálogo espelho BARDO/DRUIDA/correções). Seção D → Task 6 (card com chips/trava, grimório filtrado, chips permitidos, badge, guarda, fallback). Seção E → testes em cada task (engine matriz/união/fronteiras/fallback, sources, sanidade de dados, store revert). Critérios de aceite → Task 7.

**Placeholder scan:** nenhum TBD/TODO de implementação; todos os passos de código têm o código; a única "incerteza" deliberada são as linhas ⚠ da tabela — que são o entregável de revisão humana acordado, não pendência de implementação.

**Type consistency:** `SpellTradition` definido em types/grants e importado por classAbilities/spellAccess; `spellAccess.schools?: string[]` no contrato (sem dependência types→constants) e `SpellLike.tradition: "arcana"|"divina"|"ambas"` casa com `SpellDef.tradition`; `choiceId` idêntico nos 3 lugares (constants `ability.id`, sources `choiceId`, catálogo `choiceId`, store revert) = `bardo-escolas`/`druida-escolas`; `canLearnSpell(spell, rules, level)` com a mesma assinatura em testes e UI; `resolveChoice` existente usado sem mudança de assinatura.
</content>
