# Picker (drawer) + Redesign de Origem/Devoção — Design

**Data:** 2026-06-15
**Status:** Aprovado (brainstorm) — pronto para `writing-plans`

## Objetivo

Construir a camada de UI que faltava para o motor de Grants: um **picker genérico de
`pendingChoices`** (overlay drawer) e o **redesign das telas de Origem e Devoção**, reusando
um pequeno conjunto de peças comuns — sem quebrar o fluxo de criação existente.

## Escopo

**Dentro:**
- Picker de `pendingChoices` como **drawer lateral** (overlay novo no projeto).
- Redesign de `OriginSelection` e `DevotionSelection` (Approach A: master-detail melhorado).
- 4 peças reutilizáveis: `SelectionStepLayout`, `ChoiceList`, `OptionCard`, `SelectionDrawer`,
  mais o `PendingChoicesDrawer` que as costura.

**Fora (spec seguinte):**
- Equip drop-target no `CompanionSlots`.
- Controles de cargo (mover item para/da carga do veículo via UI).
- Wiring do `splitGrantedItems` (rota de companheiro/montaria/veículo concedido por grant
  para os slots dedicados).

## Contexto / estado atual

- O engine (`useDerivedCharacter()` em `src/lib/engine/character.ts`) já devolve
  `pendingChoices: PendingChoice[]`. Tipo em `src/types/grants.ts:121`.
- `PendingChoice` = `{ choiceId, pick, remaining, options: Grant[], query?, swappable?, collidingSkills? }`.
  - `query` presente ⇒ pool **dinâmica**: a UI resolve via `resolveEntityQuery` em
    `src/lib/engine/queryResolver.ts` (catálogo `CREATION_ITEMS`), em vez da lista estática `options`.
  - `collidingSkills` / `swappable` ⇒ perícias removidas por já estarem treinadas; a UI oferece
    substituição em vez de desperdiçar a escolha.
- A store **já expõe** as ações necessárias (`src/store/character-store.ts`):
  - `resolveChoice(choiceId, grants)` — grava `resolvedChoices[choiceId]`.
  - `clearResolvedChoice(choiceId)` — limpa.
  - `resolvedChoices: Record<string, Grant[]>`.
- `ClassAbilitiesManager.tsx` **já consome** `resolveChoice` (precedente de uso).
- `OriginSelection.tsx` resolve seus benefícios via `toggleOriginBenefit` →
  `resolvedChoices['${origin}:beneficios']`.
- **Não existe** padrão de modal/drawer de tela cheia no projeto. O único overlay é o
  `SpellDetailPopover.tsx` (popover ancorado): framer-motion, fecha em Esc / clique-fora,
  respeita `prefers-reduced-motion`, a11y com `aria-expanded`/`aria-controls`. O `SelectionDrawer`
  **introduz** o padrão de overlay, seguindo essa mesma convenção de comportamento.

Conclusão de arquitetura: o picker é **puramente UI nova** sobre contratos já existentes
(engine + store). Nenhuma mudança de tipos ou de store é necessária para o picker.

## Componentes

### `SelectionStepLayout` (novo, compartilhado)
Casca de passo de tela cheia. Responsabilidade única: moldura consistente **sem rolagem de página**.
- Props: `stageLabel?`, `title`, `characterSummary?`, `counter` (conteúdo do contador, vai na barra
  fixa de baixo), `list` (slot esquerdo), `detail` (slot direito),
  `confirm` (`{ label, disabled, onConfirm, helper? }`).
- Layout (viewport-bounded — resolve a dor "scrollar até o fim pra Confirmar"):
  - Altura travada ao viewport (`min-height: 100dvh`, coluna flex). A **página não cresce**.
  - Header compacto no topo.
  - Miolo `grid [lista │ detalhe]` com `flex: 1; min-height: 0`; **cada coluna rola internamente**
    (`overflow-y: auto`) — não a página.
  - **Barra de ação fixa no rodapé** (sempre visível, sem rolar): contador + botão Confirmar + helper.
    No mobile, vira `position: sticky` no fim do fluxo / `bottom` fixo dentro do container.
- Usado por: Origem, Devoção. Sem lógica de domínio.

### `ChoiceList` (novo, compartilhado)
Lista buscável de cards selecionáveis (o "master").
- Props: `items: ChoiceListItem[]`, `selectedId?`, `onSelect(id)`, `searchPlaceholder?`,
  `filters?` (chips opcionais), `emptyHint?`.
