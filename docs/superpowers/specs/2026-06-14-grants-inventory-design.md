# Grants Data-Driven + Inventário com Slots Especiais — Design

**Data:** 2026-06-14
**Status:** Aprovado (aguardando revisão do spec antes do plano)
**Branch alvo:** `feat/spell-access-grants` (ou branch dedicada a definir no plano)

---

## Objetivo

Estender o Motor de Grants existente para suportar:

1. Escolhas de item **declarativas por query** (Soldado escolhe arma marcial sem hardcode).
2. Tipos de item especiais (**companion / mount / vehicle**) com tags.
3. Slots dedicados para aliados/veículos, exclusão da carga pessoal, e **cargo por instância** de veículo.
4. **Bônus reativos** portados por itens equipados, com a regra T20 de não-acumulação por `bonusType`.

Tudo construído **sobre o pipeline de grants já existente** — sem selector paralelo, sem duplicar maquinaria.

---

## Princípio de Não-Regressão

A propriedade de segurança que guia todo o design:

> **Nenhum grant existente muda de comportamento.** Todos os caminhos novos são aditivos. O catálogo público `CREATION_ITEMS` continua válido para todos os consumidores atuais; nenhum grant atual carrega `bonusType`, então o sistema de stacking novo não afeta nada do que já roda.

Isto é o que satisfaz o pedido "implementar sem quebrar tudo".

---

## Decisões de Escopo (fechadas no brainstorming)

| Decisão | Escolha | Consequência |
|---|---|---|
| Camada de item | **Criação** (`CreationItem`/`creationInventory`/`equippedItems`) | Zero toque em DB/Prisma/API. É onde a injeção grant→item já vive. |
| Sistema de bônus | **Genérico** com `bonusType` (perícia + defesa + deslocamento + atributo) | Mais fiel ao T20; stacking centralizado em um lugar. |
| Carga de veículo | **Excluir da carga pessoal + capacidade própria** | Subsistema de cargo contido. |
| Cargo do veículo | **Por instância** (`Record<instanceId, CreationItem[]>`) | Cada montaria/veículo equipado tem sua própria lista e capacidade. |
| Estado de inventário | **Estender** o que existe (não renomear) | Menos churn na store/UI/persistência; sem migração de saves. |
| Dados de companions/T20 | Preenchidos do livro pelo dev (Claude), revisados pelo usuário | Estrutura primeiro, valores depois. |

---

## Estado Atual Relevante (baseline)

- **Motor** (`src/lib/engine/grants.ts`): `resolveGrants(grants, ctx) → ResolvedGrants`, `mergeResolved`. Já existe `ChoiceQuery { entity: "power"; category? }` resolvida contra `ctx.powerCatalog` no handler de `choice` ([grants.ts:271]).
- **Adaptadores** (`src/lib/engine/sources.ts`): race/class/origin/item → `Grant[]`. `itemGrants(item: Item)` mapeia só bônus de atributo do tipo `Item` (DB layer).
- **Inventário derivado** (`src/lib/engine/inventory.ts`): itens concedidos DERIVADOS de `resolved.items` via `grantedCreationItems` → `effectiveInventory`.
- **Pipeline** (`src/lib/engine/character.ts`): `deriveCharacter(input)`. Carga lê `input.inventory` = `creationInventory` (`CreationItem[]`, tem `category`). `collectGrants` recebe `equippedItems` do **`character.inventory` (Item layer)**, NÃO da store `equippedItems` (CreationItem). `useDerivedCharacter` monta o `DeriveInput`.
- **Store** (`src/store/character-store.ts`): `creationInventory: CreationItem[]` + `equippedItems: Partial<Record<EquipSlot, CreationItem>>`.
- **Catálogo** (`src/lib/constants/items.ts`): `CreationItemDef`, `EquipSlot`, `ItemCategory = "weapon"|"armor"|"shield"|"gear"`, dict `CREATION_ITEMS`.
- **UI de origem** (`src/components/character-sheet/OriginSelection.tsx`): renderiza benefícios; consumirá queries de item.

---

## Arquitetura / Estrutura de Arquivos

