# Cleanup B+M — Triviais + Médios — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remover deps mortas, scripts órfãos, fallback desatualizado e consolidar caminhos duplicados de grants de raça, reduzindo ~500+ linhas e 2 deps do projeto.

**Architecture:** 5 commits atômicos independentes (Rodadas 1–3 sem dependência entre si; Rodada 4 deve preceder Rodada 5). Cada rodada passa `npm run check` antes do commit.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Vitest, Prisma, `npm` com `--legacy-peer-deps`.

---

## Task 1: Rodada 1 — Triviais (deps + scripts mortos)

**Files:**
- Modify: `package.json`
- Delete: `scripts/migrate-categorical.mjs`, `scripts/migrate-colors.mjs`, `scripts/audit-inputs.ts`, `scripts/test-engine-additions.ts`

- [ ] **Step 1: Remover `lru-cache` de dependencies**

Em `package.json`, remover a linha:
```json
"lru-cache": "^11.5.0",
```

- [ ] **Step 2: Remover `dotenv` de devDependencies**

Em `package.json`, remover a linha:
```json
"dotenv": "^17.4.2",
```

`dotenv-cli` permanece — é o que `db:test:setup` usa via `dotenv -e .env.test --`.

- [ ] **Step 3: Atualizar package-lock.json**

```bash
npm install --legacy-peer-deps
```

Expected: sem erros, `package-lock.json` atualizado.

- [ ] **Step 4: Deletar scripts mortos**

```bash
rm scripts/migrate-categorical.mjs scripts/migrate-colors.mjs scripts/audit-inputs.ts scripts/test-engine-additions.ts
```

- [ ] **Step 5: Verificar**

```bash
npm run check
```

Expected: `tsc` limpo, `vitest run` verde.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json scripts/
git commit -m "chore: remove deps lru-cache + dotenv e scripts one-shot mortos"
```

---

## Task 2: Rodada 2 — Deletar `fallbackCatalog`

**Files:**
- Delete: `src/lib/data/fallbackCatalog.ts`
- Modify: `src/app/personagens/criar/page.tsx`
- Modify: `src/lib/site/catalogCards.ts`
- Modify: `src/lib/site/catalogCards.test.ts`
- Modify: `src/app/regras/racas/page.tsx`

- [ ] **Step 1: Reescrever `personagens/criar/page.tsx`**

Remover fallback — DB inacessível vira erro explícito (Next.js error boundary). Conteúdo completo do arquivo:

```tsx
import { prisma } from '@/lib/prisma';
import { CharacterSheetLoader } from '@/components/character-sheet/CharacterSheetLoader';

export default async function CriarPersonagemPage() {
  const [races, classes] = await Promise.all([
    prisma.race.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        description: true,
        strBonus: true,
        dexBonus: true,
        conBonus: true,
        intBonus: true,
        wisBonus: true,
        chaBonus: true,
        flexibleAttrCount: true,
        restrictedAttrs: true,
        supplementSource: true,
      },
      orderBy: { name: 'asc' },
    }),
    prisma.class.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        description: true,
        hitDie: true,
        primaryAttribute: true,
        initialHp: true,
        hpPerLevel: true,
        initialMana: true,
        manaPerLevel: true,
        fixedSkills: true,
        classSkills: true,
        flexibleSkillChoices: true,
        initialEquipment: true,
        supplementSource: true,
      },
      orderBy: { name: 'asc' },
    }),
  ]);

  const uuidPattern = /^[a-z]+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const filteredRaces = races.filter((r) => !uuidPattern.test(r.name));
  const filteredClasses = classes.filter((c) => !uuidPattern.test(c.name));

  return (
    <main className="min-h-screen bg-canvas">
      <CharacterSheetLoader races={filteredRaces} classes={filteredClasses} />
    </main>
  );
}
```

- [ ] **Step 2: Reescrever `regras/racas/page.tsx` para buscar do DB**

`allRaceCards()` usava FALLBACK_RACES. Tornar a page async e buscar do DB diretamente:

```tsx
import { prisma } from '@/lib/prisma';
import { Carousel } from "@/components/site/Carousel";
import { raceCard } from "@/lib/site/catalogCards";