- `ChoiceListItem` = `{ id, title, subtitle?, badges?, disabled?, disabledReason?, accentClass? }`.
- Comportamento: input de busca filtra por título/subtítulo (case/acento-insensível);
  item selecionado destacado; `disabled` não dispara `onSelect`; rodapé "N resultados".
- Filtros (chips) são **opcionais** — só renderizam se `filters` for passado. Padrão: só busca por nome.
- Usado por: lista de origens, lista de deuses, pool do picker.

### `OptionCard` (novo, compartilhado)
Card de sub-escolha com estado + razão explícita. Resolve a dor "cards confusos".
- Props: `title`, `description?`, `typeTag?` (`{ label, tone }`), `state`, `reason?`, `onClick?`.
- `state ∈ { selected, available, lockedLimit, alreadyOwned }`.
- Render por estado:
  - `selected` → borda/texto `pmInk`, glifo ✓.
  - `available` → neutro, glifo ○, clicável.
  - `lockedLimit` → opaco + badge "limite N/N atingido", não clicável.
  - `alreadyOwned` → opaco + badge com **motivo** (ex.: "já treinada pela classe"), não clicável;
    quando há `swappable`, vira oferta de substituição em vez de bloqueio morto.
- `typeTag.tone ∈ { skill, power, item }` → `PERÍCIA·<ATR>` (roxo) / `PODER` (verde) / item (neutro).
- Usado por: benefícios da Origem, poderes concedidos da Devoção, itens do pool do picker.

### `SelectionDrawer` (novo)
Casca do overlay (apenas o picker usa).
- Props: `open`, `onClose`, `title`, `children`, `footer?`.
- Forma: painel desliza da direita; backdrop escurece (fundo continua visível).
- a11y/comportamento (espelha `SpellDetailPopover`): `role="dialog"` + `aria-modal="true"`,
  foco move para o painel ao abrir e volta ao gatilho ao fechar, **focus trap**, fecha em Esc e
  clique no backdrop, respeita `prefers-reduced-motion` (sem slide quando reduzido).
- framer-motion para entrada/saída.

### `PendingChoicesDrawer` (novo)
Costura tudo: consome o engine, resolve pools, grava na store.
- Lê `pendingChoices` de `useDerivedCharacter()`.
- Filtra para `unclaimedPendingChoices` (ver "Anti-double-render").
- Modos de abertura:
  - **Contextual** (preferido): recebe `focusChoiceId` — abre direto naquela escolha. Botões
    "Escolher…" em cards de habilidade de classe / origem disparam isso.
  - **Fila**: sem `focusChoiceId`, lista todas as pendências não reivindicadas numa sequência.
- Por escolha: `pool = choice.query ? resolveEntityQuery(choice.query, catalogs) : choice.options`.
  - `query` ⇒ mapeia entidades resolvidas para `ChoiceListItem`/`OptionCard`.
  - estático ⇒ mapeia `choice.options` (Grants) direto.
- Seleção respeita `choice.pick`; ao completar, **Confirmar** chama `resolveChoice(choiceId, grants)`.
- `collidingSkills`/`swappable` exibidos como `OptionCard` em estado `alreadyOwned` com substituição.

## Fluxo de dados (picker)

```
useDerivedCharacter() ─▶ pendingChoices[]
        │
        ▼  unclaimedPendingChoices = pendingChoices.filter(c => !isClaimedChoice(c.choiceId))
        ▼
   por choice:  pool = choice.query ? resolveEntityQuery(query, catalogs) : choice.options
        │
        ▼  usuário escolhe `pick` opções
        ▼
   store.resolveChoice(choiceId, grants[])   ──▶  resolvedChoices[choiceId] = grants
        │
        ▼  re-deriva (useMemo)  ──▶  remaining → 0  ──▶  choice sai de pendingChoices
```

## Anti-double-render (regra crítica)

O picker genérico **não** pode renderizar escolhas que já têm tela dedicada (ex.:
`'${origin}:beneficios'`, resolvido dentro de `OriginSelection`). Caso contrário, dupla UI.

- **Single source of truth:** um predicado `isClaimedChoice(choiceId: string): boolean` num módulo
  único (ex.: `src/lib/engine/claimedChoices.ts`), com a lista de prefixos/sufixos reivindicados
  por telas dedicadas (inicialmente: sufixo `:beneficios`).
