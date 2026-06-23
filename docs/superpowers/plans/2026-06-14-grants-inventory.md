# Grants Data-Driven + Inventário com Slots Especiais — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Estender o Motor de Grants para escolhas de item por query, tipos companion/mount/vehicle, slots dedicados com cargo por instância, e bônus reativos com stacking por `bonusType` — tudo sem regressão.

**Architecture:** Construído sobre o pipeline existente (`resolveGrants` → `mergeResolved` → `deriveCharacter`). Caminhos novos são aditivos; nenhum grant atual muda. Camada de criação (`CreationItem`/`creationInventory`/`equippedItems`) — zero toque em DB/Prisma/API.

**Tech Stack:** TypeScript (strict:false, isolatedModules), Next.js 14, Zustand+immer, Vitest.

**Spec:** `docs/superpowers/specs/2026-06-14-grants-inventory-design.md`

**Comandos globais:**
- Testes de um arquivo: `npx vitest run src/lib/engine/<arquivo>.test.ts`
- Typecheck: `npx tsc --noEmit` (baseline = 0 erros; qualquer erro é regressão)
- Build: `npm run build`
- Instalação (se preciso): `npm install --legacy-peer-deps`

**Ordem:** Fases sequenciais 1 → 2 → 3 → 4. Não comece uma fase com a anterior vermelha.

---

## FASE 1 — `EntityQuery` para itens

### Task 1.1: Generalizar `ChoiceQuery` → `EntityQuery`

**Files:**
- Modify: `src/types/grants.ts:43-46` (interface `ChoiceQuery`)

- [ ] **Step 1: Substituir a interface `ChoiceQuery` pela union `EntityQuery`**

Em `src/types/grants.ts`, troque o bloco atual:
```ts
export interface ChoiceQuery {
  entity: "power";       // extensível futuramente: 'item' | 'spell'
  category?: string[];   // ex.: ['combat', 'destiny']
}
```
por:
```ts
// Query dinâmica de choices: o nó 'choice' busca opções em tempo de resolução
// contra um catálogo. `category` é string[] (NÃO ItemCategory[]) de propósito —
// types/grants.ts não pode importar de constants/items.ts (import circular: items
// já importa Grant daqui). A validação contra ItemCategory vive no queryResolver.
export type EntityQuery =
  | { entity: "power"; category?: string[] }
  | { entity: "item";  category?: string[]; weaponCategory?: "simples" | "marcial"; maxPrice?: number; tags?: string[] }
  | { entity: "spell"; circle?: number; school?: string[] };

// Alias de compatibilidade: o campo existente `query?: ChoiceQuery` segue compilando.
export type ChoiceQuery = EntityQuery;
```

- [ ] **Step 2: Verificar typecheck**

Run: `npx tsc --noEmit`
Expected: 0 erros (o campo `query?: ChoiceQuery` no grant `choice` e em `PendingChoice` continua válido; `entity: "power"` ainda casa).

- [ ] **Step 3: Commit**

```bash
git add src/types/grants.ts
git commit -m "feat(grants): EntityQuery union (item/power/spell) sobre ChoiceQuery"
```

---

### Task 1.2: `resolveEntityQuery` (resolver puro)

**Files:**
- Create: `src/lib/engine/queryResolver.ts`
- Test: `src/lib/engine/queryResolver.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Crie `src/lib/engine/queryResolver.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { resolveEntityQuery, parsePriceTO } from "./queryResolver";
import type { CreationItemDef } from "../constants/items";

const items: Record<string, CreationItemDef> = {
  "Espada Longa": { name: "Espada Longa", category: "weapon", weaponCategory: "marcial", weight: 1, price: "50 TO", equipSlot: "mainHand", description: "" },
  "Adaga":        { name: "Adaga", category: "weapon", weaponCategory: "simples", weight: 0.5, price: "5 TO", equipSlot: "mainHand", description: "" },
  "Cão de Caça":  { name: "Cão de Caça", category: "companion", weight: 0, price: "—", equipSlot: "companion", description: "", tags: ["animal_basico"] },
  "Corda":        { name: "Corda", category: "gear", weight: 1, price: "1 TO", equipSlot: "none", description: "" },
};

describe("parsePriceTO", () => {
  it("parseia '50 TO' → 50 e trata '—' como 0", () => {
    expect(parsePriceTO("50 TO")).toBe(50);
    expect(parsePriceTO("—")).toBe(0);
  });
});

describe("resolveEntityQuery (item)", () => {
  const cat = { items };
  it("filtra por category", () => {
    const out = resolveEntityQuery({ entity: "item", category: ["weapon"] }, cat);
    expect(out.map((g) => (g as { itemId: string }).itemId).sort()).toEqual(["Adaga", "Espada Longa"]);
    expect(out.every((g) => g.type === "item")).toBe(true);
  });
  it("filtra por weaponCategory", () => {
    const out = resolveEntityQuery({ entity: "item", category: ["weapon"], weaponCategory: "marcial" }, cat);
    expect(out.map((g) => (g as { itemId: string }).itemId)).toEqual(["Espada Longa"]);
  });
  it("filtra por maxPrice (item sem preço numérico sempre passa)", () => {
    const out = resolveEntityQuery({ entity: "item", maxPrice: 10 }, cat);
    const ids = out.map((g) => (g as { itemId: string }).itemId);
    expect(ids).toContain("Adaga");      // 5 TO
    expect(ids).toContain("Cão de Caça"); // "—" → 0
    expect(ids).not.toContain("Espada Longa"); // 50 TO
  });
  it("filtra por tags", () => {
    const out = resolveEntityQuery({ entity: "item", tags: ["animal_basico"] }, cat);
    expect(out.map((g) => (g as { itemId: string }).itemId)).toEqual(["Cão de Caça"]);
  });
  it("sem filtros retorna todos como grants 'item'", () => {
    expect(resolveEntityQuery({ entity: "item" }, cat)).toHaveLength(4);
  });
});
```

- [ ] **Step 2: Rodar o teste e ver falhar**

Run: `npx vitest run src/lib/engine/queryResolver.test.ts`
Expected: FAIL — `Cannot find module './queryResolver'`.

- [ ] **Step 3: Implementar `queryResolver.ts`**

Crie `src/lib/engine/queryResolver.ts`:
```ts
// ============================================================
// RESOLVEDOR DE QUERY DE ENTIDADE — converte EntityQuery → Grant[]
// ============================================================
// Puro. Recebe os catálogos por parâmetro (sem import circular com grants.ts).