export default async function RacasPage() {
  const races = await prisma.race.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      description: true,
      strBonus: true,
      dexBonus: true,
      conBonus: true,
      intBonus: true,
      wisBonus: true,
      chaBonus: true,
      flexibleAttrCount: true,
      restrictedAttrs: true,
      supplementSource: true,
    },
    orderBy: { name: 'asc' },
  });

  const uuidPattern = /^[a-z]+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const cards = races.filter((r) => !uuidPattern.test(r.name)).map(raceCard);

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10">
      <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Regras · Raças de Arton</p>
      <h1 className="mb-6 font-serif text-3xl font-bold text-ink">Escolha sua herança</h1>
      <Carousel count={cards.length}>
        {cards.map((card) => (
          <article key={card.name} className="w-[280px] shrink-0 snap-center rounded-2xl border border-line bg-surface p-5 md:w-[320px]">
            <h2 className="font-serif text-xl font-bold text-ink">{card.name}</h2>
            <p className="mt-2 font-sans text-sm leading-relaxed text-inkSoft">{card.description}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {card.chips.map((chip) => (
                <span key={chip} className="rounded-full border border-line bg-surface2 px-2.5 py-1 font-sans text-[11px] font-semibold text-inkSoft">{chip}</span>
              ))}
            </div>
          </article>
        ))}
      </Carousel>
    </main>
  );
}
```

- [ ] **Step 3: Limpar `catalogCards.ts` — remover `allRaceCards` e import de fallback**

Substituir conteúdo completo de `src/lib/site/catalogCards.ts`:

```ts
// ============================================================
// CATALOG CARDS — mapeia catálogos → props de card (páginas de Regras)
// ============================================================
// Puro e testável: nenhum JSX aqui.

import type { RaceOption } from "../../components/character-sheet/CharacterSheet";
import { CLASS_DEFS, type ClassDef } from "../data/classes";

const ATTR_LABEL: Record<string, string> = {
  str: "FOR", dex: "DES", con: "CON", int: "INT", wis: "SAB", cha: "CAR",
};

export interface CatalogCard {
  name: string;
  description: string;
  chips: string[];
  stats: string[];
  skills: string[];
}

function signed(n: number): string {
  return n > 0 ? `+${n}` : `−${Math.abs(n)}`;
}

export function raceCard(race: RaceOption): CatalogCard {
  const chips: string[] = [];
  const fixed: [string, number][] = [
    ["str", race.strBonus], ["dex", race.dexBonus], ["con", race.conBonus],
    ["int", race.intBonus], ["wis", race.wisBonus], ["cha", race.chaBonus],
  ];
  for (const [attr, value] of fixed) {
    if (value !== 0) chips.push(`${ATTR_LABEL[attr]} ${signed(value)}`);
  }
  if (race.flexibleAttrCount > 0) {
    const exceto = (race.restrictedAttrs ?? []).map((a) => ATTR_LABEL[a] ?? a).join(", ");
    chips.push(
      `+1 em ${race.flexibleAttrCount} atributos à escolha${exceto ? ` (exceto ${exceto})` : ""}`
    );
  }
  return { name: race.name, description: race.description, chips, stats: [], skills: [] };
}

export function classCard(def: ClassDef): CatalogCard {
  const description =
    !def.description || def.description === "TODO"
      ? "Descrição em breve — consulte o Livro Básico."
      : def.description;
  return {
    name: def.name,
    description,
    chips: [],
    stats: [
      `${def.pvBase} PV`,
      `+${def.pvPerLevel} PV/nível`,
      `${def.pmPerLevel} PM/nível`,
      `${def.trainedSkillsCount} perícias treinadas`,
    ],
    skills: def.skillList ?? def.fixedSkills,
  };
}

export function allClassCards(): CatalogCard[] {
  return Object.values(CLASS_DEFS).map(classCard);
}
```

- [ ] **Step 4: Reescrever `catalogCards.test.ts` com fixtures inline**

Substituir conteúdo completo de `src/lib/site/catalogCards.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { raceCard, classCard, allClassCards } from "./catalogCards";
import { CLASS_DEFS } from "../data/classes";
import type { RaceOption } from "../../components/character-sheet/CharacterSheet";

function makeRace(overrides: Partial<RaceOption> = {}): RaceOption {
  return {
    id: "test", name: "Teste", description: "desc",
    strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 0,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: "Livro Básico",
    ...overrides,
  };
}

