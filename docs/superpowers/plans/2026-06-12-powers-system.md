# Powers System — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Conectar o catálogo de poderes existente ao Motor de Grants, popular os `grants` das origens e fazer a seleção de benefícios escrever em `resolvedChoices` (em vez do `originBenefits` legado).

**Architecture:** O resolver de grants ganha suporte a `query` dinâmica via `ResolveContext.powerCatalog`; os poderes são injetados em `abilityDefs` no pipeline de derivação para que seus grants sejam expandidos automaticamente. As origens passam a declarar `grants` direto (escolhas mistas skill + ability), e a store conecta o toggle de benefícios a `resolvedChoices`.

**Tech Stack:** TypeScript, Zustand + Immer, Vitest, React (Next.js)

---

## File Map

| Arquivo | Ação |
|---|---|
| `src/types/grants.ts` | Adicionar `query?` a `PendingChoice` |
| `src/lib/engine/grants.ts` | `ResolveContext.powerCatalog`; query aditiva em `case "choice"` |
| `src/lib/engine/grants.test.ts` | Novos testes de resolução com query |
| `src/lib/engine/character.ts` | `DeriveInput.powerCatalog`; mescla GENERAL_POWERS em abilityDefs |
| `src/lib/engine/character.test.ts` | Teste de power via choice em origin |
| `src/lib/constants/origins.ts` | Popular `grants` em todas as origens com conteúdo |
| `src/lib/engine/sources.ts` | `originGrants` usa `origin.grants` quando disponível |
| `src/store/character-store.ts` | Migrar `toggleOriginBenefit` → grava em `resolvedChoices`; remover `originBenefits` |
| `src/components/character-sheet/OriginSelection.tsx` | Derivar `isSelected`/`benefitCount` de `resolvedChoices` |

---

## Task 1: `PendingChoice.query` em `types/grants.ts`

**Files:**
- Modify: `src/types/grants.ts`

Nenhum test novo necessário para mudança de tipo puro — o TypeScript garante pelo build.

- [ ] **Step 1: Adicionar `query?` à interface `PendingChoice`**

Em `src/types/grants.ts`, localizar a interface `PendingChoice` (linha ~108) e adicionar o campo:

```ts
export interface PendingChoice {
  choiceId: string;
  pick: number;
  remaining: number;
  options: Grant[];
  swappable?: { match: "skill"; to: Grant };
  collidingSkills?: string[];
  query?: ChoiceQuery;   // ← novo: presença indica pool dinâmica de poderes
}
```

- [ ] **Step 2: Verificar build limpo**

```bash
npx tsc --noEmit
```

Esperado: 0 erros.

- [ ] **Step 3: Commit**

```bash
git add src/types/grants.ts
git commit -m "feat(types): PendingChoice.query expõe ChoiceQuery para a UI"
```

---

## Task 2: Query resolution no resolver de grants

**Files:**
- Modify: `src/lib/engine/grants.ts`
- Modify: `src/lib/engine/grants.test.ts`

- [ ] **Step 1: Escrever testes que falham**

Abrir `src/lib/engine/grants.test.ts`. Adicionar ao final (antes do fechamento do arquivo):

