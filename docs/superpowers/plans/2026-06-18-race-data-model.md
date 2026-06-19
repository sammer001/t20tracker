# Race Data Model Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expandir o modelo de dados de Raça para suportar `creatureType`, `size`, variantes via `grantBundle` (novo tipo de Grant), e persistência de escolhas em `resolvedChoices` no Character.

**Architecture:** `grantBundle` é adicionado ao union `Grant` como um "pacote" que o engine expande recursivamente — permitindo que um nó `choice` ofereça conjuntos de grants como opções atômicas (ex: linhagem Aggelus do Suraggel). `RaceDef` ganha `creatureType` e `size` para o modelo de dados; o engine já tem `size` próprio (tipo `Size` em `constants/sizes.ts`) que convive separado. `resolvedChoices: Json` no `Character` do Prisma persiste as escolhas de variante/atributos.

**Tech Stack:** TypeScript, Prisma (Supabase/PostgreSQL), Vitest, Next.js App Router

---

## Visão geral de arquivos

| Ação | Arquivo |
|------|---------|
| Modify | `src/types/index.ts` |
| Modify | `src/types/grants.ts` |
| Modify | `src/lib/data/races/types.ts` |
| Modify | `src/lib/data/races/anao.ts` |
| Modify | `src/lib/data/races/humano.ts` |
| Modify | `src/lib/data/races/osteon.ts` |
| Modify | `prisma/schema.prisma` |
| Create | `src/lib/data/races/mock.ts` |
| Modify | `src/lib/engine/grants.ts` |
| Modify | `src/lib/engine/grants.test.ts` |
| Modify | `src/app/personagens/criar/page.tsx` |
| Modify | `src/app/regras/racas/page.tsx` |

---

## Task 1: CreatureType e SizeCategory em types/index.ts

**Files:**
- Modify: `src/types/index.ts`

- [ ] **Step 1: Adicionar os dois tipos novos após a definição de `AttributeKey`**

Localizar a linha `export type AttributeKey = keyof Attributes;` e inserir após ela:

```ts
export type CreatureType =
  | "Humanoide"
  | "Monstro"
  | "Construto"
  | "Morto-Vivo"
  | "Espírito"
  | "Planta"
  | "Animal"
  | "Aberração";

export type SizeCategory =
  | "Minúsculo"
  | "Pequeno"
  | "Médio"
  | "Grande"
  | "Enorme"
  | "Colossal";
```

> **Nota:** `SizeCategory` (6 valores) é o tipo do modelo de dados de Raça. O engine tem seu próprio `Size = "Pequeno" | "Médio" | "Grande"` em `constants/sizes.ts` para cálculos de carga/Defesa — os dois tipos convivem sem conflito.

- [ ] **Step 2: Atualizar a interface `Race` com os campos novos**

Localizar `export interface Race {` e adicionar os dois campos ao final, antes do `}`:

```ts
  creatureType: CreatureType;
  size: SizeCategory;
```

A interface completa fica:

```ts
export interface Race {
  id: string;
  name: string;
  description: string;
  strBonus: number;
  dexBonus: number;
  conBonus: number;
  intBonus: number;
  wisBonus: number;
  chaBonus: number;
  specialAbilities: SpecialAbility[];
  flexibleAttrCount: number;
  restrictedAttrs: AttributeKey[];
  supplementSource: string;
  creatureType: CreatureType;
  size: SizeCategory;
}
```

- [ ] **Step 3: Verificar compilação**

```bash
npx tsc --noEmit
```

Esperado: erros em `data/races/types.ts` e nos três arquivos de raça (ainda não atualizados). Esses erros somem na Task 3. Erros em outros arquivos indicam problema nesta task.

- [ ] **Step 4: Commit parcial**

```bash
git add src/types/index.ts
git commit -m "feat(types): add CreatureType, SizeCategory; Race +creatureType +size"
```

---

## Task 2: `grantBundle` no union Grant

**Files:**
- Modify: `src/types/grants.ts`

- [ ] **Step 1: Adicionar o novo caso ao union `Grant`**

Localizar a última linha do union `Grant` (que termina em `| { type: "skillBonus"; ... };`) e inserir antes do ponto-e-vírgula final:

```ts
  // Bundle de grants: um conjunto atômico de grants que pode ser selecionado
  // como opção de um nó 'choice'. O label é preservado para exibição na UI
  // ("você escolheu: Aggelus"). O engine expande via case "grantBundle".
  | { type: "grantBundle"; label: string; grants: Grant[] }
```

