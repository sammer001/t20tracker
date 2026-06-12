# Sistema de Poderes — Design Spec
**Data:** 2026-06-12  
**Branch:** feat/spell-access-grants  
**Status:** Aprovado

---

## Contexto

O Motor de Grants (types/grants.ts + lib/engine/grants.ts) já suporta `ChoiceQuery` e o campo `query?` no union `Grant`. Os tipos `Power`, `PowerCategory` e `Prerequisite` existem em `src/types/powers.ts`. O catálogo inicial (`GENERAL_POWERS`: Esquiva, Foco em Arma, Magia Discreta) existe em `src/lib/data/powers/general.ts`. O validador `validatePrerequisites` existe em `src/lib/utils/prerequisites.ts`.

**O que falta são 3 gaps de integração** — os tipos e dados estão prontos mas o resolver e as origens ainda não estão conectados.

---

## Gap 1 — `PendingChoice` precisa expor `query` para a UI

**Arquivo:** `src/types/grants.ts`

Adicionar `query?: ChoiceQuery` à interface `PendingChoice`. Quando o resolver enfileira uma escolha que veio de um choice com query, a UI precisa saber que é uma "escolha dinâmica por categoria de poder" — não apenas uma lista de grants anônimos.

```ts
export interface PendingChoice {
  choiceId: string;
  pick: number;
  remaining: number;
  options: Grant[];
  swappable?: { match: "skill"; to: Grant };
  collidingSkills?: string[];
  query?: ChoiceQuery;   // ← novo
}
```

---

## Gap 2 — Resolver processa `query` via `ResolveContext.powerCatalog`

**Arquivo:** `src/lib/engine/grants.ts`

### ResolveContext
Adicionar `powerCatalog?: Power[]` seguindo o mesmo padrão de `abilityDefs`:

```ts
export interface ResolveContext {
  level: number;
  resolvedChoices?: ResolvedChoices;
  abilityDefs?: Record<string, { grants?: Grant[] }>;
  trainedSkills?: Set<string>;
  powerCatalog?: Power[];   // ← novo
}
```

### case "choice": — lógica de query

Quando `g.query` está presente e `ctx.powerCatalog` está disponível, o resolver filtra o catálogo por `query.category` e converte cada poder em `{ type: "ability", abilityId: power.id }`. Esse array complementa (ou substitui) `g.options` vazio:

```
query presente + powerCatalog disponível
  → filtrar por category → converter para ability grants
  → resultado é ADITIVO: [...g.options, ...queryResolved]
  (allows: origem com 3 opções fixas + "any combat power" numa pool combinada)
query ausente ou sem powerCatalog
  → comportamento atual (usa g.options estático)
```

O `PendingChoice` enfileirado inclui `query` para que a UI possa rotular a escolha adequadamente.

---

## Gap 3 — `character.ts` mescla `GENERAL_POWERS` em `abilityDefs`

**Arquivo:** `src/lib/engine/character.ts`

Para que os grants de um poder (ex: Esquiva → `defense +2`, `dex +2`) sejam expandidos automaticamente quando o poder é escolhido, os poderes precisam estar presentes em `abilityDefs`. O pipeline já faz isso para `ABILITY_DEFS`; basta mesclar:

```ts
import { GENERAL_POWERS } from "../data/powers/general";

const powerAbilityDefs = Object.fromEntries(
  GENERAL_POWERS.map((p) => [p.id, { grants: p.grants }])
);
const resolveCtx = {
  level: input.level,
  resolvedChoices: input.resolvedChoices,
  abilityDefs: { ...ABILITY_DEFS, ...powerAbilityDefs },
  trainedSkills: input.trainedSkills,
  powerCatalog: input.powerCatalog,  // ← repassado de DeriveInput
};
```

`DeriveInput` ganha `powerCatalog?: Power[]` para que o chamador (store/hooks) possa injetar o catálogo sem acoplamento circular.

---

## Gap 4 — Origens refatoradas: `benefitOptions` → `grants`

**Arquivo:** `src/lib/constants/origins.ts`

### Regra de conversão

| Tipo de benefício | Como fica em `grants` |
|---|---|
| Perícia nomeada (Luta, Atuação…) | `{ type: "skill", skill: "..." }` em `options` |
| Poder nomeado (Atraente, Pão e Circo…) | `{ type: "ability", abilityId: "..." }` em `options` |
| "Um poder de combate" genérico | `query: { entity: "power", category: ["combat"] }` |

Todas as origens recebem um `grants` com um único choice cobrindo todas as opções (skills + poderes). A interface `OriginDef` já tem `grants?: Grant[]` — só popular.

### Origens com "poder genérico de categoria"

Capanga (`capanga-poder-de-combate`), Guarda (`guarda-poder-de-combate`) e Assistente de Laboratório (`assistente-de-laboratorio-poder-da-tormenta`) têm itens de `benefitOptions` sem ID real de poder. Estes viram `query`:

```ts
// Capanga
grants: [{
  type: "choice", choiceId: "capanga:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "luta" },
    { type: "skill", skill: "intimidacao" },
    { type: "ability", abilityId: "confissao" },
  ],
  query: { entity: "power", category: ["combat"] },  // "um poder de combate"
}]
```

### Origens com poderes todos nomeados

Gladiador, Acólito, Aristocrata, etc.: todos os options são estáticos (skills + ability grants nomeados), sem query.

```ts
// Gladiador
grants: [{
  type: "choice", choiceId: "gladiador:beneficios", pick: 2,
  options: [
    { type: "skill", skill: "atuacao" },
    { type: "skill", skill: "intimidacao" },
    { type: "skill", skill: "luta" },
    { type: "ability", abilityId: "atraente" },
    { type: "ability", abilityId: "pao-e-circo" },
    { type: "ability", abilityId: "torcida" },
  ],
}]
```

`benefitOptions` é **removido** de `OriginDef` (era o modelo legado — agora os `grants` são a fonte de verdade). A interface `OriginBenefit` e o tipo `BenefitType` também são removidos do arquivo.

---

## Arquivos tocados

| Arquivo | Tipo de mudança |
|---|---|
| `src/types/grants.ts` | Adicionar `query?` a `PendingChoice` |
| `src/lib/engine/grants.ts` | `ResolveContext.powerCatalog`; `case "choice"` com query |
| `src/lib/engine/character.ts` | Mesclar GENERAL_POWERS em abilityDefs; `DeriveInput.powerCatalog` |
| `src/lib/constants/origins.ts` | Remover `benefitOptions`/`OriginBenefit`/`BenefitType`; popular `grants` em todas as origens |
| Componentes que leem `benefitOptions` | Remover uso — a origin-store/hook deve derivar escolhas de `pendingChoices` |

---

## Fora de escopo

- UI de seleção de poderes (PendingChoice renderizado pela ficha)
- Catálogo completo de poderes (apenas os 3 do MVP: Esquiva, Foco em Arma, Magia Discreta)
- Poderes de Classe (estrutura definida em `types/powers.ts` mas catálogo vazio por enquanto)
- Testes do resolver (cobertos por `character.test.ts` existente)

## Nota de migração de componentes

Qualquer componente React que hoje itera `origin.benefitOptions` para exibir opções de escolha de origem deve migrar para ler `pendingChoices` do `DerivedCharacter` (já produzido pelo resolver). Essa migração de UI é feita num passo separado após esta spec estar em produção.