| Arquivo | Ação | Responsabilidade |
|---|---|---|
| `src/types/grants.ts` | Modificar | `EntityQuery` (union), `skillBonus` grant, `bonusType?` opcional em defense/movement/attribute |
| `src/lib/engine/queryResolver.ts` | **Criar** | `resolveEntityQuery(query, catalogs) → Grant[]` puro, switch por `entity` |
| `src/lib/engine/queryResolver.test.ts` | **Criar** | Filtros de item/power/spell |
| `src/lib/engine/grants.ts` | Modificar | Usar `resolveEntityQuery` no handler `choice`; buckets de `bonusType`; `itemCatalog` no `ResolveContext` |
| `src/lib/constants/items.ts` | Modificar | `ItemCategory += companion/mount/vehicle`; `EquipSlot += companion/mount/vehicle`; `tags?`, `cargoCapacity?`, `grants?` em `CreationItemDef`; merge de `COMPANIONS` em `CREATION_ITEMS` |
| `src/lib/constants/companions.ts` | **Criar** | `COMPANIONS: Record<string, CreationItemDef>` (dados T20) |
| `src/lib/constants/origins.ts` | Modificar | Soldado/Artesão/Amigo dos Animais/Fazendeiro → query |
| `src/lib/engine/inventory.ts` | Modificar | `splitGrantedItems(resolved)` → `{ pool, slots }` |
| `src/lib/engine/sources.ts` | Modificar | `creationItemGrants(def) → Grant[]` (`def.grants ?? []`) |
| `src/lib/engine/character.ts` | Modificar | Filtro de carga; `collectGrants` aceita `equippedCreationItems`; consumo de bônus typed em skill/defesa/movimento |
| `src/store/character-store.ts` | Modificar | `vehicleStorage`, roteamento grant→slot, ações de cargo |
| `src/components/inventory/CompanionSlots.tsx` | **Criar** | Seção "Aliados & Veículos" + cargo por instância |

---

## Fase 1 — `EntityQuery` para itens

### Tipo (`types/grants.ts`)
```ts
export type EntityQuery =
  | { entity: "power"; category?: string[] }
  | { entity: "item";  category?: string[]; weaponCategory?: "simples" | "marcial"; maxPrice?: number; tags?: string[] }
  | { entity: "spell"; circle?: number; school?: string[] };

export type ChoiceQuery = EntityQuery; // alias back-compat: campo `query?: ChoiceQuery` segue compilando
```

> **Nota de import circular:** `category` é `string[]` (não `ItemCategory[]`) de propósito — `types/grants.ts` não pode importar de `constants/items.ts` (que já importa `Grant` daqui). Segue o mesmo precedente da query de poder, que usa strings genéricas. A validação de categoria contra `ItemCategory` acontece no resolver (`queryResolver.ts`), que pode importar `items.ts` livremente.

### Resolver (`engine/queryResolver.ts`)
Função pura `resolveEntityQuery(query, catalogs): Grant[]`:
- `entity: "item"` → varre `CREATION_ITEMS`, aplica cada filtro **só se definido** (price parseado de `"70 TO"` → número), mapeia para `{ type: "item", itemId }`.
- `entity: "power"` → comportamento atual (poder → `{ type: "ability", abilityId }`).
- `entity: "spell"` → reservado; implementado quando houver consumidor.
- `catalogs` injeta `CREATION_ITEMS` e `powerCatalog` (sem import circular — strings genéricas).

### Wire-in (`grants.ts`)
- `ResolveContext` ganha `itemCatalog?`.
- O bloco inline de query em `choice` ([grants.ts:271]) passa a chamar `resolveEntityQuery`.

### Origens + UI
- Soldado: `query: { entity:"item", category:["weapon"], weaponCategory:"marcial" }`. Artesão: `{ entity:"item", category:["gear"], tags:["ferramenta"] }`. Os TODOs de "arma marcial qualquer" (Gladiador, Escravo, etc.) migram para query.
- `OriginSelection.tsx`: choice com `query` de item resolve opções via `resolveEntityQuery` para popular o picker; escolha salva em `resolvedChoices`.

### Aceite
Adicionar arma marcial nova em `CREATION_ITEMS` → aparece como opção do Soldado sem tocar em `origins.ts`.

---

## Fase 2 — Tipos especiais + tags