```ts
describe("resolveGrants — choice com query dinâmica", () => {
  const mockPowers = [
    { id: "esquiva", name: "Esquiva", category: "combat", prerequisites: [], description: "", grants: [{ type: "defense" as const, value: 2 }] },
    { id: "magia-discreta", name: "Magia Discreta", category: "magic", prerequisites: [], description: "", grants: [] },
  ];

  it("popula options a partir do powerCatalog filtrado por category", () => {
    const choice: Grant = {
      type: "choice",
      choiceId: "origem:combate",
      pick: 1,
      options: [],
      query: { entity: "power", category: ["combat"] },
    };
    const r = resolveGrants([choice], ctx({ powerCatalog: mockPowers }));
    const pc = r.pendingChoices[0];
    expect(pc.options).toHaveLength(1);
    expect(pc.options[0]).toEqual({ type: "ability", abilityId: "esquiva" });
    expect(pc.query).toEqual({ entity: "power", category: ["combat"] });
  });

  it("query é aditiva: combina options estáticos com query-resolved", () => {
    const choice: Grant = {
      type: "choice",
      choiceId: "origem:misto",
      pick: 2,
      options: [{ type: "skill", skill: "Luta" }],
      query: { entity: "power", category: ["combat"] },
    };
    const r = resolveGrants([choice], ctx({ powerCatalog: mockPowers }));
    const pc = r.pendingChoices[0];
    // 1 static + 1 combat power = 2 options
    expect(pc.options).toHaveLength(2);
    expect(pc.options.some(o => o.type === "skill" && o.skill === "Luta")).toBe(true);
    expect(pc.options.some(o => o.type === "ability" && o.abilityId === "esquiva")).toBe(true);
  });

  it("sem powerCatalog, query é ignorada (usa só options estáticos)", () => {
    const choice: Grant = {
      type: "choice",
      choiceId: "origem:semcatalog",
      pick: 1,
      options: [{ type: "skill", skill: "Luta" }],
      query: { entity: "power", category: ["combat"] },
    };
    const r = resolveGrants([choice], ctx());
    const pc = r.pendingChoices[0];
    expect(pc.options).toHaveLength(1);
  });

  it("choice com query resolvido não enfileira pendingChoice", () => {
    const choice: Grant = {
      type: "choice",
      choiceId: "origem:combate",
      pick: 1,
      options: [],
      query: { entity: "power", category: ["combat"] },
    };
    const r = resolveGrants([choice], ctx({
      powerCatalog: mockPowers,
      resolvedChoices: { "origem:combate": [{ type: "ability", abilityId: "esquiva" }] },
    }));
    expect(r.pendingChoices).toHaveLength(0);
  });
});
```

- [ ] **Step 2: Executar testes para confirmar falha**

```bash
npx vitest run src/lib/engine/grants.test.ts
```

Esperado: 4 falhas nos novos testes (ResolveContext não tem powerCatalog, case "choice" ignora query).

- [ ] **Step 3: Adicionar `powerCatalog` a `ResolveContext`**

Em `src/lib/engine/grants.ts`, localizar a interface `ResolveContext` e adicionar:

```ts
import type { Power } from "../../types/powers";

export interface ResolveContext {
  level: number;
  resolvedChoices?: ResolvedChoices;
  abilityDefs?: Record<string, { grants?: Grant[] }>;
  trainedSkills?: Set<string>;
  powerCatalog?: Power[];   // ← novo: catálogo injetado para resolução de query
}
```

- [ ] **Step 4: Atualizar `case "choice"` para processar query**

Em `src/lib/engine/grants.ts`, substituir o bloco `case "choice":` inteiro:

```ts
case "choice": {
  const chosen = resolvedChoices[g.choiceId] ?? [];
  for (const og of chosen) apply(og, visiting);
  if (chosen.length < g.pick) {
    // Resolve query dinamicamente (aditiva sobre g.options)
    let queryOptions: Grant[] = [];
    if (g.query && ctx.powerCatalog) {
      queryOptions = ctx.powerCatalog
        .filter((p) => !g.query!.category || g.query!.category.includes(p.category))
        .map((p) => ({ type: "ability" as const, abilityId: p.id }));
    }
    const allOptions = [...g.options, ...queryOptions];

    // Parte F: remove colisões de perícias já treinadas
    const colliding: string[] = [];
    const offered = allOptions.filter((o) => {
      if (o.type === "skill" && ctx.trainedSkills?.has(o.skill)) {
        colliding.push(o.skill);
        return false;
      }
      return true;
    });

    out.pendingChoices.push({
      choiceId: g.choiceId,
      pick: g.pick,
      remaining: g.pick - chosen.length,
      options: offered,
      ...(g.swappable ? { swappable: g.swappable } : {}),
      ...(colliding.length ? { collidingSkills: colliding } : {}),
      ...(g.query ? { query: g.query } : {}),
    });
  }
  break;
}
```

- [ ] **Step 5: Executar testes para confirmar verde**

```bash
npx vitest run src/lib/engine/grants.test.ts
```

Esperado: todos passando (incluindo os 4 novos).

- [ ] **Step 6: Build limpo**

```bash
npx tsc --noEmit
```

Esperado: 0 erros.