describe("catalogCards — raça → card", () => {
  it("bônus fixos viram chips com rótulo T20 e sinal", () => {
    const card = raceCard(makeRace({ conBonus: 2, wisBonus: 1, dexBonus: -1 }));
    expect(card.chips).toContain("CON +2");
    expect(card.chips).toContain("SAB +1");
    expect(card.chips).toContain("DES −1");
  });

  it("bônus zero não vira chip", () => {
    const card = raceCard(makeRace({ strBonus: 0 }));
    expect(card.chips.some((c) => c.startsWith("FOR"))).toBe(false);
  });

  it("bônus flexível sem restrição vira texto de escolha", () => {
    const card = raceCard(makeRace({ flexibleAttrCount: 3 }));
    expect(card.chips).toContain("+1 em 3 atributos à escolha");
  });

  it("bônus flexível com restrição inclui 'exceto'", () => {
    const card = raceCard(makeRace({ flexibleAttrCount: 1, restrictedAttrs: ["cha"] }));
    expect(card.chips.some((c) => c.includes("exceto CAR"))).toBe(true);
  });
});

describe("catalogCards — classe → card", () => {
  it("PV/PM e perícias derivados do ClassDef", () => {
    const card = classCard(CLASS_DEFS.guerreiro);
    expect(card.name).toBe("Guerreiro");
    expect(card.stats).toContain("20 PV");
    expect(card.stats).toContain("3 PM/nível");
    expect(card.skills).toContain("Fortitude");
  });

  it("description TODO vira placeholder amigável", () => {
    const card = classCard({ ...CLASS_DEFS.guerreiro, description: "TODO" });
    expect(card.description).toBe("Descrição em breve — consulte o Livro Básico.");
  });

  it("allClassCards retorna uma entrada por classe registrada", () => {
    expect(allClassCards().length).toBe(Object.values(CLASS_DEFS).length);
  });
});
```

- [ ] **Step 5: Deletar `fallbackCatalog.ts`**

```bash
rm src/lib/data/fallbackCatalog.ts
```

- [ ] **Step 6: Verificar**

```bash
npm run check
```

Expected: `tsc` limpo, `vitest run` verde.

- [ ] **Step 7: Commit**

```bash
git add src/
git commit -m "refactor(catalog): remove fallbackCatalog; regras/racas busca do DB"
```

---

## Task 3: Rodada 3 — Deletar `engine/inventory.ts`

**Files:**
- Delete: `src/lib/engine/inventory.ts`
- Delete: `src/lib/engine/inventory.test.ts`

- [ ] **Step 1: Confirmar ausência de importadores de produção**

```bash
grep -r "from.*engine/inventory" src/ --include="*.ts" --include="*.tsx"
```

Expected: nenhuma saída (zero importadores).

- [ ] **Step 2: Deletar módulo e teste**

```bash
rm src/lib/engine/inventory.ts src/lib/engine/inventory.test.ts
```

- [ ] **Step 3: Verificar**

```bash
npm run check
```

Expected: `tsc` limpo, `vitest run` verde.

- [ ] **Step 4: Commit**

```bash
git add src/lib/engine/
git commit -m "chore: remove engine/inventory (sem importadores de produção)"
```

---

## Task 4: Rodada 4 — Centralizar race grants em `constants/raceGrants.ts`

**Files:**
- Modify: `src/lib/constants/raceGrants.ts`
- Modify: `src/lib/engine/character.ts`
- Modify: `src/lib/engine/sources.ts`

**Contexto:** `engine/character.ts:351` tem dois caminhos para grants de raça — `getRaceGrants` (de constants, para raças migradas) e `raceGrants` (de sources, derivação genérica do DB). A meta é one-liner em character.ts, com toda a resolução em raceGrants.ts.

- [ ] **Step 1: Mover `raceGrants` de sources.ts para raceGrants.ts e expor `resolveRaceGrants`**

Substituir conteúdo completo de `src/lib/constants/raceGrants.ts`:

```ts
// ============================================================
// TORMENTA20 — Fonte canônica de Grants de Raça
// ============================================================
//
// RACE_GRANTS: grants explícitos para raças migradas.
// resolveRaceGrants: ponto de entrada único para character.ts —
//   usa RACE_GRANTS primeiro; cai para derivação genérica (DB Race)
//   para raças ainda não migradas.