### Tipos (`items.ts`)
```ts
export type ItemCategory = "weapon"|"armor"|"shield"|"gear"|"companion"|"mount"|"vehicle";

export interface CreationItemDef {
  // ...existentes...
  tags?: string[];
  cargoCapacity?: number; // espaços que mount/vehicle carrega (Fase 3)
  grants?: Grant[];       // bônus portados (Fase 4)
}
```
Companion/mount/vehicle reusam `CreationItemDef` com `weight:0`, `price:"—"`, `equipSlot` nos novos slots. Campos não aplicáveis ausentes (como `gear` já faz).

### Catálogo
- `companions.ts` exporta `COMPANIONS`. Em `items.ts`: `CREATION_ITEMS = { ...baseItems, ...COMPANIONS }`. Todos os lookups atuais seguem válidos; `resolveEntityQuery` varre o catálogo unificado.
- Dados (nomes, tags, bônus, `cargoCapacity`): preenchidos do T20, revisados pelo usuário.

### Origens
- Amigo dos Animais → `query: { entity:"item", category:["companion","mount"], tags:["animal_basico"] }`.
- Fazendeiro → carroça `{ entity:"item", category:["vehicle"] }` + animal `{ entity:"item", category:["companion","mount"] }`.

### Aceite
Novo animal taggeado `animal_basico` em `companions.ts` → opção automática do Amigo dos Animais.

---

## Fase 3 — Slots, carga, cargo por instância, UI

### Slots (`items.ts`)
`EquipSlot += "companion" | "mount" | "vehicle"` (+ labels). Slots **tipados**: aceitam só item de `category` correspondente (análogo a anel↔ring). `equippedItems` já comporta sem mudar o tipo.

### Roteamento grant→slot (`inventory.ts` + store)
```ts
splitGrantedItems(resolved): { pool: CreationItem[]; slots: Partial<Record<EquipSlot, CreationItem>> }
```
Companion/mount/vehicle concedidos (inclusive escolha do Amigo dos Animais resolvida) → **slot**, nunca `creationInventory`. Demais → pool, como hoje. A derivação/`setOrigin` aplica os slotted em `equippedItems`.

### Carga (`character.ts`)
Guard defensivo por categoria (companion/mount/vehicle já não entram no pool, mas garantimos):
```ts
const CARRIED_OUTSIDE = new Set(["companion","mount","vehicle"]);
const spacesUsed = input.inventory
  .filter(it => !CARRIED_OUTSIDE.has(it.category))
  .reduce((s,it)=>s+itemSpaces(it),0);
```

### Cargo por instância (subsistema contido)
- Store: `vehicleStorage: Record<string /*instanceId*/, CreationItem[]>`.
- Capacidade de cada entrada = `cargoCapacity` do mount/vehicle daquele `instanceId`.
- Carga do `vehicleStorage[id]` checada contra a capacidade daquela instância; **não soma na carga pessoal**.
- Ações: mover item `creationInventory` ↔ `vehicleStorage[id]`.
- **Ao desequipar/remover** um mount/vehicle: seu cargo **volta pra `creationInventory`** (sem perda silenciosa), e a entrada é removida.

### UI (`components/inventory/CompanionSlots.tsx`)
Seção "Aliados & Veículos" (dark/zinc + serif): slots Companheiro/Montaria/Veículo com placeholders 🐾/🐴/🛞; um painel de cargo `X / cargoCapacity` **por instância** equipada de mount/vehicle, listando o conteúdo.

---

## Fase 4 — Bônus reativos + stacking por `bonusType`

### Grant (`types/grants.ts`)
```ts
| { type: "skillBonus"; skill: SkillKey; value: Scaled; bonusType?: string }  // NOVO
// + bonusType?: string opcional em: defense, movement, attribute
```

### Stacking (regra T20, centralizada)
Regra: **mesmo `bonusType` → vale o maior; sem tipo ou tipos distintos → somam.**

Design com não-regressão garantida:
- Grants **sem `bonusType`** seguem nos campos somados atuais (`defenseBonus`, `attributes[attr]`, `movement`) **exatamente como hoje** → zero mudança de comportamento.
- Grants **com `bonusType`** entram em buckets typed por alvo: `bucket[bonusType] = max(existente, value)`.
- Buckets fundem em `mergeResolved` por `max` (mesmo tipo entre fontes → maior).
- Valor final por alvo = `soma_untyped + Σ_por_bonusType( max do tipo )`. Helper único `collapseTyped(bucket) = Σ valores`.