- [ ] **Step 7: Commit**

```bash
git add src/lib/engine/grants.ts src/lib/engine/grants.test.ts
git commit -m "feat(engine): resolveGrants processa query dinâmica via powerCatalog"
```

---

## Task 3: Power injection no pipeline de derivação

**Files:**
- Modify: `src/lib/engine/character.ts`
- Modify: `src/lib/engine/character.test.ts`

- [ ] **Step 1: Escrever teste que falha**

Em `src/lib/engine/character.test.ts`, adicionar ao final:

```ts
describe("poderes via choice — expansão por abilityDefs", () => {
  it("Esquiva escolhida numa choice de origem aplica defense +2 ao personagem", () => {
    // Simula: origem com choice que seleciona Esquiva
    const originChoice: Grant = {
      type: "choice",
      choiceId: "origin:gladiador",
      pick: 1,
      options: [{ type: "ability", abilityId: "esquiva" }],
    };
    const d = deriveCharacter(input({
      grants: [originChoice],
      resolvedChoices: {
        "origin:gladiador": [{ type: "ability", abilityId: "esquiva" }],
      },
      // DES 10 → sem bonus base, Esquiva deve adicionar +2 defense e +2 dex
      powerCatalog: [
        {
          id: "esquiva",
          name: "Esquiva",
          category: "combat" as const,
          prerequisites: [],
          description: "",
          grants: [
            { type: "defense", value: 2 },
            { type: "attribute", attr: "dex" as const, value: 2 },
          ],
        },
      ],
    }));
    expect(d.defenseBreakdown.other).toBe(2);      // defense grant
    expect(d.finalAttributes.dex).toBe(2);         // dex grant (base 0 + 2)
    expect(d.pendingChoices).toHaveLength(0);       // choice satisfeita
  });
});
```

Também atualizar a função auxiliar `input()` no mesmo arquivo para aceitar `powerCatalog`:

```ts
function input(over: Partial<DeriveInput> = {}): DeriveInput {
  return {
    baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    level: 1,
    pmClasses: [],
    pmAttr: "int",
    grants: [],
    resolvedChoices: {},
    trainedSkills: new Set(),
    inventory: [],
    tibares: 0,
    hasMochila: false,
    equippedArmor: null,
    equippedShield: null,
    size: "Médio",
    powerCatalog: [],   // ← novo default
    ...over,
  };
}
```

- [ ] **Step 2: Executar para confirmar falha**

```bash
npx vitest run src/lib/engine/character.test.ts
```

Esperado: erro de tipo (`powerCatalog` não existe em `DeriveInput`) + falha no teste novo.

- [ ] **Step 3: Adicionar `powerCatalog` a `DeriveInput`**

Em `src/lib/engine/character.ts`, adicionar import e campo:

```ts
import { GENERAL_POWERS } from "../data/powers/general";
import type { Power } from "../../types/powers";
```

Na interface `DeriveInput` (após `spellProgression`):

```ts
powerCatalog?: Power[];   // catálogo de poderes para resolução de query
```

- [ ] **Step 4: Mesclar `powerCatalog` em `abilityDefs` dentro de `deriveCharacter`**

Em `deriveCharacter`, localizar o bloco `const resolveCtx = { ... }` e substituir:

```ts
// Mescla GENERAL_POWERS em abilityDefs para que grants de poderes escolhidos
// (ex.: Esquiva → defense+2) sejam expandidos pela maquinaria de `ability`.
const powerAbilityDefs: Record<string, { grants?: Grant[] }> = Object.fromEntries(
  (input.powerCatalog ?? []).map((p) => [p.id, { grants: p.grants }])
);
const resolveCtx = {
  level: input.level,
  resolvedChoices: input.resolvedChoices,
  abilityDefs: { ...ABILITY_DEFS, ...powerAbilityDefs },
  trainedSkills: input.trainedSkills,
  powerCatalog: input.powerCatalog,
};
```

- [ ] **Step 5: Atualizar `useDerivedCharacter` para passar `GENERAL_POWERS`**

No hook `useDerivedCharacter`, localizar a chamada a `deriveCharacter({...})` e adicionar `powerCatalog`:

