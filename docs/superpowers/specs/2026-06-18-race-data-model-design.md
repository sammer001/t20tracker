# Race Data Model — Design Spec

**Data:** 2026-06-18  
**Escopo:** Expandir o modelo de dados de Raça para suportar tipo de criatura, tamanho e variantes (sub-raças) via sistema de grants existente.  
**Fora de escopo:** UI de seleção de variante, Códice de Ameaças, migração do catálogo completo de raças.

---

## Contexto

O modelo atual de `Race` é flat: bônus de atributo fixos + `specialAbilities: Json`. Não suporta:
- Tipo de criatura (Humanoide vs Construto vs Espírito etc.)
- Tamanho
- Variantes que alteram grants da raça (Suraggel: Aggelus/Sulfure; Qareen: 6 elementos)

Adicionalmente, as escolhas de criação (distribuição de atributos do Humano, linhagem do Suraggel) vivem apenas no estado do componente — não são persistidas no banco.

---

## Decisões arquiteturais

| Questão | Decisão | Razão |
|---------|---------|-------|
| Escopo | Prisma + TypeScript | Terminar de uma vez |
| Variantes | In-engine como `choice` node | Consistente com o sistema de grants existente; sem FK extra no Character |
| Persistência das escolhas | `resolvedChoices: Json` no `Character` | Único campo cobre variante racial + atributos flexíveis + futuros choices |
| `grantBundle` | Novo tipo no union `Grant` | Extensão mínima; o engine resolve recursivamente como demais grants |
| `CreatureType`/`SizeCategory` | String unions em `src/types/index.ts` | Sem custo de bundle; compatível com Prisma `String`; reutilizável |

---

## 1. Novos tipos compartilhados — `src/types/index.ts`

Acrescentar ao arquivo existente (sem novo arquivo):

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

Atualizar a interface `Race` existente:

```ts
export interface Race {
  // ... campos existentes mantidos ...
  creatureType: CreatureType;   // novo — DB default "Humanoide"
  size: SizeCategory;           // novo — DB default "Médio"
}
```

---

## 2. `grantBundle` — `src/types/grants.ts`

Uma linha adicionada ao union `Grant`:

```ts
| { type: "grantBundle"; label: string; grants: Grant[] }
```

**Semântica:** quando um `grantBundle` é selecionado como opção de um nó `choice`, o engine aplica todos os seus `grants` internos. Recursive-safe — `grants: Grant[]` já é o tipo base do sistema.

**ResolvedChoices:** a tipagem existente `Record<string, Grant[]>` continua válida. Para um bundle escolhido, `resolvedChoices["race:suraggel:linhagem"]` armazena o `grantBundle` **intacto** (não expandido):
```json
{ "race:suraggel:linhagem": [{ "type": "grantBundle", "label": "Aggelus", "grants": [...] }] }
```
O label é preservado para exibição na UI ("você escolheu: Aggelus"). O engine expande via `case "grantBundle"` ao aplicar — mesmo caminho de código do caso geral.

---

## 3. `RaceDef` atualizado — `src/lib/data/races/types.ts`

```ts
import type { CreatureType, SizeCategory } from "../../../types";

export interface RaceDef {
  id: string;
  name: string;
  description: string;
  creatureType: CreatureType;   // novo
  size: SizeCategory;           // novo
  grants: Grant[];
  supplementSource: string;
}
```

Os três arquivos de raça existentes (`anao.ts`, `humano.ts`, `osteon.ts`) precisam ser atualizados com os campos novos.

---

## 4. Prisma schema

### 4a. Model `Race`

```prisma
model Race {
  // ... campos existentes ...
  creatureType  String  @default("Humanoide") @map("creature_type")
  size          String  @default("Médio")     @map("size")
}
```

Defaults seguros: rows existentes não quebram. A migração é não-destrutiva.

### 4b. Model `Character`

```prisma
model Character {
  // ... campos existentes ...
  resolvedChoices  Json  @default("{}") @map("resolved_choices")
}
```

Persiste `ResolvedChoices` (tipo já existente em `types/grants.ts`): `Record<string, Grant[]>`. Cobre atualmente:
- Distribuição de atributos raciais (Humano, Osteon)
- Variante racial (Suraggel, Qareen)
- Futuros choices de classe/origem

### 4c. Select queries

As queries de `Race` em `personagens/criar/page.tsx` e `regras/racas/page.tsx` precisam incluir os campos novos:
```ts
select: { /* campos existentes */, creatureType: true, size: true }
```

---

## 5. `MOCK_RACES` — `src/lib/data/races/mock.ts`

Arquivo novo com quatro raças demonstrando todos os padrões. Exporta `MOCK_RACES: RaceDef[]`.

