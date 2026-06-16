# Criação: Shell com Trilho + Master-Detail (estilo BG3) — Design

**Data:** 2026-06-16
**Branch:** `refactor/character-sheet-split`
**Status:** aprovado (design), pendente revisão do spec

## Objetivo

Transformar a criação de personagem num **shell unificado** estilo Baldur's Gate 3: um
**trilho de etapas** sempre visível à esquerda + **master-detail** à direita (lista/grid
de opções + painel de detalhe), com a Raça (e Classe) mostrando descrição/traços **antes**
de escolher — substituindo os dropdowns atuais.

## Arquitetura

O `CharacterWizard` vira o **shell**: `CreationRail` fixo à esquerda + etapa ativa à direita.
Nome/Raça/Classe deixam de ser um formulário pré-wizard e viram **etapas do trilho**. O
personagem passa a ser **materializado em rascunho → objeto** ao confirmar a Classe. Tudo
reusa o `SelectionStepLayout` (master-detail) que já existe.

**Tech stack:** Next.js 14, TypeScript, Zustand, framer-motion, Tailwind, Vitest (node).

**Baseline:** `tsc --noEmit` verde; qualquer erro novo é regressão.

---

## Estado atual (aterrissado no código)

- **`CharacterSheet.tsx`** orquestra: mostra `CharacterCreationForm` (nome + raça + classe
  via `<select>`), depois `CharacterWizard`, depois a ficha.
- **`CharacterCreationForm.tsx`** junta nome+raça+classe e só então chama `setCharacter`
  (`buildCharacter` local, linha 66). Raça/Classe = `<select>`; descrição só aparece
  **depois** de escolher (linhas 192-199).
- **`CharacterWizard.tsx`** = etapas tela-cheia sequenciais (`stepIds`: class-abilities,
  devotion, attributes, skills, origin, inventory, spellbook), botão "Voltar" no canto,
  `requestBack`/`revertStep`/`ConfirmDialog` (desfaz escolhas da etapa de destino).
  **Sem trilho lateral.**
- **`SelectionStepLayout.tsx`** = master-detail pronto: header **centralizado** (linhas
  23-30), coluna lista (`min-h-0 overflow-hidden`) + coluna detalhe (`overflow-y-auto`),
  barra de ação fixa no rodapé.
- **`ChoiceList.tsx`** = lista buscável; cada item tem **borda sempre** (linhas 48-52),
  nome em **`font-serif`** (linha 55) e **`subtitle`** com flavor `line-clamp-2` (60-64).
- **`OptionCard.tsx`** = card com **borda sempre** (15-19), nome em **`font-serif`** (34).

## Decisões aprovadas (brainstorming)

1. **Fluxo unificado:** Nome/Raça/Classe entram no trilho (um shell do começo ao fim).
2. **Trilho clicável pra trás:** etapas concluídas são clicáveis pra revisitar (reusa o
   "Voltar desfaz"); futuras travadas até chegar.
3. **Polish dos primitivos (feedback do tester) entra por ÚLTIMO** na implementação.

---

## §1 — Shell + trilho

- **`CreationRail.tsx`** (novo): coluna fixa à esquerda (~210px). Renderiza a lista de
  etapas com status `done` (check) / `current` (destaque) / `locked` (faint). Clique numa
  etapa concluída → handler de "pular pra etapa N". Etapas travadas não clicam.
- **`CharacterWizard.tsx`** absorve o papel de shell: rail como `<aside>` fixo + conteúdo
  com `pl-[210px]`. Generaliza `requestBack` → `jumpToStep(n)`: se alguma etapa em
  `[n, atual)` tem commitment, abre o `ConfirmDialog`; ao confirmar, **reverte cada etapa
  de `atual-1` até `n`** (loop sobre `revertStep`) e faz `setStepIndex(n)`.
- `stepHasCommitment`/`revertStep` ganham os casos novos (`identity`/`race`/`class`).
- Gating: etapa é `locked` quando seu índice > `maxReached` (maior índice já alcançado);
  `maxReached` avança a cada confirmação. Navegação à frente continua só via "Confirmar".

## §2 — Nome/Raça/Classe como etapas master-detail

- **`IdentityStep.tsx`** (novo): só o nome (input grande), barra "Continuar".
- **`RaceSelection.tsx`** (novo): `SelectionStepLayout` com `ChoiceList` (lista de raças) +
  painel de detalhe (descrição + `BonusBadges` + traços raciais). Substitui o `<select>`.
- **`ClassSelection.tsx`** (novo): idem para classes (descrição + PV/PM/atributo).
- `BonusBadges` e os tipos `RaceOption`/`ClassOption` migram de `CharacterCreationForm`
  para um módulo compartilhado (ex.: `creationOptions.ts`) ou para os próprios steps.
- **`CharacterCreationForm.tsx` é aposentada**; `CharacterSheet.tsx` passa a montar o shell
  direto (que cobre identity→grimório).

## §3 — Fluxo de dados: rascunho → materializar (a parte substantiva)

- Store ganha **rascunho**: `draftName`, `draftRaceId`, `draftClassId` + ações
  `setDraftName`/`setDraftRace`/`setDraftClass`.
- `buildCharacter` **migra de `CharacterCreationForm` para uma ação da store**
  (`materializeCharacter(race: RaceOption, cls: ClassOption)`), chamada ao **confirmar a
  Classe** → cria o `Character` e faz `setCharacter`. As etapas seguintes (Devoção,
  Atributos…) seguem como hoje, pois `character` já existe a partir daí.