```ts
return deriveCharacter({
  baseScores: { ... },   // campos já existentes, não alterar
  // ... todos os campos existentes ...
  powerCatalog: GENERAL_POWERS,   // ← adicionar
});
```

- [ ] **Step 6: Executar testes para confirmar verde**

```bash
npx vitest run src/lib/engine/character.test.ts
```

Esperado: todos passando.

- [ ] **Step 7: Build limpo**

```bash
npx tsc --noEmit
```

Esperado: 0 erros.

- [ ] **Step 8: Commit**

```bash
git add src/lib/engine/character.ts src/lib/engine/character.test.ts
git commit -m "feat(engine): DeriveInput.powerCatalog injeta poderes em abilityDefs"
```

---

## Task 4: Popular `grants` nas origens

**Files:**
- Modify: `src/lib/constants/origins.ts`

Cada origin recebe um campo `grants: Grant[]` com o choice completo. `benefitOptions` permanece para uso de display na UI.

- [ ] **Step 1: Adicionar import de `Grant` no topo do arquivo**

Em `src/lib/constants/origins.ts`, verificar que o import já existe:

```ts
import type { Grant } from "@/types/grants";
```

Se não estiver, adicionar.

- [ ] **Step 2: Adicionar `grants` a cada origem com conteúdo**

Para cada origin listada abaixo, adicionar o campo `grants` com o choice correspondente. O choiceId segue o padrão `"${originId}:beneficios"`. Skills usam `{ type: "skill", skill: "<NomeDaPerícia>" }`. Abilities usam `{ type: "ability", abilityId: "<benefitOption.id>" }`.

**Acólito:**
```ts
grants: [{
  type: "choice", choiceId: "acolito:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Cura" },
    { type: "skill", skill: "Religião" },
    { type: "skill", skill: "Vontade" },
    { type: "ability", abilityId: "acolito-membro-da-igreja" },
    { type: "ability", abilityId: "acolito-vontade-de-ferro" },
  ],
}],
```

**Amigo dos animais:**
```ts
grants: [{
  type: "choice", choiceId: "amigo-dos-animais:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Adestramento" },
    { type: "skill", skill: "Cavalgar" },
    { type: "ability", abilityId: "amigo-dos-animais-amigo-especial" },
  ],
}],
```

**Amnésico** (pick: 1 — apenas 1 benefício disponível):
```ts
grants: [{
  type: "choice", choiceId: "amnesico:beneficios", pick: 1,
  options: [
    { type: "ability", abilityId: "amnesico-lembrancas-graduais" },
  ],
}],
```

**Aristocrata:**
```ts
grants: [{
  type: "choice", choiceId: "aristocrata:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Diplomacia" },
    { type: "skill", skill: "Enganação" },
    { type: "skill", skill: "Nobreza" },
    { type: "ability", abilityId: "aristocrata-comandar" },
    { type: "ability", abilityId: "aristocrata-sangue-azul" },
  ],
}],
```

**Artesão:**
```ts
grants: [{
  type: "choice", choiceId: "artesao:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Ofício" },
    { type: "skill", skill: "Vontade" },
    { type: "ability", abilityId: "artesao-frutos-do-trabalho" },
    { type: "ability", abilityId: "artesao-sortudo" },
  ],
}],
```

**Artista:**
```ts
grants: [{
  type: "choice", choiceId: "artista:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Atuação" },
    { type: "skill", skill: "Enganação" },
    { type: "ability", abilityId: "artista-atraente" },
    { type: "ability", abilityId: "artista-dom-artistico" },
    { type: "ability", abilityId: "artista-sortudo" },
    { type: "ability", abilityId: "artista-torcida" },
  ],
}],
```

**Assistente de laboratório** (inclui query para poder da Tormenta):
```ts
grants: [{
  type: "choice", choiceId: "assistente-de-laboratorio:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Ofício" },
    { type: "skill", skill: "Misticismo" },
    { type: "ability", abilityId: "assistente-de-laboratorio-esse-cheiro" },
    { type: "ability", abilityId: "assistente-de-laboratorio-veneficio" },
  ],
  query: { entity: "power", category: ["tormenta"] },
}],
```