- `unclaimedPendingChoices = pendingChoices.filter(c => !isClaimedChoice(c.choiceId))`.
- Ao adicionar uma nova tela dedicada no futuro, atualiza-se **só** esse módulo.
- Teste garante que `'${origin}:beneficios'` nunca aparece no picker.

## Origem e Devoção (Approach A)

Refatorados para consumir `SelectionStepLayout` + `ChoiceList` + `OptionCard`, mantendo a
lógica de domínio atual (contadores, travas anti-duplicação, gating). Ganhos visíveis:
1. **Busca** na lista (mata a rolagem em ~35 origens).
2. **Barra de ação fixa** no rodapé — Confirmar/contador sempre visíveis, **sem rolar a página**
   (a dor "scrollar até o fim pra seguir"). Colunas rolam internamente; a página não cresce.
3. `OptionCard` com estado + razão (mata o "por que está apagado?").

Cardinalidade (justifica lista buscável, não carrossel): **~35 origens** (carrossel regride
findability/a11y e o card-vitrine não acomoda a escolha dos 2 benefícios) e **2-4 deuses**
elegíveis após `selectableGods` (cabem todos de uma vez — carrossel não agrega). Ambas usam
`ChoiceList`; deuses simplesmente não transbordam.

- `OriginSelection`: lista de origens → `ChoiceList`; benefícios → `OptionCard`. A trava
  "já treinada" (via `useAllTrainedSkills`) mapeia para `state: alreadyOwned` + motivo.
  Continua gravando em `resolvedChoices['${origin}:beneficios']` via `toggleOriginBenefit`
  (sem mudança de contrato).
- `DevotionSelection`: lista de deuses → `ChoiceList`; poderes concedidos → `OptionCard`.
  Peças próprias preservadas intactas: escolha de canalização "selada", banner de Símbolo
  Sagrado, devoções amplas (Bem/Panteão), gating por `powerLimit`/`hasSymbol`.

## Busca / filtro

- Padrão em toda `ChoiceList`: busca por nome (case/acento-insensível).
- Chips de filtro só onde agregam: pool do picker pode filtrar pela categoria natural da
  `query` (ex.: tipo de arma). Origem/Devoção: só busca por nome (YAGNI).

## Acessibilidade e movimento

- Seguir a convenção do `SpellDetailPopover`: Esc fecha, clique-fora/backdrop fecha,
  `useReducedMotion` desliga transições de slide, foco gerenciado.
- `SelectionDrawer`: `role="dialog"`, `aria-modal`, focus trap, retorno de foco ao gatilho.
- Cards selecionáveis são `<button>` com `aria-pressed`; desabilitados expõem o motivo
  (`aria-disabled` + texto visível, não só opacidade).

## Testes

**Unit (jsdom/RTL):**
- `ChoiceList`: busca filtra itens; item `disabled` não chama `onSelect`; rodapé conta resultados.
- `OptionCard`: cada `state` renderiza o glifo/badge/motivo corretos; `lockedLimit`/`alreadyOwned`
  não disparam `onClick`.
- `isClaimedChoice`: `:beneficios` é reivindicado; choiceId de pool dinâmica não é.
- `SelectionDrawer`: Esc e clique no backdrop chamam `onClose`; foco entra no painel ao abrir.

**Integração (leve):**
- Abrir `PendingChoicesDrawer` com um `pendingChoice` de `query` (ex.: arma marcial) →
  selecionar `pick` opções → Confirmar → `resolveChoice` chamado com os grants certos →
  a pendência some na re-derivação.
- Garantir que uma pendência `:beneficios` **não** aparece no picker (anti-double-render).

## Detalhes a fixar no plano (writing-plans)

- Ponto(s) de montagem do `PendingChoicesDrawer` e onde ficam os botões contextuais
  "Escolher…" (provável: cards do `ClassAbilitiesManager` que hoje já chamam `resolveChoice`,
  + um indicador global de "N escolhas pendentes" na ficha). Confirmar lendo
  `ClassAbilitiesManager.tsx` e o container da ficha durante o planejamento.
- Assinatura exata de `resolveEntityQuery` e do objeto `catalogs` a passar (já existe em
  `queryResolver.ts`; confirmar no plano).

## Princípios

DRY (uma peça por responsabilidade, três consumidores), YAGNI (sem filtros/2-fases que ninguém
pediu), TDD, commits frequentes. Reaproveita engine + store existentes — zero mudança de contrato
de dados.