O fim do union `Grant` fica assim:

```ts
  | { type: "skillBonus"; skill: SkillKey; value: Scaled; bonusType?: string }
  | { type: "grantBundle"; label: string; grants: Grant[] };
```

- [ ] **Step 2: Verificar compilação**

```bash
npx tsc --noEmit
```

Esperado: os erros de Task 1 continuam (Tasks 3 e 4 os resolverão). Nenhum erro novo deve aparecer por causa desta mudança. O `default: { const _exhaustive: never = g }` em `grants.ts` passará a acusar erro de TypeScript pois `grantBundle` ainda não tem `case` — isso é esperado e será resolvido na Task 6.

- [ ] **Step 3: Commit**

```bash
git add src/types/grants.ts
git commit -m "feat(grants): add grantBundle to Grant union"
```

---

## Task 3: RaceDef + arquivos de raça existentes

**Files:**
- Modify: `src/lib/data/races/types.ts`
- Modify: `src/lib/data/races/anao.ts`
- Modify: `src/lib/data/races/humano.ts`
- Modify: `src/lib/data/races/osteon.ts`

- [ ] **Step 1: Atualizar `RaceDef` com os campos novos**

Substituir o conteúdo de `src/lib/data/races/types.ts`:

```ts
import type { Grant } from "../../../types/grants";
import type { CreatureType, SizeCategory } from "../../../types";

export interface RaceDef {
  id: string;
  name: string;
  description: string;
  creatureType: CreatureType;
  size: SizeCategory;
  grants: Grant[];
  supplementSource: string;
}
```

- [ ] **Step 2: Atualizar `anao.ts`**

Substituir o objeto `ANAO`:

```ts
import type { RaceDef } from "./types";
import { ANAO_GRANTS } from "../../constants/raceGrants";

export const ANAO: RaceDef = {
  id: "anao",
  name: "Anão",
  description:
    "Povo robusto e teimoso das montanhas, mestres da forja e da pedra. Resistentes como a rocha e leais até a morte ao seu clã.",
  creatureType: "Humanoide",
  size: "Médio",
  grants: ANAO_GRANTS,
  supplementSource: "Livro Básico",
};
```

- [ ] **Step 3: Atualizar `humano.ts`**

Substituir o objeto `HUMANO`:

```ts
import type { RaceDef } from "./types";

export const HUMANO: RaceDef = {
  id: "humano",
  name: "Humano",
  description:
    "Versáteis e ambiciosos, os humanos são o povo mais numeroso e adaptável de Arton. Prosperam em qualquer caminho que escolham trilhar.",
  creatureType: "Humanoide",
  size: "Médio",
  grants: [
    { type: "attributeChoice", choiceId: "race:humano:boost", value: 1, count: 3 },
    { type: "ability", abilityId: "humano-versatil" },
  ],
  supplementSource: "Livro Básico",
};
```

- [ ] **Step 4: Atualizar `osteon.ts`**

Substituir o objeto `OSTEON`:

```ts
import type { RaceDef } from "./types";

export const OSTEON: RaceDef = {
  id: "osteon",
  name: "Osteon",
  description:
    "Mortos-vivos conscientes — esqueletos que retornaram com a mente intacta. Imunes às fraquezas da carne, mas marcados pela morte que carregam.",
  creatureType: "Morto-Vivo",
  size: "Médio",
  grants: [
    {
      type: "attributeChoice",
      choiceId: "race:osteon:boost",
      value: 1,
      count: 3,
      exclude: ["con"],
    },
    { type: "ability", abilityId: "osteon-morto-vivo" },
    { type: "sense", sense: "darkvision", range: 18 },
  ],
  supplementSource: "Livro Base",
};
```

- [ ] **Step 5: Verificar compilação**

```bash
npx tsc --noEmit
```

Esperado: os erros de Task 1/2 em `data/races/` somem. O único erro remanescente deve ser o `_exhaustive: never` em `grants.ts` por `grantBundle` sem `case` — isso é esperado (Task 6). Nenhum outro erro.

- [ ] **Step 6: Rodar testes**

```bash
npx vitest run
```

Esperado: todos os testes passam (nenhuma lógica mudou, só tipos).

- [ ] **Step 7: Commit**

```bash
git add src/lib/data/races/types.ts src/lib/data/races/anao.ts src/lib/data/races/humano.ts src/lib/data/races/osteon.ts
git commit -m "feat(races): RaceDef +creatureType +size; atualiza anao/humano/osteon"
```