**Batedor:**
```ts
grants: [{
  type: "choice", choiceId: "batedor:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Furtividade" },
    { type: "skill", skill: "Percepção" },
    { type: "skill", skill: "Sobrevivência" },
    { type: "ability", abilityId: "batedor-a-prova-de-tudo" },
    { type: "ability", abilityId: "batedor-estilo-de-disparo" },
    { type: "ability", abilityId: "batedor-sentidos-agucados" },
  ],
}],
```

**Capanga** (inclui query para poder de combate):
```ts
grants: [{
  type: "choice", choiceId: "capanga:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Luta" },
    { type: "skill", skill: "Intimidação" },
    { type: "ability", abilityId: "capanga-confissao" },
  ],
  query: { entity: "power", category: ["combat"] },
}],
```

**Circense:**
```ts
grants: [{
  type: "choice", choiceId: "circense:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Acrobacia" },
    { type: "skill", skill: "Atuação" },
    { type: "skill", skill: "Reflexos" },
    { type: "ability", abilityId: "circense-acrobatico" },
    { type: "ability", abilityId: "circense-torcida" },
    { type: "ability", abilityId: "circense-truque-de-magica" },
  ],
}],
```

**Criminoso:**
```ts
grants: [{
  type: "choice", choiceId: "criminoso:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Enganação" },
    { type: "skill", skill: "Furtividade" },
    { type: "skill", skill: "Ladinagem" },
    { type: "ability", abilityId: "criminoso-combate-defensivo" },
    { type: "ability", abilityId: "criminoso-punguista" },
    { type: "ability", abilityId: "criminoso-veneficio" },
  ],
}],
```

**Curandeiro:**
```ts
grants: [{
  type: "choice", choiceId: "curandeiro:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Cura" },
    { type: "skill", skill: "Sobrevivência" },
    { type: "skill", skill: "Vontade" },
    { type: "ability", abilityId: "curandeiro-medicina" },
    { type: "ability", abilityId: "curandeiro-medico-de-campo" },
    { type: "ability", abilityId: "curandeiro-vontade-de-ferro" },
  ],
}],
```

**Eremita:**
```ts
grants: [{
  type: "choice", choiceId: "eremita:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Misticismo" },
    { type: "skill", skill: "Religião" },
    { type: "skill", skill: "Sobrevivência" },
    { type: "ability", abilityId: "eremita-busca-interior" },
    { type: "ability", abilityId: "eremita-lobo-solitario" },
    { type: "ability", abilityId: "eremita-vontade-de-ferro" },
  ],
}],
```

**Escravo:**
```ts
grants: [{
  type: "choice", choiceId: "escravo:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Atletismo" },
    { type: "skill", skill: "Fortitude" },
    { type: "skill", skill: "Furtividade" },
    { type: "ability", abilityId: "escravo-desejo-de-liberdade" },
    { type: "ability", abilityId: "escravo-vitalidade" },
  ],
}],
```

**Estudioso:**
```ts
grants: [{
  type: "choice", choiceId: "estudioso:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Conhecimento" },
    { type: "skill", skill: "Guerra" },
    { type: "skill", skill: "Misticismo" },
    { type: "ability", abilityId: "estudioso-aparencia-inofensiva" },
    { type: "ability", abilityId: "estudioso-palpite-fundamentado" },
    { type: "ability", abilityId: "estudioso-vontade-de-ferro" },
  ],
}],
```

**Fazendeiro:**
```ts
grants: [{
  type: "choice", choiceId: "fazendeiro:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Adestramento" },
    { type: "skill", skill: "Atletismo" },
    { type: "skill", skill: "Ofício" },
    { type: "ability", abilityId: "fazendeiro-agua-no-feijao" },
    { type: "ability", abilityId: "fazendeiro-vitalidade" },
  ],
}],
```

**Forasteiro:**
```ts
grants: [{
  type: "choice", choiceId: "forasteiro:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Conhecimento" },
    { type: "skill", skill: "Diplomacia" },
    { type: "skill", skill: "Sobrevivência" },
    { type: "ability", abilityId: "forasteiro-cultura-exotica" },
    { type: "ability", abilityId: "forasteiro-lobo-solitario" },
  ],
}],
```