import type { Grant, AttrKey } from "../../types/grants";
import type { Race } from "../../types/index";
import { classSlug } from "./classAbilities";

const ALL_ATTRS: AttrKey[] = ["str", "dex", "con", "int", "wis", "cha"];

// ─── Anão (Livro Básico) ──────────────────────────────────────
export const ANAO_GRANTS: Grant[] = [
  { type: "attribute", attr: "con", value: 2 },
  { type: "attribute", attr: "wis", value: 1 },
  { type: "attribute", attr: "dex", value: -1 },
  { type: "sense", sense: "darkvision", range: 18 },
  { type: "movement", mode: "walk", value: 6, ignoreLoadPenalty: true },
  { type: "pv", base: 3, perLevel: 1 },
  {
    type: "weaponCategory",
    weapons: ["Machado de Guerra", "Machado Grande", "Martelo de Guerra", "Picareta de Guerra"],
    treatAs: "simples",
  },
  { type: "ability", abilityId: "Conhecimento das Rochas" },
  { type: "ability", abilityId: "Tradição de Heredrimm" },
];

// Dahllan (Livro Básico) — TODO: completar traços do livro.
export const DAHLLAN_GRANTS: Grant[] = [
  { type: "attribute", attr: "wis", value: 2 },
  { type: "attribute", attr: "dex", value: 1 },
  { type: "attribute", attr: "int", value: -1 },
  { type: "ability", abilityId: "empatia-selvagem" },
  { type: "ability", abilityId: "armadura-alihanna" },
  { type: "ability", abilityId: "amiga-das-plantas" },
];

// Registro por slug. Adicionar uma raça aqui = ela usa este caminho.
export const RACE_GRANTS: Record<string, Grant[]> = {
  anao: ANAO_GRANTS,
  dahllan: DAHLLAN_GRANTS,
};

// Exportado para getRaceGrants legado (usado em RaceSelection.tsx).
export function getRaceGrants(raceName: string | undefined): Grant[] | undefined {
  if (!raceName) return undefined;
  return RACE_GRANTS[classSlug(raceName)];
}

// ─── Derivação genérica (fallback para raças não migradas) ────
// Converte os campos numéricos do tipo Race (DB) em Grant[].
// Raças não em RACE_GRANTS e não no DB retornam [].
function deriveRaceGrants(race: Race): Grant[] {
  const grants: Grant[] = [];

  const fixed: Record<AttrKey, number> = {
    str: race.strBonus, dex: race.dexBonus, con: race.conBonus,
    int: race.intBonus, wis: race.wisBonus, cha: race.chaBonus,
  };
  for (const attr of ALL_ATTRS) {
    if (fixed[attr] !== 0) grants.push({ type: "attribute", attr, value: fixed[attr] });
  }

  if (race.flexibleAttrCount > 0) {
    const options: Grant[] = ALL_ATTRS
      .filter((a) => !race.restrictedAttrs.includes(a))
      .map((attr) => ({ type: "attribute", attr, value: 1 }));
    grants.push({
      type: "choice",
      choiceId: `race:${race.id}:flex`,
      pick: race.flexibleAttrCount,
      options,
    });
  }

  for (const ab of race.specialAbilities ?? []) {
    grants.push({ type: "ability", abilityId: ab.name });
  }

  return grants;
}

// ─── Ponto de entrada único para engine/character.ts ──────────
// Tenta RACE_GRANTS (migrado); cai para derivação genérica do DB.
export function resolveRaceGrants(race: Race): Grant[] {
  return RACE_GRANTS[classSlug(race.name)] ?? deriveRaceGrants(race);
}
```

- [ ] **Step 2: Atualizar `engine/character.ts` — trocar dois imports por um**

Em `src/lib/engine/character.ts`:

2a. Encontrar e substituir o bloco de imports de raceGrants (linhas ~26–36):

```ts
// ANTES (duas linhas, dois imports):
import { getRaceGrants } from "../constants/raceGrants";
// ...
import {
  raceGrants,
  classGrants,
  originGrants,
  itemGrants,
  arcanePathGrants,
  proficiencyGrants,
  creationItemGrants,
} from "./sources";
import { ANAO_GRANTS } from "../constants/raceGrants";
```

```ts
// DEPOIS (getRaceGrants mantido para RaceSelection; resolveRaceGrants entra):
import { getRaceGrants, resolveRaceGrants } from "../constants/raceGrants";
// ...
import {
  classGrants,
  originGrants,
  itemGrants,
  arcanePathGrants,
  proficiencyGrants,
  creationItemGrants,
} from "./sources";
import { ANAO_GRANTS } from "../constants/raceGrants";
```

> Nota: `ANAO_GRANTS` permanece importado — está em uso na linha ~449 (`derivePoC`). Manter.

2b. Encontrar linha ~351 e simplificar:

```ts
// ANTES:
grants.push(...(getRaceGrants(args.race.name) ?? raceGrants(args.race)));