Estrutura no `ResolvedGrants`:
```ts
typedBonuses: {
  skill:     Record<string, Record<string, number>>;        // skillName → bonusType → max
  defense:   Record<string, number>;                        // bonusType → max
  movement:  Partial<Record<MovementMode, Record<string, number>>>;
  attribute: Partial<Record<AttrKey, Record<string, number>>>;
}
```

### Wire dos slots de criação no pipeline
- `sources.ts`: `creationItemGrants(def: CreationItemDef): Grant[]` → `def.grants ?? []`.
- `collectGrants` ganha `equippedCreationItems?: CreationItemDef[]`; `useDerivedCharacter` passa os itens de `equippedItems` da store (armor, hands, **companion/mount/vehicle**).
- Reatividade do Zustand: desequipar remove o bônus na hora (sem reload).

### Consumo nos sítios de cálculo existentes
- `skillModifiers` ([character.ts:249]): `mod += untyped_skillbonus + collapseTyped(typedBonuses.skill[skill])`.
- `effectiveDefenseBonus` ([character.ts:228]): `+= collapseTyped(typedBonuses.defense)`.
- `resolved.movement`: funde máximos typed (já é max-based).

### Aceite
Equipar Cão de Caça → +2 Percepção e +2 Sobrevivência na hora; desequipar remove na hora; dois aliados de mesmo `bonusType` não somam (vale o maior).

---

## Fluxo de Dados (visão fim-a-fim)

```
Origem/Item declara Grant[]  ──►  collectGrants (race+class+origin+equippedCreation+devotion)
                                        │
                                        ▼
                              resolveGrants(ctx)  ──►  choice.query? → resolveEntityQuery(catalogs)
                                        │                    (item/power)
                                        ▼
                              ResolvedGrants (+ typedBonuses buckets, + resolved.items)
                                        │
              ┌─────────────────────────┼──────────────────────────┐
              ▼                         ▼                          ▼
     splitGrantedItems          deriveCharacter:            mergeResolved
     pool → creationInventory    carga (exclui especiais)    (typed por max)
     slots → equippedItems       skill/defesa/mov += typed
                                        │
                                        ▼
                              DerivedCharacter → UI (ficha + CompanionSlots reativos)
```

---

## Tratamento de Erros / Casos de Borda

- **Item id desconhecido em query result**: `resolveGrantItemDef` já retorna `null` (ignora) — moeda/itens não-físicos não viram item.
- **Slot tipado recebe categoria errada**: ação de equipar valida `category` vs slot; rejeita silenciosamente (como anel↔ring).
- **Cargo excede capacidade**: UI bloqueia/avisa; cálculo nunca dá negativo.
- **Vehicle removido com cargo**: spill pra `creationInventory` antes de limpar a entrada.
- **Grant sem `bonusType`**: caminho legado intacto (regressão = falha de teste).
- **`maxPrice` com preço não-numérico** (`"—"`): item sem preço numérico parseável é tratado como **preço 0** → sempre passa no filtro `maxPrice` (itens concedidos/especiais nunca são filtrados por preço).

---

## Estratégia de Testes

| Unidade | Testes |
|---|---|
| `queryResolver` | cada filtro de item (category, weaponCategory, maxPrice, tags) restringe; undefined não restringe; power/spell |
| `grants` (typed bonus) | mesmo `bonusType` → maior; tipos distintos → somam; untyped inalterado (regressão); merge por max entre fontes |
| `inventory` | `splitGrantedItems` roteia companion→slot, arma→pool |
| `character` (carga) | companion/mount/vehicle fora da carga; `vehicleStorage` por instância respeita capacidade e não afeta carga pessoal; spill no unequip |
| `sources` | `creationItemGrants` emite `def.grants` |
| Integração store | equipar→bônus presente; desequipar→ausente (reatividade) |

Build/typecheck: `npx tsc --noEmit` (baseline = 0 erros) + `npm run build`. Testes: `npx vitest run`.

---

## Ordem de Implementação

Fases são sequenciais e dependentes: **1 → 2 → 3 → 4**. Cada fase fecha com tsc limpo + testes verdes antes da próxima. Commits frequentes por tarefa.