**Gladiador:**
```ts
grants: [{
  type: "choice", choiceId: "gladiador:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Atuação" },
    { type: "skill", skill: "Intimidação" },
    { type: "skill", skill: "Luta" },
    { type: "ability", abilityId: "gladiador-atraente" },
    { type: "ability", abilityId: "gladiador-pao-e-circo" },
    { type: "ability", abilityId: "gladiador-torcida" },
  ],
}],
```

**Guarda** (inclui query para poder de combate):
```ts
grants: [{
  type: "choice", choiceId: "guarda:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Intimidação" },
    { type: "skill", skill: "Investigação" },
    { type: "skill", skill: "Percepção" },
    { type: "ability", abilityId: "guarda-detetive" },
    { type: "ability", abilityId: "guarda-investigador" },
  ],
  query: { entity: "power", category: ["combat"] },
}],
```

**Herói do Povo:**
```ts
grants: [{
  type: "choice", choiceId: "heroi-campones:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "Sobrevivência" },
    { type: "skill", skill: "Fortitude" },
    { type: "skill", skill: "Percepção" },
    { type: "ability", abilityId: "heroi-bravura" },
  ],
}],
```

As demais origens (herdeiro, marujo, mateiro, membro-guilda, mercador, minerador, nomade, pivete, refugiado, seguidor, selvagem, soldado, taverneiro, trabalhador) têm `benefitOptions: []` — não adicionam `grants` por ora.

- [ ] **Step 3: Build limpo**

```bash
npx tsc --noEmit
```

Esperado: 0 erros (os grants são Grant[] válidos, todos os types estão corretos).

- [ ] **Step 4: Commit**

```bash
git add src/lib/constants/origins.ts
git commit -m "feat(origins): popular grants em 20 origens com choices skill+ability"
```

---

## Task 5: `originGrants` usa `origin.grants` diretamente

**Files:**
- Modify: `src/lib/engine/sources.ts`

- [ ] **Step 1: Escrever teste que falha**

Abrir `src/lib/engine/sources.ts`. Não há test file próprio — testar via `character.test.ts`:

Adicionar em `src/lib/engine/character.test.ts`:

```ts
import { originGrants } from "./sources";
import { ORIGIN_BY_ID } from "../constants/origins";

describe("originGrants — usa origin.grants quando disponível", () => {
  it("gladiador: choice usa grants declarados, não benefitOptions", () => {
    const gladiador = ORIGIN_BY_ID["gladiador"];
    const grants = originGrants(gladiador);
    const choice = grants.find(g => g.type === "choice");
    expect(choice).toBeDefined();
    if (choice?.type !== "choice") return;
    expect(choice.choiceId).toBe("gladiador:beneficios");
    // options deve conter a skill "Luta" via Grant diretamente
    expect(choice.options.some(o => o.type === "skill" && o.skill === "Luta")).toBe(true);
  });

  it("capanga: choice tem query para poder de combate", () => {
    const capanga = ORIGIN_BY_ID["capanga"];
    const grants = originGrants(capanga);
    const choice = grants.find(g => g.type === "choice");
    expect(choice?.type === "choice" && choice.query?.category).toContain("combat");
  });
});
```

- [ ] **Step 2: Executar para confirmar falha**

```bash
npx vitest run src/lib/engine/character.test.ts
```

Esperado: falha (originGrants ainda usa benefitOptions, gera choiceId `origin:gladiador` não `gladiador:beneficios`).

- [ ] **Step 3: Atualizar `originGrants` em `sources.ts`**

Substituir a função `originGrants` inteira:

```ts
export function originGrants(origin: OriginDef): Grant[] {
  const grants: Grant[] = [];

  if (origin.grants && origin.grants.length > 0) {
    // Nova fonte de verdade: origin.grants contém o choice completo
    grants.push(...origin.grants);
  } else if (origin.benefitOptions.length > 0) {
    // Fallback legado: origens sem grants ainda usam benefitOptions
    grants.push({
      type: "choice",
      choiceId: `origin:${origin.id}`,
      pick: 2,
      options: origin.benefitOptions.map((b) =>
        b.type === "skill"
          ? ({ type: "skill", skill: b.name } as Grant)
          : ({ type: "ability", abilityId: b.id } as Grant)
      ),
    });
  }

  for (const itemName of origin.grantedItems) {
    grants.push({ type: "item", itemId: itemName });
  }

  return grants;
}
```

