# Catálogo de Poderes/Perícias como Fonte Única — Design

**Data:** 2026-06-16
**Branch:** `feat/spell-access-grants`
**Status:** aprovado (design), pendente revisão do spec

## Objetivo

Definir cada Poder e cada descrição de Perícia **uma única vez** num catálogo, e fazer
origens (e todo o resto) referenciarem por **id canônico** — eliminando a redigitação
de poderes/descrições que se repetem entre origens (ex.: *Sortudo* aparece em várias).

## Arquitetura (resumo)

O motor de Grants e o picker **já resolvem poder por id** contra um catálogo único
(`GENERAL_POWERS`), ligado nos dois lados. A redigitação existe só porque (a) as origens
usam ids prefixados por origem (`artesao-sortudo` ≠ `artista-sortudo`) em vez do id
canônico (`sortudo`), (b) os poderes ainda não estão no catálogo, e (c) `OriginSelection`
renderiza de `benefitOptions` (texto duplicado por origem) em vez de resolver do catálogo.
Este trabalho fecha esses três pontos.

**Tech stack:** Next.js 14, TypeScript, Zustand, Vitest (environment node), Tailwind.

---

## Estado atual (aterrissado no código)

- **Motor cascateia mecânica por id:** `grants.ts` caso `ability` busca
  `abilityDefs[id].grants` e aplica recursivamente (`src/lib/engine/grants.ts:247`).
  `abilityDefs` é montado a partir do `powerCatalog` (`src/lib/engine/character.ts:158`).
- **Picker resolve texto por id:** `pickerOptions.grantView` caso `ability` faz
  `catalogs.powers.find(p => p.id === abilityId)` e puxa `name` + `description`
  (`src/lib/ui/pickerOptions.ts:34`).
- **Mesmo catálogo nos dois lados:** motor (`src/lib/engine/character.ts:437`,
  `powerCatalog: GENERAL_POWERS`) e picker (`src/components/character-sheet/PendingChoicesDrawer.tsx:16`,
  `powers: GENERAL_POWERS`).
- **`GENERAL_POWERS` tem só 3 entradas** hoje: esquiva, foco-em-arma, magia-discreta
  (`src/lib/data/powers/general.ts:19`).
- **Origem já emite `grants`:** `originGrants()` prefere `origin.grants` e só cai em
  `benefitOptions` como fallback (`src/lib/engine/sources.ts:111`).
- **`benefitOptions` sobrevive em dois lugares:** render do `OriginSelection`
  (`src/components/character-sheet/OriginSelection.tsx:119`, via `benefitVm`) e o
  mapeamento `toggleOriginBenefit` na store (`src/store/character-store.ts:501`).
- **Perícia não tem descrição:** `SkillDef = { name, attr, untrained }`
  (`src/lib/constants/skills.ts:7`); `SKILL_BY_NAME` já existe como registry.
- **Duplicação concreta** em `origins.ts`: *Sortudo* (`artesao-sortudo`,
  `artista-sortudo`), *Vontade de Ferro* (acólito, curandeiro, eremita, estudioso),
  *Torcida* (artista, circense, gladiador), *Vitalidade*, *Lobo Solitário*, *Atraente*,
  *Venefício* — cada um redefinido por origem, a maioria com `description: ""`.

## Decisões de design

1. **Escopo: fonte única completa.** Cria a infraestrutura, converte as ~20 origens já
   preenchidas para ids canônicos, e **remove `benefitOptions`** convergindo o
   `OriginSelection` + store no caminho do picker.
2. **Modelo geral-vs-exclusivo: categoria `granted`.** O enum `PowerCategory` já tem
   `"granted"` (= "Concedido por divindade/origem", `src/types/powers.ts:18`). Feature
   exclusiva de uma origem → `category: "granted"`. Poder Geral de verdade → categoria
   real. Como nenhuma query pede `["granted"]`, exclusivos **nunca** poluem os pools de
   `query: { entity: "power", category: [...] }`. **Zero mudança no resolver.**

---

## §1 — Catálogo de poderes (uma definição por id canônico)

### Estrutura de arquivos

```
src/lib/data/powers/
  general.ts   → Poderes Gerais de verdade (categoria real do livro)
  origin.ts    → features exclusivas de origem (category: "granted")  [NOVO]
  index.ts     → ALL_POWERS + POWER_BY_ID                              [NOVO]
```