---

## Task 4: Prisma schema + migração

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Step 1: Adicionar `creatureType` e `size` ao model `Race`**

Localizar o model `Race` e adicionar após o campo `supplementSource`:

```prisma
  creatureType  String  @default("Humanoide") @map("creature_type")
  size          String  @default("Médio")     @map("size")
```

O bloco do model `Race` fica (campos relevantes):

```prisma
model Race {
  id               String       @id @default(uuid())
  name             String       @unique
  description      String
  strBonus         Int          @default(0) @map("str_bonus")
  dexBonus         Int          @default(0) @map("dex_bonus")
  conBonus         Int          @default(0) @map("con_bonus")
  intBonus         Int          @default(0) @map("int_bonus")
  wisBonus         Int          @default(0) @map("wis_bonus")
  chaBonus         Int          @default(0) @map("cha_bonus")
  specialAbilities   Json         @default("[]") @map("special_abilities")
  flexibleAttrCount  Int          @default(0)  @map("flexible_attr_count")
  restrictedAttrs    String[]     @default([]) @map("restricted_attrs")
  supplementSource   String       @default("Livro Básico") @map("supplement_source")
  creatureType       String       @default("Humanoide") @map("creature_type")
  size               String       @default("Médio")     @map("size")
  isActive         Boolean      @default(true) @map("is_active")
  createdAt        DateTime     @default(now()) @map("created_at")
  updatedAt        DateTime     @updatedAt @map("updated_at")
  characters       Character[]

  @@map("races")
}
```

- [ ] **Step 2: Adicionar `resolvedChoices` ao model `Character`**

Localizar o model `Character` e adicionar após o campo `notes`:

```prisma
  resolvedChoices  Json  @default("{}") @map("resolved_choices")
```

O trecho relevante fica:

```prisma
  notes     Json               @default("{}") @map("notes")
  resolvedChoices Json         @default("{}") @map("resolved_choices")
  isPublic  Boolean            @default(false) @map("is_public")
```

- [ ] **Step 3: Gerar e aplicar a migração**

```bash
npx prisma migrate dev --name "race_creature_type_size_resolved_choices"
```

Esperado: Prisma gera o arquivo de migração SQL em `prisma/migrations/` e aplica no banco de desenvolvimento. Os registros existentes recebem os valores default automaticamente.

> Se aparecer erro de conexão ao banco, verificar as variáveis de ambiente `DATABASE_URL` e `DIRECT_URL` no `.env.local`.

- [ ] **Step 4: Verificar compilação**

```bash
npx tsc --noEmit
```

Esperado: sem erros novos. O erro do `_exhaustive` do grantBundle permanece (Task 6).

- [ ] **Step 5: Commit**

```bash
git add prisma/schema.prisma prisma/migrations/
git commit -m "feat(prisma): Race +creatureType +size; Character +resolvedChoices"
```

---

## Task 5: MOCK_RACES

**Files:**
- Create: `src/lib/data/races/mock.ts`

- [ ] **Step 1: Criar o arquivo com as 4 raças**