### Humano — sem variante, attributeChoice livre

```ts
{
  id: "humano", name: "Humano",
  creatureType: "Humanoide", size: "Médio",
  grants: [
    { type: "attributeChoice", choiceId: "race:humano:boost", value: 1, count: 3 },
    { type: "ability", abilityId: "humano-versatil" },
  ],
}
```

### Suraggel — choice entre dois grantBundles

```ts
{
  id: "suraggel", name: "Suraggel",
  creatureType: "Espírito", size: "Médio",
  grants: [
    {
      type: "choice", choiceId: "race:suraggel:linhagem", pick: 1, options: [
        {
          type: "grantBundle", label: "Aggelus",
          grants: [
            { type: "attribute", attr: "int", value: 2 },
            { type: "attribute", attr: "cha", value: 1 },
            { type: "sense", sense: "darkvision", range: 9 },
            { type: "ability", abilityId: "suraggel-aggelus" },
          ],
        },
        {
          type: "grantBundle", label: "Sulfure",
          grants: [
            { type: "attribute", attr: "str", value: 2 },  // placeholder — verificar livro
            { type: "attribute", attr: "con", value: 1 },  // placeholder — verificar livro
            { type: "ability", abilityId: "suraggel-sulfure" },
          ],
        },
      ],
    },
  ],
}
```

> **Atenção:** os bônus de atributo do Suraggel são placeholders. Verificar contra o Livro Básico T20 antes de promover para o catálogo de produção.

### Qareen — bônus base + choice de elemento

```ts
{
  id: "qareen", name: "Qareen",
  creatureType: "Humanoide", size: "Médio",
  grants: [
    { type: "attribute", attr: "cha", value: 2 },  // bônus base de todos os Qareen
    {
      type: "choice", choiceId: "race:qareen:elemento", pick: 1, options: [
        {
          type: "grantBundle", label: "Fogo",
          grants: [
            { type: "resistance", damageType: "fogo", value: 10 },
            { type: "spell", spellId: "qareen-tatuagem-fogo" },
          ],
        },
        {
          type: "grantBundle", label: "Água",
          grants: [
            { type: "resistance", damageType: "água", value: 10 },
            { type: "spell", spellId: "qareen-tatuagem-agua" },
          ],
        },
        // Terra, Ar, Luz, Trevas — mesmo padrão
      ],
    },
  ],
}
```

> **Atenção:** as magias de Tatuagem Mística e valores de resistência são placeholders. Verificar contra o Livro Básico T20.

### Golem — Construto, sem variante

```ts
{
  id: "golem", name: "Golem",
  creatureType: "Construto", size: "Médio",
  grants: [
    { type: "ability", abilityId: "golem-imune-mental" },
    { type: "ability", abilityId: "golem-sem-metabolismo" },
    { type: "resistance", damageType: "veneno", value: 999 },
  ],
}
```

---

## 6. Impacto no engine

### `src/lib/engine/character.ts` (ou resolvedor de grants)

Adicionar um `case "grantBundle"` ao loop de resolução de grants. Quando o engine encontrar um `grantBundle` como resultado de um `choice` resolvido, itera sobre seus `grants` internos e os aplica normalmente:

```ts
case "grantBundle":
  // expande os grants internos recursivamente
  applyGrants(grant.grants, context);
  break;
```

### `resolvedChoices` no engine

Ao inicializar o personagem, `character.resolvedChoices` (JSON do DB) é deserializado como `ResolvedChoices` (já tipado em `types/grants.ts`) e passado ao engine para resolver os nós `choice` pendentes.

---

## 7. Ordem de implementação e dependências

```
Rodada 1 — types/index.ts: CreatureType, SizeCategory, Race+2 campos
Rodada 2 — types/grants.ts: grantBundle no union Grant
Rodada 3 — data/races/types.ts: RaceDef+2 campos; anao/humano/osteon atualizados
Rodada 4 — prisma/schema.prisma: Race+2 campos, Character+resolvedChoices → migração
Rodada 5 — data/races/mock.ts: MOCK_RACES com 4 raças
Rodada 6 — engine: case "grantBundle"; leitura de resolvedChoices
Rodada 7 — select queries: pages atualizadas para incluir creatureType/size
```

Rodadas 1–3 são independentes entre si. Rodada 4 (Prisma) pode correr em paralelo com 1–3. Rodada 5 depende de 1–3. Rodada 6 depende de 2. Rodada 7 depende de 4.

---

## Critério de conclusão

- `npx tsc --noEmit` limpo após cada rodada
- `vitest run` verde após cada rodada
- `MOCK_RACES` passa no type-checker sem `as any`
- `npx prisma migrate dev` aplica sem erro
- Personagens existentes não quebram (campos novos têm defaults)