- **Revisitar Raça/Classe** pelo trilho: como tudo depende delas, `revertStep('race'|'class')`
  faz `resetToDraft` (limpa `character` + todas as escolhas downstream). O usuário re-escolhe
  e a Classe re-materializa. O aviso "desfaz" cobre isso (mudar a raça resetar o resto é o
  comportamento correto).
- `IdentityStep` confirma com `draftName` não-vazio; `RaceSelection` com `draftRaceId`;
  `ClassSelection` materializa.

## §4 — Disciplina anti-colisão (com o plano do catálogo na worktree)

- **Não tocar nas tripas da `OriginSelection`** (o plano a reescreve). Ela só herda o shell.
- **Manter a API do `SelectionStepLayout` estável** (mesmas props) — o rail vem por fora
  (sidebar fixa + `pl`), não por dentro do layout. Assim a `OriginSelection` do plano não
  quebra no merge.
- Arquivos tocados (`CreationRail`, `IdentityStep`, `RaceSelection`, `ClassSelection`,
  `CharacterWizard`, `CharacterSheet`, store, e em §6 os primitivos/globals) **não são
  arquivos do plano** → zero conflito.

## §5 — Não-objetivos e testes

**Não faz:** preview 3D/retrato (o lado direito é o painel de detalhe); arte de raça
(ícone/texto por ora); subraça/subclasse; nada das tripas de Origem/Devoção.

**Testes:**
- Lógica do trilho em vitest (node): status `done/current/locked` por etapa; `jumpToStep(n)`
  reverte o intervalo correto; gating por `maxReached`.
- `materializeCharacter` / `resetToDraft` na store (node): confirmar Classe cria o
  personagem; revisitar Raça limpa downstream.
- Componentes TSX (`CreationRail`, steps) verificados por `tsc --noEmit`.

---

## §6 — Polish dos primitivos (feedback do tester) — ÚLTIMA fatia

Tudo em primitivos compartilhados + CSS global; **conserta Origem, Devoção E as telas novas
de uma vez**. Collision-free, exceto o item marcado.

1. **Scrollbar** (#1): CSS global em `src/app/globals.css` — `::-webkit-scrollbar` fino
   (~8px), trilho transparente, thumb escuro arredondado (token do tema, ex.: `surface2`),
   + `scrollbar-width: thin; scrollbar-color:` pro Firefox.
2. **Dieta de bordas** (#2):
   - `ChoiceList` item (linhas 48-52): não-selecionado → **sem borda**, fundo transparente,
     `hover:bg-surface`; selecionado → **acento lateral** `border-l-2 border-brand` + fundo
     sutil (`bg-surface`). (Acento no `brand`, não vermelho cru.)
   - `OptionCard` (15-19): mesma lógica.
   - Painel de detalhe do `SelectionStepLayout` → fundo sólido sutil (`bg-surface/40`)
     arredondado, em vez de contornos.
   - *Exceção (arquivo do plano):* a **caixa pontilhada do estado-vazio** está na
     `OriginSelection` (`border-dashed`) — **coordenar/deixar pro merge**, não tocar aqui.
3. **Dieta de texto** (#3): `ChoiceList` deixa de renderizar `subtitle` multilinha (remover
   linhas 60-64); mostra **nome + `badge` curto opcional** (campo já existe no
   `ChoiceListItem`). Flavor longo fica só no painel direito.
4. **Alinhamento do título** (#4): header do `SelectionStepLayout` (23-30) de `text-center`
   → **alinhado à esquerda**, na largura do conteúdo (linha da busca).
5. **Tipografia** (#5): nome dos itens `font-serif` → **`font-sans`** em `ChoiceList`
   (linha 55) e `OptionCard` (linha 34). A fonte estilizada (`font-serif`) fica só nos
   títulos H1/H2 (o `<h2>` do `SelectionStepLayout`).

## Raio de impacto (arquivos)

| Arquivo | Mudança |
|---|---|
| `src/components/character-sheet/CreationRail.tsx` | **novo** — trilho |
| `src/components/character-sheet/IdentityStep.tsx` | **novo** — etapa Nome |
| `src/components/character-sheet/RaceSelection.tsx` | **novo** — Raça master-detail |
| `src/components/character-sheet/ClassSelection.tsx` | **novo** — Classe master-detail |
| `src/components/character-sheet/CharacterWizard.tsx` | vira shell (rail + `pl`, `jumpToStep`) |
| `src/components/character-sheet/CharacterSheet.tsx` | monta o shell direto; remove o gate do form |
| `src/components/character-sheet/CharacterCreationForm.tsx` | **aposentada** (conteúdo migra) |
| `src/store/character-store.ts` | draft + `materializeCharacter` + `resetToDraft` |
| `src/components/ui/ChoiceList.tsx` | §6: borda, subtitle, fonte |
| `src/components/ui/OptionCard.tsx` | §6: borda, fonte |
| `src/components/character-sheet/SelectionStepLayout.tsx` | §6: header à esquerda, painel sólido |
| `src/app/globals.css` | §6: scrollbar |
| `src/components/character-sheet/creationOptions.ts` (co-locado) | tipos `RaceOption`/`ClassOption` + `BonusBadges` |

## Sequência de implementação

1. Shell + trilho (`CreationRail`, `CharacterWizard` como shell, `jumpToStep`).
2. Steps Nome/Raça/Classe (master-detail) + store draft/materialize + aposentar o form.
3. **Polish dos primitivos (§6) por último** — limpa Origem/Devoção atuais e as telas novas.