- `index.ts` exporta:
  ```ts
  export const ALL_POWERS: Power[] = [...GENERAL_POWERS, ...ORIGIN_POWERS];
  export const POWER_BY_ID: Record<string, Power> =
    Object.fromEntries(ALL_POWERS.map((p) => [p.id, p]));
  ```
- **`ALL_POWERS` substitui `GENERAL_POWERS`** nos dois consumidores existentes
  (`character.ts:437` e `PendingChoicesDrawer.tsx:16`). Nenhuma fiação nova: o
  `category: "granted"` é o que mantém a correção dos pools, mesmo no array unificado.

### Conteúdo

- **`general.ts`** cresce com os Poderes Gerais referenciados pelas origens. Os de
  **combate** precisam de `category: "combat"` para aparecerem corretamente nos pools de
  Capanga/Guarda (ex.: `combate-defensivo`, `estilo-de-disparo`). Os demais Poderes Gerais
  (`sortudo`, `vontade-de-ferro`, `atraente`, `acrobatico`, `vitalidade`, `veneficio`,
  `torcida`, `lobo-solitario`, `sentidos-agucados`, `medicina`, `comandar`, `investigador`,
  `aparencia-inofensiva`…) usam a categoria do livro; como nenhuma query os pede, a
  categoria exata não afeta pools.
- **`origin.ts`** recebe as features exclusivas, todas `category: "granted"`:
  `membro-da-igreja`, `amigo-especial`, `lembrancas-graduais`, `sangue-azul`,
  `frutos-do-trabalho`, `dom-artistico`, `esse-cheiro`, `a-prova-de-tudo`, `confissao`,
  `truque-de-magica`, `punguista`, `medico-de-campo`, `busca-interior`,
  `palpite-fundamentado`, `agua-no-feijao`, `cultura-exotica`, `pao-e-circo`, `detetive`,
  `desejo-de-liberdade`, `bravura`…
- Cada entrada: `description` + `grants` escritos **1×**. Descrições hoje presentes em
  `benefitOptions` são **preservadas**; as vazias (`""`) viram `// TODO` no catálogo
  (um único lugar para preencher).

### Regra de classificação (aplicada pelo autor, que conhece T20)

> É Poder Geral do livro (usável por qualquer um)? → `general.ts`, categoria real.
> É benefício que só existe nesta origem? → `origin.ts`, `category: "granted"`.

Invariante crítico de correção: poderes que devem aparecer nos pools de query
(combate/tormenta) têm a categoria correspondente; tudo que é exclusivo de origem é
`granted`. O teste de paridade (§4) garante que nenhuma origem referencie id órfão.

### Referência nas origens

```ts
// antes (duplicado, prefixado por origem):
options: [ { type: "ability", abilityId: "artesao-sortudo" } ]   // e "artista-sortudo"…

// depois (id canônico, compartilhado):
options: [ { type: "ability", abilityId: "sortudo" } ]
```

---

## §2 — Perícias com descrição escrita 1×

- Adiciona `description: string` ao `SkillDef` (`src/lib/constants/skills.ts:7`). As 29
  perícias recebem a descrição **1×**; `SKILL_BY_NAME` já é o registry de leitura.
- `QueryCatalogs` (`src/lib/engine/queryResolver.ts:20`) ganha
  `skills?: Record<string, SkillDef>`.
- `grantView` caso `skill` (`src/lib/ui/pickerOptions.ts:38`) passa a resolver
  `description` + tag de atributo a partir do catálogo de perícias (hoje a opção de
  perícia não mostra descrição — ganho de consistência também no picker genérico).
- Os consumidores que montam `QueryCatalogs` (`PendingChoicesDrawer`, `dev/ui`, e o novo
  caminho do `OriginSelection`) passam `skills: SKILL_BY_NAME`.

---

## §3 — Origem é uma só declaração

A choice `:beneficios` em `origin.grants` **já enumera** tudo que a origem oferece (cada
opção é um grant `{ skill }` ou `{ ability: id }`). Ela passa a ser a **única** fonte de
verdade do passo de Origem.

- **Remove** `OriginDef.benefitOptions`, o tipo `OriginBenefit` e o helper `benefitVm`
  (`src/lib/constants/origins.ts`, `OriginSelection.tsx`).