- [ ] **Step 4: Executar testes para confirmar verde**

```bash
npx vitest run src/lib/engine/character.test.ts
```

Esperado: todos passando.

- [ ] **Step 5: Build limpo**

```bash
npx tsc --noEmit
```

- [ ] **Step 6: Commit**

```bash
git add src/lib/engine/sources.ts src/lib/engine/character.test.ts
git commit -m "feat(sources): originGrants usa origin.grants como fonte de verdade"
```

---

## Task 6: Store — conectar seleção de origem a `resolvedChoices`

**Files:**
- Modify: `src/store/character-store.ts`

A ação `toggleOriginBenefit` é mantida na interface para não quebrar call sites no componente, mas internamente passa a escrever em `resolvedChoices` em vez de `originBenefits`. O campo `originBenefits` é removido do estado.

- [ ] **Step 1: Adicionar helper `grantKey` (colocation no arquivo da store)**

Logo após os imports em `src/store/character-store.ts`, antes da definição de `create`, adicionar:

```ts
function grantKey(g: Grant): string {
  if (g.type === "skill") return `skill:${g.skill}`;
  if (g.type === "ability") return `ability:${g.abilityId}`;
  return JSON.stringify(g);
}
```

- [ ] **Step 2: Remover `originBenefits` da interface `CharacterState`**

Na interface `CharacterState`, remover:
```ts
originBenefits: string[];   // ← remover
```

Manter `origin`, `setOrigin`, `toggleOriginBenefit`, `clearOrigin`.

- [ ] **Step 3: Remover `originBenefits` do estado inicial**

No objeto passado a `immer(...)`, remover a linha:
```ts
originBenefits: [],   // ← remover
```

- [ ] **Step 4: Atualizar `setOrigin` para limpar o choice da origem anterior**

Localizar a action `setOrigin`. Após `state.origin = id;` e ANTES do bloco de itens, adicionar:

```ts
// Limpa os grants escolhidos da origem anterior (se houver)
if (state.origin) {
  const prevChoiceId = `${state.origin}:beneficios`;
  const legacyChoiceId = `origin:${state.origin}`;
  delete (state.resolvedChoices as Record<string, unknown>)[prevChoiceId];
  delete (state.resolvedChoices as Record<string, unknown>)[legacyChoiceId];
}
```

E remover a linha:
```ts
state.originBenefits = [];   // ← remover (substituído pelo delete acima)
```

- [ ] **Step 5: Reescrever `toggleOriginBenefit` para usar `resolvedChoices`**

Substituir a action `toggleOriginBenefit` inteira:

```ts
toggleOriginBenefit: (benefitId) =>
  set((state) => {
    if (!state.origin) return;
    const originDef = ORIGIN_BY_ID[state.origin];
    if (!originDef) return;

    // Determinar o choiceId ativo (nova convenção ou legado)
    const choiceId = originDef.grants?.length
      ? `${state.origin}:beneficios`
      : `origin:${state.origin}`;

    // Converter benefitId → Grant equivalente
    const benefit = originDef.benefitOptions.find((b) => b.id === benefitId);
    if (!benefit) return;
    const grant: Grant =
      benefit.type === "skill"
        ? { type: "skill", skill: benefit.name }
        : { type: "ability", abilityId: benefit.id };

    // Determinar o pick máximo (2 para a maioria das origens, exceto amnésico com 1)
    const choiceGrant = originDef.grants?.find(
      (g): g is Extract<Grant, { type: "choice" }> => g.type === "choice"
    );
    const maxPick = choiceGrant?.pick ?? 2;

    const current = state.resolvedChoices[choiceId] ?? [];
    const key = grantKey(grant);
    const exists = current.some((g) => grantKey(g) === key);

    if (exists) {
      state.resolvedChoices[choiceId] = current.filter((g) => grantKey(g) !== key);
    } else {
      if (current.length >= maxPick) return;
      state.resolvedChoices[choiceId] = [...current, grant];
    }
  }),
```