// DEPOIS:
grants.push(...resolveRaceGrants(args.race));
```

- [ ] **Step 3: Remover `raceGrants` e `ALL_ATTRS` de `sources.ts`**

Em `src/lib/engine/sources.ts`, remover:
- A constante `const ALL_ATTRS: AttrKey[] = ["str", "dex", "con", "int", "wis", "cha"];`
- A função completa `export function raceGrants(race: Race): Grant[] { ... }` (linhas ~26–55)
- O import de `Race` se não for mais usado por outra função (verificar — `itemGrants` usa `Item`, não `Race`)

Após remoção, o topo de sources.ts deve ficar:

```ts
import type { Grant, AttrKey } from "../../types/grants";
import type { Class, Item } from "../../types/index";
import type { OriginDef } from "../constants/origins";
import type { CreationItemDef } from "../constants/items";
import type { ArcanePath } from "../constants/classAbilities";
import { getClassAbilities, CLASS_SPELL_TRADITIONS, classSlug } from "../constants/classAbilities";
import { ALL_SCHOOLS } from "../constants/spells";
```

> `AttrKey` ainda é usado por `itemGrants`. `Race` é removido.

- [ ] **Step 4: Verificar**

```bash
npm run check
```

Expected: `tsc` limpo, `vitest run` verde. Se algum teste de character.ts falhar por mudança de comportamento de raça, investigar antes de prosseguir.

- [ ] **Step 5: Commit**

```bash
git add src/lib/constants/raceGrants.ts src/lib/engine/character.ts src/lib/engine/sources.ts
git commit -m "refactor(raceGrants): centraliza resolução em constants/raceGrants; remove dois caminhos de character.ts"
```

---

## Task 5: Rodada 5 — Inline `engine/sources.ts` em `engine/character.ts`

**Files:**
- Modify: `src/lib/engine/character.ts`
- Modify: `src/lib/engine/sources.test.ts`
- Modify: `src/lib/data/classes/catalog-parity.test.ts`
- Delete: `src/lib/engine/sources.ts`

**Contexto:** Após Rodada 4, sources.ts tem: `classGrants`, `originGrants`, `itemGrants`, `arcanePathGrants`, `proficiencyGrants`, `creationItemGrants`. Único caller de produção é character.ts. Inlinar elimina a indirection.

- [ ] **Step 1: Mover funções de `sources.ts` para `character.ts`**

Adicionar as funções abaixo em `src/lib/engine/character.ts`, logo após os imports e antes de `const ATTRS`. Copiar verbatim de sources.ts (após Rodada 4, que já removeu `raceGrants` e `ALL_ATTRS`):

```ts
// ─── Adaptadores de fontes → Grant[] (inlined de sources.ts) ─────────────────

import type { OriginDef } from "../constants/origins";
import type { ArcanePath } from "../constants/classAbilities";
import { getClassAbilities, CLASS_SPELL_TRADITIONS } from "../constants/classAbilities";
import { ALL_SCHOOLS } from "../constants/spells";

export function classGrants(cls: Class): Grant[] {
  const grants: Grant[] = [];
  for (const profId of cls.proficiencies) {
    grants.push({ type: "proficiency", proficiencyId: profId });
  }
  for (const ability of getClassAbilities(cls.name)) {
    if (ability.choiceType === "arcane-path") {
      grants.push({
        type: "choice",
        choiceId: ability.id,
        pick: 1,
        options: (ability.choiceOptions ?? []).map((opt) => ({
          type: "ability",
          abilityId: `${ability.id}:${opt.value}`,
        })),
      });
    } else if (ability.choiceType === "spell-schools") {
      grants.push({
        type: "choice",
        choiceId: ability.id,
        pick: ability.schoolPick ?? 3,
        options: ALL_SCHOOLS.map((school) => ({
          type: "spellAccess",
          traditions: ability.spellTraditions ?? ["arcana"],
          schools: [school],
        })),
      });
    } else {
      grants.push({ type: "ability", abilityId: ability.id });
    }
  }
  const directTraditions = CLASS_SPELL_TRADITIONS[classSlug(cls.name)];
  if (directTraditions) {
    grants.push({ type: "spellAccess", traditions: directTraditions });
  }
  return grants;
}