- **`OriginSelection`** renderiza via `buildPickerOptions(choiceBeneficios, catalogs, selectedIds)`
  — o **mesmo** caminho do picker genérico — resolvendo nome/descrição dos catálogos
  (poder por id; perícia por nome). A colisão de perícia já-treinada continua tratada
  pelo `collidingSkills`/estado `alreadyOwned` que `buildPickerOptions` já produz.
  - Para alimentar `buildPickerOptions`, constrói-se um objeto no formato `PendingChoice`
    a partir do choice `:beneficios` da origem (`choiceId`, `pick: 2`, `options`), com
    `collidingSkills` derivado das perícias já treinadas (`useAllTrainedSkills`).
    `selectedIds` vem dos grants já em `resolvedChoices["${origin}:beneficios"]`.
- **`toggleOriginBenefit`** (`src/store/character-store.ts:495`) para de consultar
  `benefitOptions`; mapeia o grant escolhido a partir das `options` do choice
  `:beneficios` da origem (lookup por id de opção → grant). Continua gravando em
  `resolvedChoices["${origin}:beneficios"]` com trava de `pick = 2`.
- **Remove o fallback de `benefitOptions`** em `originGrants()`
  (`src/lib/engine/sources.ts:114`) — o motor já prefere `origin.grants`. Origens stub
  (sem grants) simplesmente não emitem choice de benefício até serem preenchidas.

---

## §4 — Escopo, não-objetivos e testes

### Faz
- Infraestrutura: `powers/origin.ts`, `powers/index.ts` (`ALL_POWERS`), troca dos
  consumidores para `ALL_POWERS`, `description` em `SkillDef`, `skills` em `QueryCatalogs`.
- Migração das ~20 origens já preenchidas para ids canônicos + remoção de `benefitOptions`
  e convergência `OriginSelection`/store/sources.
- Descrições preservadas; vazias viram `// TODO` no catálogo (1 lugar).

### Não faz (YAGNI / fora de escopo)
- `grantedItems` abstratos ("uma arma simples corpo a corpo", "arma exótica") — dependem
  de flags no modelo de item; já têm TODO próprio em `origins.ts`.
- As 14 origens stub (herdeiro, marujo, mateiro…) — preenchidas **depois** com o novo
  padrão; este trabalho é o que destrava esse cadastro.
- Transcrever conteúdo licenciado do livro — os textos de `description` são fornecidos
  pelo autor; a migração preserva o que existe e marca TODO no resto.

### Testes
- **Paridade de catálogo** (`src/lib/data/classes/catalog-parity.test.ts` ou novo
  `powers`): para toda origem, todo `abilityId` referenciado em `grants` existe em
  `POWER_BY_ID` — **zero id órfão**. (Captura erro de digitação de id na migração.)
- **Cobertura do enum:** todo poder em `ORIGIN_POWERS` tem `category: "granted"`.
- **`tsc --noEmit` + `vitest run` verdes** — baseline limpa; qualquer erro é regressão.
- TSX (`OriginSelection`) verificado por `tsc` (sem RTL/jsdom, conforme convenção).

## Raio de impacto (arquivos)

| Arquivo | Mudança |
|---|---|
| `src/lib/data/powers/general.ts` | +Poderes Gerais referenciados pelas origens |
| `src/lib/data/powers/origin.ts` | **novo** — features exclusivas (`granted`) |
| `src/lib/data/powers/index.ts` | **novo** — `ALL_POWERS` + `POWER_BY_ID` |
| `src/lib/engine/character.ts` | `GENERAL_POWERS` → `ALL_POWERS` (import + default `powerCatalog` na linha 437; `abilityDefs` herda automaticamente) |
| `src/components/character-sheet/PendingChoicesDrawer.tsx` | `GENERAL_POWERS` → `ALL_POWERS`; `skills: SKILL_BY_NAME` |
| `src/lib/constants/skills.ts` | `+description` em `SkillDef` + textos 1× |
| `src/lib/engine/queryResolver.ts` | `QueryCatalogs.skills?` |
| `src/lib/ui/pickerOptions.ts` | `grantView` perícia resolve descrição/atributo do catálogo |
| `src/lib/constants/origins.ts` | ids canônicos; **remove** `benefitOptions` + `OriginBenefit` |
| `src/components/character-sheet/OriginSelection.tsx` | render via `buildPickerOptions`; remove `benefitVm` |
| `src/store/character-store.ts` | `toggleOriginBenefit` mapeia das `options` do choice |
| `src/lib/engine/sources.ts` | remove fallback de `benefitOptions` |
| `*/catalog-parity.test.ts` | teste de id órfão + categoria `granted` |