import type { EntityQuery, Grant } from "../../types/grants";
import type { CreationItemDef } from "../constants/items";
import type { Power } from "../../types/powers";

export interface QueryCatalogs {
  items: Record<string, CreationItemDef>;
  powers?: Power[];
}

// "50 TO" → 50; "1.500 TO" → 1500; "—"/vazio/não-numérico → 0 (sempre passa em maxPrice).
export function parsePriceTO(price: string): number {
  const digits = price.replace(/\./g, "").match(/\d+/);
  return digits ? Number(digits[0]) : 0;
}

export function resolveEntityQuery(query: EntityQuery, catalogs: QueryCatalogs): Grant[] {
  switch (query.entity) {
    case "item": {
      const out: Grant[] = [];
      for (const [itemId, def] of Object.entries(catalogs.items)) {
        if (query.category && !query.category.includes(def.category)) continue;
        if (query.weaponCategory && def.weaponCategory !== query.weaponCategory) continue;
        if (query.maxPrice !== undefined && parsePriceTO(def.price) > query.maxPrice) continue;
        if (query.tags && !query.tags.every((t) => def.tags?.includes(t))) continue;
        out.push({ type: "item", itemId });
      }
      return out;
    }
    case "power": {
      const powers = catalogs.powers ?? [];
      return powers
        .filter((p) => !query.category || query.category.includes(p.category))
        .map((p) => ({ type: "ability", abilityId: p.id }));
    }
    case "spell":
      // Reservado: nenhum consumidor ainda. Implementar quando houver.
      return [];
  }
}
```

- [ ] **Step 4: Rodar o teste e ver passar**

Run: `npx vitest run src/lib/engine/queryResolver.test.ts`
Expected: PASS (todos).

- [ ] **Step 5: Commit**

```bash
git add src/lib/engine/queryResolver.ts src/lib/engine/queryResolver.test.ts
git commit -m "feat(grants): resolveEntityQuery puro (item/power) + parsePriceTO"
```

---

### Task 1.3: Plugar `resolveEntityQuery` no handler `choice`

**Files:**
- Modify: `src/lib/engine/grants.ts:58-68` (`ResolveContext`), `src/lib/engine/grants.ts:269-276` (bloco de query inline)

- [ ] **Step 1: Escrever teste que falha (query de item no choice)**

Adicione ao fim de `src/lib/engine/grants.test.ts` (antes do EOF):
```ts
describe("choice com query de item", () => {
  it("resolve opções de item via itemCatalog para pendingChoices", () => {
    const itemCatalog = {
      "Espada Longa": { name: "Espada Longa", category: "weapon" as const, weaponCategory: "marcial" as const, weight: 1, price: "50 TO", equipSlot: "mainHand" as const, description: "" },
      "Adaga":        { name: "Adaga", category: "weapon" as const, weaponCategory: "simples" as const, weight: 0.5, price: "5 TO", equipSlot: "mainHand" as const, description: "" },
    };
    const grants: Grant[] = [{
      type: "choice", choiceId: "soldado:arma", pick: 1, options: [],
      query: { entity: "item", category: ["weapon"], weaponCategory: "marcial" },
    }];
    const out = resolveGrants(grants, ctx({ itemCatalog }));
    const pending = out.pendingChoices.find((p) => p.choiceId === "soldado:arma");
    expect(pending).toBeDefined();
    expect(pending!.options.map((o) => (o as { itemId: string }).itemId)).toEqual(["Espada Longa"]);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/engine/grants.test.ts -t "query de item"`
Expected: FAIL — `itemCatalog` não existe em `ResolveContext`; opções vazias.

- [ ] **Step 3: Adicionar `itemCatalog` ao `ResolveContext`**

Em `src/lib/engine/grants.ts`, no `ResolveContext` (após `powerCatalog?: Power[];`), adicione:
```ts
  // Catálogo de itens para resolver query { entity: "item" } em choices.
  itemCatalog?: Record<string, import("../constants/items").CreationItemDef>;
```

- [ ] **Step 4: Substituir o bloco de query inline pelo resolver**

Em `src/lib/engine/grants.ts`, importe no topo (junto aos demais imports):
```ts
import { resolveEntityQuery } from "./queryResolver";
```
Depois, no handler `case "choice"`, substitua o bloco atual:
```ts
          let queryOptions: Grant[] = [];
          if (g.query && ctx.powerCatalog) {
            queryOptions = ctx.powerCatalog
              .filter((p) => !g.query!.category || g.query!.category.includes(p.category))
              .map((p) => ({ type: "ability" as const, abilityId: p.id }));
          }
          const allOptions = [...g.options, ...queryOptions];
```
por:
```ts
          let queryOptions: Grant[] = [];
          if (g.query) {
            queryOptions = resolveEntityQuery(g.query, {
              items: ctx.itemCatalog ?? {},
              powers: ctx.powerCatalog,
            });
          }
          const allOptions = [...g.options, ...queryOptions];
```

- [ ] **Step 5: Rodar o teste novo + a suíte do motor**

Run: `npx vitest run src/lib/engine/grants.test.ts`
Expected: PASS (incluindo o teste de power-query pré-existente, agora servido pelo mesmo resolver).

- [ ] **Step 6: Passar `itemCatalog` no pipeline**

Em `src/lib/engine/character.ts`, no `resolveCtx` dentro de `deriveCharacter` (perto da linha 158), adicione `itemCatalog`. Importe no topo:
```ts
import { CREATION_ITEMS } from "../constants/items";
```
e no `resolveCtx`:
```ts
    itemCatalog: CREATION_ITEMS,
```

- [ ] **Step 7: Typecheck + commit**

Run: `npx tsc --noEmit`
Expected: 0 erros.
```bash
git add src/lib/engine/grants.ts src/lib/engine/grants.test.ts src/lib/engine/character.ts
git commit -m "feat(grants): choice.query resolvida via resolveEntityQuery (item+power)"
```

---

### Task 1.4: Origens usam query de item + UI

**Files:**
- Modify: `src/lib/constants/origins.ts` (origens com escolha de arma)
- Modify: `src/components/character-sheet/OriginSelection.tsx` (picker de query)

- [ ] **Step 1: Migrar uma origem para query (Soldado, ou equivalente PT-BR real)**

Em `src/lib/constants/origins.ts`, na origem com escolha de arma marcial (confirmar o id real; o spec usa "Soldado"/"Guarda"), troque o `choice` de opções fixas de arma pelo grant com query:
```ts
{ type: "choice", choiceId: "<id>:arma-marcial", pick: 1, options: [],
  query: { entity: "item", category: ["weapon"], weaponCategory: "marcial" } },
```
Aplique o mesmo aos TODOs de "arma marcial/exótica qualquer" já marcados no arquivo (Gladiador, Escravo, Forasteiro, Capanga, Guarda) com a `category`/`weaponCategory` adequada.

- [ ] **Step 2: Renderizar opções de query no picker**

Em `src/components/character-sheet/OriginSelection.tsx`, importe o resolver e o catálogo:
```ts
import { resolveEntityQuery } from "../../lib/engine/queryResolver";
import { CREATION_ITEMS } from "../../lib/constants/items";
```
Onde a UI lê `pendingChoices`/benefícios, para um choice cujo `query?.entity === "item"`, gere as opções com:
```ts
const itemOptions = choice.query
  ? resolveEntityQuery(choice.query, { items: CREATION_ITEMS })
  : [];
```
e renderize cada `itemOptions[i]` (itemId) como botão; ao clicar, grave a escolha via `resolveChoice(choice.choiceId, [opçãoEscolhida])` (mesma store já usada para benefícios).

- [ ] **Step 3: Verificação manual + typecheck**

Run: `npx tsc --noEmit` → 0 erros.
Manual: adicionar uma arma marcial nova em `CREATION_ITEMS` (`category:"weapon", weaponCategory:"marcial"`) e abrir a etapa de Origem com a origem migrada — a arma nova aparece como opção sem editar `origins.ts`.

- [ ] **Step 4: Commit**

```bash
git add src/lib/constants/origins.ts src/components/character-sheet/OriginSelection.tsx
git commit -m "feat(origins): escolha de arma via EntityQuery de item + picker na UI"
```

---

## FASE 2 — Tipos especiais + tags

### Task 2.1: Estender `ItemCategory`, `EquipSlot` e `CreationItemDef`

**Files:**
- Modify: `src/lib/constants/items.ts:7` (`ItemCategory`), `:11-36` (`EquipSlot` + labels), `:48-76` (`CreationItemDef`)

- [ ] **Step 1: Estender os tipos**

Em `src/lib/constants/items.ts`:
```ts
export type ItemCategory = "weapon" | "armor" | "shield" | "gear" | "companion" | "mount" | "vehicle";
```
No `EquipSlot`, adicione antes de `"none"`:
```ts
  | "companion"     // Companheiro animal
  | "mount"         // Montaria
  | "vehicle"       // Veículo
```
No `EQUIP_SLOT_LABEL`, adicione:
```ts
  companion:    "Companheiro",
  mount:        "Montaria",
  vehicle:      "Veículo",
```
No `CreationItemDef`, adicione os campos:
```ts
  // Tags livres para query (ex.: ["animal_basico", "montaria_basica"]).
  tags?: string[];
  // Espaços de carga que um mount/vehicle transporta (Fase 3).
  cargoCapacity?: number;
  // Bônus portados pelo item enquanto equipado/no slot (Fase 4).
  grants?: Grant[];
```
Importe `Grant` no topo do arquivo (se ainda não importado):
```ts
import type { Grant } from "../../types/grants";
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: 0 erros (todos os campos novos são opcionais; `EQUIP_SLOT_LABEL` é `Record<EquipSlot,…>` então o compilador exige os 3 labels novos — já adicionados).

- [ ] **Step 3: Commit**

```bash
git add src/lib/constants/items.ts
git commit -m "feat(items): categorias companion/mount/vehicle, slots dedicados, tags/cargoCapacity/grants"
```

---

### Task 2.2: Catálogo `companions.ts` + merge em `CREATION_ITEMS`

**Files:**
- Create: `src/lib/constants/companions.ts`
- Modify: `src/lib/constants/items.ts` (export de `CREATION_ITEMS`)
- Test: `src/lib/constants/companions.test.ts`

- [ ] **Step 1: Escrever teste que falha**

Crie `src/lib/constants/companions.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { COMPANIONS } from "./companions";
import { CREATION_ITEMS } from "./items";

describe("COMPANIONS", () => {
  it("toda entrada tem category companion/mount/vehicle e equipSlot correspondente", () => {
    for (const [id, def] of Object.entries(COMPANIONS)) {
      expect(["companion", "mount", "vehicle"]).toContain(def.category);
      expect(def.equipSlot).toBe(def.category);
      expect(def.weight).toBe(0); // não pesam na carga pessoal
    }
  });
  it("é mesclado em CREATION_ITEMS (lookups existentes seguem válidos)", () => {
    const firstId = Object.keys(COMPANIONS)[0];
    expect(CREATION_ITEMS[firstId]).toBe(COMPANIONS[firstId]);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/constants/companions.test.ts`
Expected: FAIL — `Cannot find module './companions'`.

- [ ] **Step 3: Criar `companions.ts` (estrutura; valores T20 preenchidos pelo dev e revisados pelo usuário)**

Crie `src/lib/constants/companions.ts`:
```ts
// ============================================================
// COMPANIONS / MOUNTS / VEHICLES — Tormenta20
// Valores do livro; revisar com o usuário. weight:0 (fora da carga pessoal).
// ============================================================
import type { CreationItemDef } from "./items";

export const COMPANIONS: Record<string, CreationItemDef> = {
  "Cão de Caça": {
    name: "Cão de Caça", category: "companion", equipSlot: "companion",
    weight: 0, price: "—", tags: ["animal_basico"],
    description: "Companheiro animal treinado para caça.",
    grants: [
      { type: "skillBonus", skill: "Percepção", value: 2, bonusType: "parceiro" },
      { type: "skillBonus", skill: "Sobrevivência", value: 2, bonusType: "parceiro" },
    ],
  },
  "Cavalo": {
    name: "Cavalo", category: "mount", equipSlot: "mount",
    weight: 0, price: "—", tags: ["animal_basico", "montaria_basica"],
    cargoCapacity: 10,
    description: "Montaria comum.",
    grants: [{ type: "movement", mode: "walk", value: 12, bonusType: "montaria" }],
  },
  "Carroça": {
    name: "Carroça", category: "vehicle", equipSlot: "vehicle",
    weight: 0, price: "—", tags: ["veiculo_terrestre"], cargoCapacity: 50,
    description: "Veículo de carga puxado por animal.",
  },
  // TODO(dev): completar com pônei, trobo, animal de fazenda, etc. (dados do livro).
};
```
> Nota: `skillBonus` e `bonusType` em `movement` só passam no typecheck após a Fase 4 (Task 4.1). Se implementar Fase 2 isolada antes da 4, deixe os `grants` comentados e reative na Task 4.5. Em execução sequencial completa, a Fase 4 vem depois mas o catálogo só é *consumido* após ela — o typecheck do campo `grants?: Grant[]` exige que `skillBonus` exista no union. **Portanto: execute a Task 4.1 (tipos) imediatamente após esta task**, ou mantenha `grants` comentado aqui e descomente na Task 4.5.

- [ ] **Step 4: Mesclar em `CREATION_ITEMS`**

Em `src/lib/constants/items.ts`, importe e mescle. Renomeie o objeto literal atual `export const CREATION_ITEMS = {…}` para `const BASE_ITEMS: Record<string, CreationItemDef> = {…}` e, ao final do arquivo, adicione:
```ts
import { COMPANIONS } from "./companions";
export const CREATION_ITEMS: Record<string, CreationItemDef> = { ...BASE_ITEMS, ...COMPANIONS };
```

- [ ] **Step 5: Rodar testes + typecheck**

Run: `npx vitest run src/lib/constants/companions.test.ts`
Expected: PASS.
Run: `npx tsc --noEmit` → 0 erros (assumindo Task 4.1 já feita, ou `grants` comentado).

- [ ] **Step 6: Commit**

```bash
git add src/lib/constants/companions.ts src/lib/constants/items.ts src/lib/constants/companions.test.ts
git commit -m "feat(items): catálogo COMPANIONS mesclado em CREATION_ITEMS"
```

---

### Task 2.3: Amigo dos Animais + Fazendeiro via query

**Files:**
- Modify: `src/lib/constants/origins.ts` (amigo-dos-animais, fazendeiro)

- [ ] **Step 1: Migrar Amigo dos Animais**

Em `src/lib/constants/origins.ts`, na origem `amigo-dos-animais`, troque o choice de item fixo (`item-inicial` com Cão/Cavalo/Trobo) por:
```ts
{ type: "choice", choiceId: "amigo-dos-animais:companheiro", pick: 1, options: [],
  query: { entity: "item", category: ["companion", "mount"], tags: ["animal_basico"] } },
```

- [ ] **Step 2: Migrar Fazendeiro**

Na origem do fazendeiro (confirmar id real), use dois choices:
```ts
{ type: "choice", choiceId: "fazendeiro:veiculo", pick: 1, options: [],
  query: { entity: "item", category: ["vehicle"] } },
{ type: "choice", choiceId: "fazendeiro:animal", pick: 1, options: [],
  query: { entity: "item", category: ["companion", "mount"] } },
```

- [ ] **Step 3: Verificação manual + typecheck**

Run: `npx tsc --noEmit` → 0 erros.
Manual: adicionar um animal taggeado `animal_basico` em `companions.ts` → aparece como opção do Amigo dos Animais sem editar `origins.ts`.

- [ ] **Step 4: Commit**

```bash
git add src/lib/constants/origins.ts
git commit -m "feat(origins): Amigo dos Animais e Fazendeiro via EntityQuery de companion/vehicle"
```

---

## FASE 3 — Slots, carga, cargo por instância, UI

### Task 3.1: Excluir companion/mount/vehicle da carga pessoal

**Files:**
- Modify: `src/lib/engine/character.ts:186` (`spacesUsed`)
- Test: `src/lib/engine/character.test.ts`

- [ ] **Step 1: Escrever teste que falha**

Em `src/lib/engine/character.test.ts`, adicione um caso que monta um `DeriveInput` com um item normal (espaço 1) e um companion (category "companion") no `inventory` e espera que `currentLoad` conte só o item normal. Use o helper de input já existente no arquivo; o asserto-chave:
```ts
it("companion/mount/vehicle não contam na carga pessoal", () => {
  // helper `input(over)` já existe no arquivo (linha 15)
  const d = deriveCharacter(input({
    inventory: [
      { spaces: 1, category: "gear" },
      { spaces: 1, category: "companion" },
    ],
  }));
  expect(d.currentLoad).toBe(1); // só o gear
});
```
Nota: o campo `inventory` de `DeriveInput` ganha `category?` na Step 3 desta task; antes disso o TS pode reclamar do literal — esperado até implementar.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/engine/character.test.ts -t "não contam na carga"`
Expected: FAIL — `currentLoad` = 2 (conta o companion).

- [ ] **Step 3: Implementar o filtro**

Em `src/lib/engine/character.ts`, ajuste o tipo de `DeriveInput.inventory` para incluir `category` e filtre. Troque (linha ~95):
```ts
  inventory: { spaces?: number }[];       // mochila + equipados
```
por:
```ts
  inventory: { spaces?: number; category?: string }[];   // mochila + equipados
```
E o cálculo (linha ~186):
```ts
  const spacesUsed = input.inventory.reduce((sum, it) => sum + itemSpaces(it), 0);
```
por:
```ts
  const CARRIED_OUTSIDE = new Set(["companion", "mount", "vehicle"]);
  const spacesUsed = input.inventory
    .filter((it) => !CARRIED_OUTSIDE.has(it.category ?? ""))
    .reduce((sum, it) => sum + itemSpaces(it), 0);
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/engine/character.test.ts`
Expected: PASS (novo + os existentes).

- [ ] **Step 5: Commit**

```bash
git add src/lib/engine/character.ts src/lib/engine/character.test.ts
git commit -m "feat(carga): companion/mount/vehicle fora do cálculo de carga pessoal"
```

---

### Task 3.2: `splitGrantedItems` — roteamento grant→slot

**Files:**
- Modify: `src/lib/engine/inventory.ts`
- Test: `src/lib/engine/inventory.test.ts`

- [ ] **Step 1: Escrever teste que falha**

Adicione a `src/lib/engine/inventory.test.ts`:
```ts
import { splitGrantedItems } from "./inventory";

describe("splitGrantedItems", () => {
  it("roteia companion/mount/vehicle para slots e o resto para o pool", () => {
    // requer que os ids resolvam no catálogo; usa companions já cadastrados
    const resolved = { items: [
      { itemId: "Cão de Caça", qty: 1 },
      { itemId: "arcana-grimorio", qty: 1 },
    ] } as unknown as import("./grants").ResolvedGrants;
    const { pool, slots } = splitGrantedItems(resolved);
    expect(slots.companion?.name).toBe("Cão de Caça");
    expect(pool.some((i) => i.name === "Grimório")).toBe(true);
    expect(pool.some((i) => i.category === "companion")).toBe(false);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/engine/inventory.test.ts -t "splitGrantedItems"`
Expected: FAIL — `splitGrantedItems` não existe.

- [ ] **Step 3: Implementar `splitGrantedItems`**

Em `src/lib/engine/inventory.ts`, adicione (reusando `grantedCreationItems`):
```ts
import type { EquipSlot } from "../constants/items";

const SLOT_CATEGORIES = new Set(["companion", "mount", "vehicle"]);

// Separa os itens DERIVADOS de grants: companion/mount/vehicle vão para o slot
// dedicado (nunca para o pool/mochila → não contam carga); o resto, para o pool.
export function splitGrantedItems(
  resolved: ResolvedGrants
): { pool: CreationItem[]; slots: Partial<Record<EquipSlot, CreationItem>> } {
  const pool: CreationItem[] = [];
  const slots: Partial<Record<EquipSlot, CreationItem>> = {};
  for (const item of grantedCreationItems(resolved)) {
    if (SLOT_CATEGORIES.has(item.category)) {
      slots[item.category as EquipSlot] = item; // último vence (1 por slot)
    } else {
      pool.push(item);
    }
  }
  return { pool, slots };
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/engine/inventory.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/engine/inventory.ts src/lib/engine/inventory.test.ts
git commit -m "feat(inventory): splitGrantedItems roteia companion/mount/vehicle p/ slots"
```

---

### Task 3.3: Store — `vehicleStorage` por instância + ações de cargo

**Files:**
- Modify: `src/store/character-store.ts` (estado + ações)
- Test: `src/store/character-store.test.ts`

- [ ] **Step 1: Escrever teste que falha**

Em `src/store/character-store.test.ts`, adicione:
```ts
it("moveToVehicle move item da mochila para o cargo da instância e de volta no unequip", () => {
  const s = useCharacterStore.getState();
  // prepara: um item no pool e um veículo equipado
  s.setCreationInventory([{ name: "Caixa", instanceId: "u-1", category: "gear", weight: 1, price: "—", equipSlot: "none", description: "" } as any]);
  s.equipItem({ name: "Carroça", instanceId: "v-1", category: "vehicle", weight: 0, price: "—", equipSlot: "vehicle", cargoCapacity: 50, description: "" } as any, "vehicle");
  s.moveToVehicle("u-1", "v-1");
  expect(useCharacterStore.getState().vehicleStorage["v-1"].some((i) => i.instanceId === "u-1")).toBe(true);
  expect(useCharacterStore.getState().creationInventory.some((i) => i.instanceId === "u-1")).toBe(false);
  // desequipar derrama de volta
  s.unequipItem("vehicle");
  expect(useCharacterStore.getState().creationInventory.some((i) => i.instanceId === "u-1")).toBe(true);
  expect(useCharacterStore.getState().vehicleStorage["v-1"]).toBeUndefined();
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/store/character-store.test.ts -t "moveToVehicle"`
Expected: FAIL — `vehicleStorage`/`moveToVehicle` não existem.

- [ ] **Step 3: Adicionar estado e ações**

Em `src/store/character-store.ts`:
- Na interface `CharacterState`, adicione:
```ts
  // Cargo por instância de mount/vehicle equipado: instanceId → itens carregados.
  vehicleStorage: Record<string, CreationItem[]>;
  moveToVehicle: (itemInstanceId: string, vehicleInstanceId: string) => void;
  removeFromVehicle: (itemInstanceId: string, vehicleInstanceId: string) => void;
```
- No estado inicial (junto de `equippedItems: {}`):
```ts
    vehicleStorage: {},
```
- Implemente as ações:
```ts
    moveToVehicle: (itemInstanceId, vehicleInstanceId) =>
      set((state) => {
        const idx = state.creationInventory.findIndex((i) => i.instanceId === itemInstanceId);
        if (idx === -1) return;
        const [item] = state.creationInventory.splice(idx, 1);
        (state.vehicleStorage[vehicleInstanceId] ??= []).push(item);
      }),
    removeFromVehicle: (itemInstanceId, vehicleInstanceId) =>
      set((state) => {
        const list = state.vehicleStorage[vehicleInstanceId];
        if (!list) return;
        const idx = list.findIndex((i) => i.instanceId === itemInstanceId);
        if (idx === -1) return;
        const [item] = list.splice(idx, 1);
        state.creationInventory.push(item);
      }),
```
- Em `unequipItem` (existente), antes de `delete state.equippedItems[slot]`, derrame o cargo da instância desequipada de volta para a mochila:
```ts
        const removed = state.equippedItems[slot];
        if (removed && state.vehicleStorage[removed.instanceId]) {
          state.creationInventory.push(...state.vehicleStorage[removed.instanceId]);
          delete state.vehicleStorage[removed.instanceId];
        }
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/store/character-store.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/store/character-store.ts src/store/character-store.test.ts
git commit -m "feat(store): vehicleStorage por instância + mover cargo + derramar no unequip"
```

---

### Task 3.4: `CompanionSlots.tsx` — UI "Aliados & Veículos"

**Files:**
- Create: `src/components/inventory/CompanionSlots.tsx`
- Modify: o container de inventário que renderiza os slots (ex.: `EquipmentSheet.tsx` ou `InventoryManager.tsx` — inserir `<CompanionSlots />`)

- [ ] **Step 1: Criar o componente**

Crie `src/components/inventory/CompanionSlots.tsx` (presentacional; lê store):
```tsx
"use client";
import { useCharacterStore } from "../../store/character-store";
import { EQUIP_SLOT_LABEL } from "../../lib/constants/items";

const SPECIAL_SLOTS = ["companion", "mount", "vehicle"] as const;
const PLACEHOLDER: Record<(typeof SPECIAL_SLOTS)[number], string> = {
  companion: "🐾", mount: "🐴", vehicle: "🛞",
};

export function CompanionSlots() {
  const equipped = useCharacterStore((s) => s.equippedItems);
  const storage  = useCharacterStore((s) => s.vehicleStorage);

  return (
    <section className="rounded-xl border border-line bg-canvas p-5">
      <h3 className="font-serif text-lg font-bold text-brand mb-3">Aliados & Veículos</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {SPECIAL_SLOTS.map((slot) => {
          const item = equipped[slot];
          return (
            <div key={slot} className="rounded-lg border border-line bg-surface p-3">
              <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-1">
                {EQUIP_SLOT_LABEL[slot]}
              </p>
              {item ? (
                <div>
                  <p className="font-serif text-sm text-ink">{item.name}</p>
                  {item.cargoCapacity ? (
                    <CargoPanel
                      items={storage[item.instanceId] ?? []}
                      capacity={item.cargoCapacity}
                    />
                  ) : null}
                </div>
              ) : (
                <p className="text-2xl opacity-40">{PLACEHOLDER[slot]}</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function CargoPanel({ items, capacity }: { items: { name: string; spaces?: number }[]; capacity: number }) {
  const used = items.reduce((s, i) => s + (i.spaces ?? 1), 0);
  return (
    <div className="mt-2">
      <p className="text-[10px] font-sans text-inkSoft">Carga: {used} / {capacity} espaços</p>
      <ul className="mt-1 space-y-0.5">
        {items.map((i) => (
          <li key={i.name} className="text-[11px] font-sans text-ink">{i.name}</li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 2: Inserir no container de inventário**

No componente que monta a etapa de inventário/equipamento (ex.: `src/components/character-sheet/EquipmentSheet.tsx`), importe e renderize `<CompanionSlots />` numa seção própria.

- [ ] **Step 3: Verificação manual + typecheck**

Run: `npx tsc --noEmit` → 0 erros.
Manual: equipar um companion/veículo e ver a seção "Aliados & Veículos" mostrar o item; veículo mostra painel `X / capacidade`.

- [ ] **Step 4: Commit**

```bash
git add src/components/inventory/CompanionSlots.tsx src/components/character-sheet/EquipmentSheet.tsx
git commit -m "feat(ui): CompanionSlots (Aliados & Veículos) com cargo por instância"
```

---

## FASE 4 — Bônus reativos + stacking por `bonusType`

### Task 4.1: Tipos — grant `skillBonus` + `bonusType` opcional

**Files:**
- Modify: `src/types/grants.ts` (union `Grant`)

- [ ] **Step 1: Estender o union `Grant`**

Em `src/types/grants.ts`:
- Adicione `bonusType?: string` aos grants `attribute`, `defense`, `movement`:
```ts
  | { type: "attribute"; attr: AttrKey; value: number; bonusType?: string }
  ...
  | { type: "movement"; mode: MovementMode; value: number; ignoreLoadPenalty?: boolean; bonusType?: string }
  ...
  | { type: "defense"; value: Scaled; bonusType?: string }
```
- Adicione o novo grant (perto de `skillChoice`):
```ts
  // Bônus NUMÉRICO de perícia (≠ 'skill', que só TREINA). value escalável.
  // bonusType: mesmo tipo NÃO acumula (vale o maior); ausente/tipos distintos somam.
  | { type: "skillBonus"; skill: SkillKey; value: Scaled; bonusType?: string }
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: erros ESPERADOS em `grants.ts` (switch não-exaustivo: falta `case "skillBonus"`). Confirmam que o próximo passo é necessário. Nenhum erro em outros arquivos.

- [ ] **Step 3: Commit**

```bash
git add src/types/grants.ts
git commit -m "feat(grants): grant skillBonus + bonusType opcional em attribute/defense/movement"
```

---

### Task 4.2: Resolver — buckets typed + `collapseTyped`

**Files:**
- Modify: `src/lib/engine/grants.ts` (`ResolvedGrants`, `emptyResolved`, `apply`, `mergeResolved`)
- Test: `src/lib/engine/grants.test.ts`

- [ ] **Step 1: Escrever testes que falham**

Adicione a `src/lib/engine/grants.test.ts`:
```ts
import { collapseTyped } from "./grants";

describe("stacking por bonusType", () => {
  it("collapseTyped soma os máximos por tipo", () => {
    expect(collapseTyped({ parceiro: 2, magia: 1 })).toBe(3);
    expect(collapseTyped({})).toBe(0);
  });
  it("mesmo bonusType de perícia → vale o maior", () => {
    const g: Grant[] = [
      { type: "skillBonus", skill: "Percepção", value: 2, bonusType: "parceiro" },
      { type: "skillBonus", skill: "Percepção", value: 1, bonusType: "parceiro" },
    ];
    const out = resolveGrants(g, ctx());
    expect(collapseTyped(out.typedBonuses.skill["Percepção"] ?? {})).toBe(2);
  });
  it("tipos distintos de perícia → somam", () => {
    const g: Grant[] = [
      { type: "skillBonus", skill: "Percepção", value: 2, bonusType: "parceiro" },
      { type: "skillBonus", skill: "Percepção", value: 1, bonusType: "magia" },
    ];
    const out = resolveGrants(g, ctx());
    expect(collapseTyped(out.typedBonuses.skill["Percepção"] ?? {})).toBe(3);
  });
  it("defense com bonusType entra em typedBonuses.defense, não em defenseBonus", () => {
    const g: Grant[] = [{ type: "defense", value: 2, bonusType: "armadura-natural" }];
    const out = resolveGrants(g, ctx());
    expect(out.defenseBonus).toBe(0);
    expect(collapseTyped(out.typedBonuses.defense)).toBe(2);
  });
  it("defense SEM bonusType continua somando em defenseBonus (não-regressão)", () => {
    const g: Grant[] = [{ type: "defense", value: 2 }];
    const out = resolveGrants(g, ctx());
    expect(out.defenseBonus).toBe(2);
    expect(collapseTyped(out.typedBonuses.defense)).toBe(0);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/engine/grants.test.ts -t "bonusType"`
Expected: FAIL — `collapseTyped`/`typedBonuses` não existem.

- [ ] **Step 3: Adicionar a estrutura `typedBonuses` e `collapseTyped`**

Em `src/lib/engine/grants.ts`:
- No `ResolvedGrants`, adicione:
```ts
  // Bônus tipados (Fase 4): mesmo bonusType não acumula (max); colapsados no
  // pipeline. bucket = bonusType → maior valor daquele tipo.
  typedBonuses: {
    skill: Record<string, Record<string, number>>;       // skillName → bonusType → max
    defense: Record<string, number>;                      // bonusType → max
    movement: Partial<Record<MovementMode, Record<string, number>>>;
    attribute: Partial<Record<AttrKey, Record<string, number>>>;
  };
```
- Em `emptyResolved()`, inicialize:
```ts
    typedBonuses: { skill: {}, defense: {}, movement: {}, attribute: {} },
```
- Adicione o helper exportado (perto de `resolveScaled`):
```ts
// Colapsa um bucket de bonusType→valor: cada tipo já guarda seu máximo, então
// somar os valores dá "stack entre tipos, max dentro do tipo".
export function collapseTyped(bucket: Record<string, number>): number {
  let total = 0;
  for (const v of Object.values(bucket)) total += v;
  return total;
}

// Aplica um bônus tipado a um bucket: mantém o MAIOR por bonusType.
function putTyped(bucket: Record<string, number>, bonusType: string, value: number): void {
  bucket[bonusType] = Math.max(bucket[bonusType] ?? -Infinity, value);
}
```
- No `apply`, adicione o `case "skillBonus"` e roteie os bônus tipados de attribute/defense/movement. Para o `case "attribute"` existente:
```ts
      case "attribute":
        if (g.bonusType) {
          const bucket = (out.typedBonuses.attribute[g.attr] ??= {});
          putTyped(bucket, g.bonusType, g.value);
        } else {
          out.attributes[g.attr] = (out.attributes[g.attr] ?? 0) + g.value;
        }
        break;
```
Para `defense`:
```ts
      case "defense":
        if (g.bonusType) putTyped(out.typedBonuses.defense, g.bonusType, resolveScaled(g.value, ctx.level));
        else out.defenseBonus += resolveScaled(g.value, ctx.level);
        break;
```
Para `movement` (mantém max-by-mode untyped; typed vai pro bucket):
```ts
      case "movement": {
        if (g.bonusType) {
          const bucket = (out.typedBonuses.movement[g.mode] ??= {});
          putTyped(bucket, g.bonusType, g.value);
          break;
        }
        const prev = out.movement[g.mode];
        if (!prev || g.value > prev.value) {
          out.movement[g.mode] = { value: g.value, ignoreLoadPenalty: g.ignoreLoadPenalty ?? false };
        }
        break;
      }
```
Novo case:
```ts
      case "skillBonus": {
        const v = resolveScaled(g.value, ctx.level);
        const bucket = (out.typedBonuses.skill[g.skill] ??= {});
        if (g.bonusType) putTyped(bucket, g.bonusType, v);
        else putTyped(bucket, `__untyped_${g.skill}_${Object.keys(bucket).length}`, v); // untyped sempre soma
        break;
      }
```
- Em `mergeResolved`, funda os buckets por `max`. Adicione (dentro do loop `for (const p of parts)`):
```ts
    for (const [sk, b] of Object.entries(p.typedBonuses.skill)) {
      const dst = (out.typedBonuses.skill[sk] ??= {});
      for (const [bt, v] of Object.entries(b)) putTyped(dst, bt, v);
    }
    for (const [bt, v] of Object.entries(p.typedBonuses.defense)) putTyped(out.typedBonuses.defense, bt, v);
    for (const [mode, b] of Object.entries(p.typedBonuses.movement) as [MovementMode, Record<string, number>][]) {
      const dst = (out.typedBonuses.movement[mode] ??= {});
      for (const [bt, v] of Object.entries(b)) putTyped(dst, bt, v);
    }
    for (const [attr, b] of Object.entries(p.typedBonuses.attribute) as [AttrKey, Record<string, number>][]) {
      const dst = (out.typedBonuses.attribute[attr] ??= {});
      for (const [bt, v] of Object.entries(b)) putTyped(dst, bt, v);
    }
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/engine/grants.test.ts`
Expected: PASS (novos + todos os existentes; o switch volta a ser exaustivo).

- [ ] **Step 5: Typecheck + commit**

Run: `npx tsc --noEmit` → 0 erros.
```bash
git add src/lib/engine/grants.ts src/lib/engine/grants.test.ts
git commit -m "feat(grants): buckets typedBonuses + collapseTyped (max-within-type, stack-across)"
```

---

### Task 4.3: Consumir bônus tipados em skill/defesa/movimento

**Files:**
- Modify: `src/lib/engine/character.ts` (skillModifiers ~249, effectiveDefenseBonus ~228, movement)
- Test: `src/lib/engine/character.test.ts`

- [ ] **Step 1: Escrever teste que falha**

Em `src/lib/engine/character.test.ts`, usando o helper `input(over)`:
```ts
describe("bônus tipado consumido na ficha", () => {
  it("skillBonus soma na perícia (diferença exata)", () => {
    const sem = deriveCharacter(input({}));
    const com = deriveCharacter(input({
      grants: [{ type: "skillBonus", skill: "Percepção", value: 2, bonusType: "parceiro" }],
    }));
    expect(com.skillModifiers["Percepção"] - sem.skillModifiers["Percepção"]).toBe(2);
  });
  it("defense com bonusType soma na Defesa final", () => {
    const sem = deriveCharacter(input({}));
    const com = deriveCharacter(input({
      grants: [{ type: "defense", value: 2, bonusType: "armadura-natural" }],
    }));
    expect(com.defense - sem.defense).toBe(2);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/engine/character.test.ts -t "bônus tipado"`
Expected: FAIL — o bônus não é consumido ainda.

- [ ] **Step 3: Consumir nos sítios de cálculo**

Em `src/lib/engine/character.ts`:
- Importe `collapseTyped` de `./grants`.
- No loop de `skillModifiers` (~250), após calcular `mod`, some o bônus tipado da perícia:
```ts
    mod += collapseTyped(resolved.typedBonuses.skill[sk.name] ?? {});
```
- Em `effectiveDefenseBonus` (~228), some os tipados de defesa (incluindo os vindos de condicionais, se aplicável):
```ts
  const effectiveDefenseBonus =
    resolved.defenseBonus + condResolved.defenseBonus +
    collapseTyped(resolved.typedBonuses.defense) + collapseTyped(condResolved.typedBonuses.defense);
```
- Movimento: ao montar o deslocamento final a partir de `resolved.movement`, para cada modo, considere `max(untyped, collapseTyped(typedBonuses.movement[mode]))`. (Se o deslocamento hoje não é exposto em `DerivedCharacter`, adicione o fold onde `resolved.movement` é lido pela ficha; se não há consumidor ainda, deixe documentado e cubra só skill/defesa neste passo.)

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/engine/character.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/engine/character.ts src/lib/engine/character.test.ts
git commit -m "feat(ficha): consome bônus tipados em perícia e defesa (stacking por tipo)"
```

---

### Task 4.4: Itens equipados da criação alimentam o pipeline

**Files:**
- Modify: `src/lib/engine/sources.ts` (`creationItemGrants`)
- Modify: `src/lib/engine/character.ts` (`collectGrants` + `useDerivedCharacter`)
- Test: `src/lib/engine/sources.test.ts`

- [ ] **Step 1: Escrever teste que falha**

Em `src/lib/engine/sources.test.ts`, adicione:
```ts
import { creationItemGrants } from "./sources";

describe("creationItemGrants", () => {
  it("emite os grants do item de criação (ou [] se ausente)", () => {
    const def = { name: "Cão", category: "companion", weight: 0, price: "—", equipSlot: "companion", description: "",
      grants: [{ type: "skillBonus", skill: "Percepção", value: 2, bonusType: "parceiro" }] } as any;
    expect(creationItemGrants(def)).toHaveLength(1);
    expect(creationItemGrants({ name: "X" } as any)).toEqual([]);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/engine/sources.test.ts -t "creationItemGrants"`
Expected: FAIL — função não existe.

- [ ] **Step 3: Implementar `creationItemGrants` + wire**

Em `src/lib/engine/sources.ts`:
```ts
import type { CreationItemDef } from "../constants/items";

// Grants portados por um item da CAMADA DE CRIAÇÃO (companion/arma/etc.).
export function creationItemGrants(def: CreationItemDef): Grant[] {
  return def.grants ?? [];
}
```
Em `src/lib/engine/character.ts`, `collectGrants`:
- Adicione o parâmetro:
```ts
  equippedCreationItems?: CreationItemDef[];
```
- Antes do `return grants;`:
```ts
  for (const def of args.equippedCreationItems ?? []) grants.push(...creationItemGrants(def));
```
- Importe `creationItemGrants` e `CreationItemDef`.
Em `useDerivedCharacter`, passe os itens equipados da store:
```ts
    equippedCreationItems: Object.values(equippedItems).filter(Boolean) as CreationItemDef[],
```
(`equippedItems` já é uma dependência do `useMemo`.)

- [ ] **Step 4: Rodar e ver passar + typecheck**

Run: `npx vitest run src/lib/engine/sources.test.ts`
Expected: PASS.
Run: `npx tsc --noEmit` → 0 erros.

- [ ] **Step 5: Commit**

```bash
git add src/lib/engine/sources.ts src/lib/engine/character.ts src/lib/engine/sources.test.ts
git commit -m "feat(grants): itens equipados da criação (incl. companion/mount/vehicle) alimentam o pipeline"
```

---

### Task 4.5: Reativar grants no catálogo de companions + verificação fim-a-fim

**Files:**
- Modify: `src/lib/constants/companions.ts` (descomentar `grants` se foram comentados na Task 2.2)

- [ ] **Step 1: Garantir grants ativos**

Em `src/lib/constants/companions.ts`, confirme que cada companion/mount tem seus `grants` (Cão → +2 Percepção/Sobrevivência `parceiro`; Cavalo → movimento `montaria`). Se foram comentados na Fase 2, descomente agora.

- [ ] **Step 2: Verificação manual fim-a-fim (critério de aceite do MD)**

Run: `npx tsc --noEmit` → 0 erros. `npm run build` → sucesso.
Manual na ficha:
- Equipar **Cão de Caça** → Percepção e Sobrevivência sobem +2 **na hora**.
- Desequipar → voltam **na hora** (reatividade Zustand).
- Equipar dois aliados com o mesmo `bonusType` na mesma perícia → vale **só o maior** (não soma).

- [ ] **Step 3: Suíte completa**

Run: `npx vitest run`
Expected: tudo verde.
```bash
git add src/lib/constants/companions.ts
git commit -m "feat(companions): bônus reativos ativos (Cão +2 Percepção/Sobrevivência, etc.)"
```

---

## Verificação Final (após todas as tarefas)

- [ ] `npx tsc --noEmit` → 0 erros
- [ ] `npx vitest run` → todos verdes
- [ ] `npm run build` → sucesso
- [ ] Critérios de aceite do spec:
  - Fase 1: arma marcial nova em `CREATION_ITEMS` aparece no Soldado sem editar `origins.ts`.
  - Fase 2: animal taggeado `animal_basico` novo aparece no Amigo dos Animais sem editar `origins.ts`.
  - Fase 3: companion/mount/vehicle fora da carga; cargo por instância respeita capacidade; spill no unequip.
  - Fase 4: equipar Cão → +2 na hora; desequipar remove na hora; mesmo `bonusType` não acumula.
- [ ] Não-regressão: nenhum grant sem `bonusType` mudou de comportamento (coberto pelos testes de regressão da Task 4.2).