export function originGrants(origin: OriginDef): Grant[] {
  const grants: Grant[] = [...(origin.grants ?? [])];
  for (const itemName of origin.grantedItems) {
    grants.push({ type: "item", itemId: itemName });
  }
  return grants;
}

export function itemGrants(item: Item): Grant[] {
  const grants: Grant[] = [];
  const bonuses: [AttrKey, number][] = [
    ["str", item.strBonus], ["dex", item.dexBonus], ["con", item.conBonus],
    ["int", item.intBonus], ["wis", item.wisBonus], ["cha", item.chaBonus],
  ];
  for (const [attr, value] of bonuses) {
    if (value !== 0) grants.push({ type: "attribute", attr, value });
  }
  return grants;
}

export function arcanePathGrants(path: ArcanePath, focus?: string): Grant[] {
  if (path === "mago") {
    return [
      { type: "item", itemId: "arcana-grimorio" },
      { type: "spell", bonusKnown: 1 },
    ];
  }
  if (path === "bruxo" && focus) {
    return [{ type: "item", itemId: `arcana-foco:${focus}` }];
  }
  return [];
}

export function creationItemGrants(def: CreationItemDef): Grant[] {
  return def.grants ?? [];
}

export function proficiencyGrants(ids: string[]): Grant[] {
  return ids.map((proficiencyId) => ({ type: "proficiency", proficiencyId }));
}
```

> **Importante:** `OriginDef`, `ArcanePath`, `getClassAbilities`, `CLASS_SPELL_TRADITIONS`, `ALL_SCHOOLS` são imports de sources.ts, não de character.ts. Após a remoção do `import from "./sources"`, estes precisam ser adicionados explicitamente ao topo de character.ts:
> ```ts
> import type { OriginDef } from "../constants/origins";
> import type { ArcanePath } from "../constants/classAbilities";
> import { getClassAbilities, CLASS_SPELL_TRADITIONS, classSlug } from "../constants/classAbilities";
> import { ALL_SCHOOLS } from "../constants/spells";
> ```
> `classSlug` também pode precisar ser adicionado se não estiver no import de classAbilities em character.ts — confirmar no arquivo antes de adicionar.

- [ ] **Step 2: Remover o import de `./sources` de `character.ts`**

Localizar e remover:
```ts
import {
  classGrants,
  originGrants,
  itemGrants,
  arcanePathGrants,
  proficiencyGrants,
  creationItemGrants,
} from "./sources";
```

As funções agora estão definidas no próprio arquivo.

- [ ] **Step 3: Atualizar import em `sources.test.ts`**

Em `src/lib/engine/sources.test.ts`, trocar:
```ts
import { classGrants, originGrants, creationItemGrants } from "./sources";
```
por:
```ts
import { classGrants, originGrants, creationItemGrants } from "./character";
```

- [ ] **Step 4: Atualizar import em `catalog-parity.test.ts`**

Em `src/lib/data/classes/catalog-parity.test.ts`, trocar:
```ts
import { classGrants } from "../../engine/sources";
```
por:
```ts
import { classGrants } from "../../engine/character";
```

- [ ] **Step 5: Deletar `sources.ts`**

```bash
rm src/lib/engine/sources.ts
```

- [ ] **Step 6: Verificar**

```bash
npm run check
```

Expected: `tsc` limpo, `vitest run` verde.

- [ ] **Step 7: Commit**

```bash
git add src/lib/engine/ src/lib/data/classes/catalog-parity.test.ts
git commit -m "refactor(engine): inline sources.ts em character.ts; remove arquivo"
```

---

## Critério de conclusão geral

- `npm run check` verde após cada task
- Nenhum arquivo dos cinco deletados referenciado em qualquer import
- `git log --oneline` mostra 5 commits atômicos com mensagens descritivas