- [ ] **Step 6: Atualizar `clearOrigin` para limpar resolvedChoices**

Localizar `clearOrigin` e substituir:

```ts
clearOrigin: () =>
  set((state) => {
    if (state.origin) {
      delete (state.resolvedChoices as Record<string, unknown>)[`${state.origin}:beneficios`];
      delete (state.resolvedChoices as Record<string, unknown>)[`origin:${state.origin}`];
    }
    state.origin = null;
  }),
```

- [ ] **Step 7: Corrigir outros lugares que referenciam `state.originBenefits`**

Buscar no arquivo:
```bash
grep -n "originBenefits" src/store/character-store.ts
```

Para cada ocorrência restante (como em `setCharacter`, `revertClassAbilities`, etc.), remover a linha `state.originBenefits = [];`.

- [ ] **Step 8: Build limpo**

```bash
npx tsc --noEmit
```

Esperado: erros apenas em `OriginSelection.tsx` (que ainda referencia `originBenefits`) — resolvido na Task 7.

- [ ] **Step 9: Commit parcial (store)**

```bash
git add src/store/character-store.ts
git commit -m "feat(store): toggleOriginBenefit grava em resolvedChoices; remove originBenefits"
```

---

## Task 7: `OriginSelection.tsx` — derivar estado de `resolvedChoices`

**Files:**
- Modify: `src/components/character-sheet/OriginSelection.tsx`

O display continua usando `benefitOptions` (cards com nome/tipo/descrição). Apenas o rastreamento de seleção migra para `resolvedChoices`.

- [ ] **Step 1: Substituir `originBenefits` por `resolvedChoices` no componente**

Localizar e remover a linha:
```tsx
const originBenefits  = useCharacterStore((s) => s.originBenefits);
```

Adicionar no lugar:
```tsx
const resolvedChoices = useCharacterStore((s) => s.resolvedChoices);
```

- [ ] **Step 2: Derivar `selectedGrants` e `benefitCount`**

Logo após os hooks `useCharacterStore`, adicionar:

```tsx
const originChoiceId = origin
  ? (selectedOrigin?.grants?.length ? `${origin}:beneficios` : `origin:${origin}`)
  : null;
const selectedGrants = originChoiceId ? (resolvedChoices[originChoiceId] ?? []) : [];
```

Substituir a linha:
```tsx
const benefitCount   = originBenefits.length;
```
por:
```tsx
const benefitCount = selectedGrants.length;
```

- [ ] **Step 3: Atualizar `isSelected` no mapa de benefitOptions**

Localizar a linha dentro de `selectedOrigin.benefitOptions.map(...)`:

```tsx
const isSelected = originBenefits.includes(benefit.id);
```

Substituir por:

```tsx
const isSelected = selectedGrants.some((g) =>
  benefit.type === "skill"
    ? g.type === "skill" && g.skill === benefit.name
    : g.type === "ability" && g.abilityId === benefit.id
);
```

- [ ] **Step 4: Build limpo**

```bash
npx tsc --noEmit
```

Esperado: 0 erros.

- [ ] **Step 5: Executar suite completa**

```bash
npx vitest run
```

Esperado: todos os testes passando.

- [ ] **Step 6: Commit**

```bash
git add src/components/character-sheet/OriginSelection.tsx
git commit -m "feat(ui): OriginSelection deriva seleção de resolvedChoices (engine-first)"
```

---

## Checklist de cobertura da spec

| Requisito da spec | Task |
|---|---|
| `PendingChoice.query` exposto | Task 1 |
| `ResolveContext.powerCatalog` | Task 2 |
| query aditiva em `case "choice"` | Task 2 |
| GENERAL_POWERS em abilityDefs | Task 3 |
| `DeriveInput.powerCatalog` | Task 3 |
| `useDerivedCharacter` passa powerCatalog | Task 3 |
| `grants` populados em origens com conteúdo | Task 4 |
| Gladiador + Soldado* com grants | Task 4 |
| `originGrants` prefere `origin.grants` | Task 5 |
| Store conecta toggle → resolvedChoices | Task 6 |
| UI deriva estado de resolvedChoices | Task 7 |

*Soldado tem benefitOptions vazio — grants adicionados quando os dados forem preenchidos.