```ts
import type { RaceDef } from "./types";

export const MOCK_RACES: RaceDef[] = [
  // ── Humano ─────────────────────────────────────────────────
  // Sem variante. +1 em três atributos distintos à escolha.
  {
    id: "humano",
    name: "Humano",
    description:
      "Versáteis e ambiciosos, os humanos são o povo mais numeroso e adaptável de Arton.",
    creatureType: "Humanoide",
    size: "Médio",
    grants: [
      { type: "attributeChoice", choiceId: "race:humano:boost", value: 1, count: 3 },
      { type: "ability", abilityId: "humano-versatil" },
    ],
    supplementSource: "Livro Básico",
  },

  // ── Suraggel ───────────────────────────────────────────────
  // Variante obrigatória: linhagem Aggelus (angelical) ou Sulfure (demoníaca).
  // ATENÇÃO: bônus de atributo são placeholders — verificar Livro Básico T20.
  {
    id: "suraggel",
    name: "Suraggel",
    description:
      "Descendentes de entidades espirituais, os suraggel carregam a marca de sua origem celestial ou infernal.",
    creatureType: "Espírito",
    size: "Médio",
    grants: [
      {
        type: "choice",
        choiceId: "race:suraggel:linhagem",
        pick: 1,
        options: [
          {
            type: "grantBundle",
            label: "Aggelus",
            grants: [
              { type: "attribute", attr: "int", value: 2 },   // placeholder
              { type: "attribute", attr: "cha", value: 1 },   // placeholder
              { type: "sense", sense: "darkvision", range: 9 },
              { type: "ability", abilityId: "suraggel-aggelus" },
            ],
          },
          {
            type: "grantBundle",
            label: "Sulfure",
            grants: [
              { type: "attribute", attr: "str", value: 2 },   // placeholder
              { type: "attribute", attr: "con", value: 1 },   // placeholder
              { type: "ability", abilityId: "suraggel-sulfure" },
            ],
          },
        ],
      },
    ],
    supplementSource: "Livro Básico",
  },

  // ── Qareen ─────────────────────────────────────────────────
  // +2 CHA base (comum). Variante obrigatória: elemento (Fogo/Água/Terra/Ar/Luz/Trevas).
  // ATENÇÃO: spellIds e valor de resistência são placeholders — verificar Livro Básico T20.
  {
    id: "qareen",
    name: "Qareen",
    description:
      "Humanoides imbuídos de energia elemental, os qareen expressam sua herança mística através de uma Tatuagem Mágica.",
    creatureType: "Humanoide",
    size: "Médio",
    grants: [
      { type: "attribute", attr: "cha", value: 2 },
      {
        type: "choice",
        choiceId: "race:qareen:elemento",
        pick: 1,
        options: [
          {
            type: "grantBundle",
            label: "Fogo",
            grants: [
              { type: "resistance", damageType: "fogo", value: 10 },
              { type: "spell", spellId: "qareen-tatuagem-fogo" },
            ],
          },
          {
            type: "grantBundle",
            label: "Água",
            grants: [
              { type: "resistance", damageType: "agua", value: 10 },
              { type: "spell", spellId: "qareen-tatuagem-agua" },
            ],
          },
          {
            type: "grantBundle",
            label: "Terra",
            grants: [
              { type: "resistance", damageType: "terra", value: 10 },
              { type: "spell", spellId: "qareen-tatuagem-terra" },
            ],
          },
          {
            type: "grantBundle",
            label: "Ar",
            grants: [
              { type: "resistance", damageType: "ar", value: 10 },
              { type: "spell", spellId: "qareen-tatuagem-ar" },
            ],
          },
          {
            type: "grantBundle",
            label: "Luz",
            grants: [
              { type: "resistance", damageType: "luz", value: 10 },
              { type: "spell", spellId: "qareen-tatuagem-luz" },
            ],
          },
          {
            type: "grantBundle",
            label: "Trevas",
            grants: [
              { type: "resistance", damageType: "trevas", value: 10 },
              { type: "spell", spellId: "qareen-tatuagem-trevas" },
            ],
          },
        ],
      },
    ],
    supplementSource: "Livro Básico",
  },

  // ── Golem ──────────────────────────────────────────────────
  // Construto. Sem variante. Sem bônus de atributo base.
  {
    id: "golem",
    name: "Golem",
    description:
      "Constructos criados por magia arcana, os golens são seres artificiais dotados de consciência e livre-arbítrio.",
    creatureType: "Construto",
    size: "Médio",
    grants: [
      { type: "ability", abilityId: "golem-imune-mental" },
      { type: "ability", abilityId: "golem-sem-metabolismo" },
      { type: "resistance", damageType: "veneno", value: 999 },
    ],
    supplementSource: "Livro Básico",
  },
];
```

- [ ] **Step 2: Verificar compilação**

```bash
npx tsc --noEmit
```

Esperado: sem erros novos. O arquivo novo compila limpo.

- [ ] **Step 3: Commit**

```bash
git add src/lib/data/races/mock.ts
git commit -m "feat(races): add MOCK_RACES with Humano, Suraggel, Qareen, Golem"
```

---

## Task 6: Engine — `case "grantBundle"` em grants.ts

**Files:**
- Modify: `src/lib/engine/grants.ts`
- Modify: `src/lib/engine/grants.test.ts`

- [ ] **Step 1: Escrever o teste antes da implementação**

Em `src/lib/engine/grants.test.ts`, localizar o bloco `describe("choice", ...)` (ou o final do arquivo) e adicionar um novo bloco:

```ts
describe("grantBundle", () => {
  it("expande grants internos quando bundle está em resolvedChoices", () => {
    const result = resolveGrants(
      [
        {
          type: "choice",
          choiceId: "test:linhagem",
          pick: 1,
          options: [],
        },
      ],
      ctx({
        resolvedChoices: {
          "test:linhagem": [
            {
              type: "grantBundle",
              label: "Aggelus",
              grants: [
                { type: "attribute", attr: "int", value: 2 },
                { type: "attribute", attr: "cha", value: 1 },
              ],
            },
          ],
        },
      })
    );
    expect(result.attributes.int).toBe(2);
    expect(result.attributes.cha).toBe(1);
  });

  it("bundle aninhado não gera pendingChoice quando escolha satisfeita", () => {
    const result = resolveGrants(
      [
        {
          type: "choice",
          choiceId: "test:linhagem",
          pick: 1,
          options: [],
        },
      ],
      ctx({
        resolvedChoices: {
          "test:linhagem": [
            {
              type: "grantBundle",
              label: "Aggelus",
              grants: [{ type: "attribute", attr: "int", value: 2 }],
            },
          ],
        },
      })
    );
    expect(result.pendingChoices).toHaveLength(0);
  });
});
```

- [ ] **Step 2: Rodar o teste para confirmar que falha**

```bash
npx vitest run src/lib/engine/grants.test.ts
```

Esperado: FAIL — `grantBundle` cai no `default` do switch (que faz `void _exhaustive`), ou seja, o bundle é ignorado e os atributos ficam em 0. O teste deve acusar `expected 0 to be 2`. Isso confirma que o teste está correto.

- [ ] **Step 3: Implementar o `case "grantBundle"` em grants.ts**

Em `src/lib/engine/grants.ts`, localizar o `switch (g.type)` dentro da função `apply`. Adicionar ANTES do bloco `default`:

```ts
      case "grantBundle":
        for (const ig of g.grants) apply(ig, visiting);
        break;
```

O trecho final do switch fica:

```ts
      case "conditional":
        out.conditionals.push({ when: g.when, grants: g.grants });
        break;
      case "choice": {
        // ... código existente sem alteração ...
        break;
      }
      case "grantBundle":
        for (const ig of g.grants) apply(ig, visiting);
        break;
      default: {
        const _exhaustive: never = g;
        void _exhaustive;
      }
```

- [ ] **Step 4: Rodar o teste para confirmar que passa**

```bash
npx vitest run src/lib/engine/grants.test.ts
```

Esperado: PASS em todos os testes do arquivo, incluindo os dois novos.

- [ ] **Step 5: Rodar a suite completa**

```bash
npx vitest run
```

Esperado: todos os testes passam.

- [ ] **Step 6: Verificar compilação**

```bash
npx tsc --noEmit
```

Esperado: 0 erros. O `_exhaustive: never` agora tem `grantBundle` coberto.

- [ ] **Step 7: Commit**

```bash
git add src/lib/engine/grants.ts src/lib/engine/grants.test.ts
git commit -m "feat(engine): add case grantBundle — expande grants internos recursivamente"
```

---

## Task 7: Select queries — incluir creatureType e size

**Files:**
- Modify: `src/app/personagens/criar/page.tsx`
- Modify: `src/app/regras/racas/page.tsx`

- [ ] **Step 1: Atualizar select da query de raça em `personagens/criar/page.tsx`**

Localizar o `prisma.race.findMany` e adicionar os dois campos ao `select`:

```ts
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
  creatureType: true,   // novo
  size: true,           // novo
},
```

- [ ] **Step 2: Atualizar select da query de raça em `regras/racas/page.tsx`**

Localizar o `prisma.race.findMany` e adicionar os dois campos ao `select`:

```ts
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
  creatureType: true,   // novo
  size: true,           // novo
},
```

- [ ] **Step 3: Verificar compilação**

```bash
npx tsc --noEmit
```

Esperado: 0 erros. Os tipos inferidos pelo Prisma agora incluem `creatureType` e `size` nos resultados das queries.

- [ ] **Step 4: Rodar suite completa**

```bash
npx vitest run
```

Esperado: todos os testes passam.

- [ ] **Step 5: Commit final**

```bash
git add src/app/personagens/criar/page.tsx src/app/regras/racas/page.tsx
git commit -m "feat(pages): Race select inclui creatureType e size"
```

---

## Critérios de conclusão

- `npx tsc --noEmit` limpo (0 erros) após cada task
- `npx vitest run` verde após cada task
- `MOCK_RACES` compila sem `as any`
- `npx prisma migrate dev` aplica sem erro
- Personagens existentes não quebram (todos os campos novos têm DB default)
