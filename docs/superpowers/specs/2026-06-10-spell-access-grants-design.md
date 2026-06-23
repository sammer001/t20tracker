# Fatia 1.5 — Grants de Acesso a Magias (Bardo, Druida, tradições)

**Data:** 2026-06-10
**Status:** Aprovado (design) — pronto para virar plano de implementação
**Autor:** Brainstorming colaborativo (usuário + Claude)
**Posição no roadmap:** mini-fatia ANTES da Fatia 2 (combate multiplayer)

---

## Contexto e motivação

O Grant engine (contrato universal em `src/types/grants.ts`, resolvedor em
`src/lib/engine/grants.ts`) modela tudo que uma fonte (raça, classe, origem,
poder, item) concede ao personagem. Hoje o acesso a magias é **binário**:
`isCaster` (orçamento > 0) → o jogador vê o **catálogo inteiro** no grimório.

Isso está errado para as regras do Livro Básico citadas pelo usuário:

- **Clérigo** — *"você pode lançar magias divinas de primeiro círculo. A cada
  quatro níveis pode lançar magias do círculo maior (2º círculo no nível 5,
  por exemplo)."*
- **Bardo** — *"escolha três escolas de magia. Uma vez feita, essa escolha não
  pode ser mudada. Você pode lançar magias arcanas de 1º círculo que pertençam
  a essas escolas. À medida que sobe de nível pode lançar magias de níveis
  maiores."*
- **Druida** — *"escolha três escolas de magia. Uma vez feita, essa escolha não
  pode ser mudada. Você pode lançar magias **arcanas e divinas** de 1º círculo
  que pertençam a essas escolas."* (tradição dupla confirmada pelo usuário)

Hoje: Bardo e Druida já têm orçamento (`CLASS_SPELL_BUDGET`: 2 cada) e entram
no passo de grimório **vendo a lista inteira sem restrição** — o bug que esta
fatia corrige. Clérigo e Arcanista idem (Clérigo pode aprender magia arcana
indevidamente).

### Estado atual relevante (verificado no código)

- `Grant` já possui: `{ type: "choice", choiceId, pick, options }` recursivo
  com trava (`isFinalized` via `resolvedChoices`) — precedente: Caminho do
  Arcanista (`arcanista-caminho`, pick 1 de 3) em `src/lib/data/classes/arcanista.ts`.
- `{ type: "spell", divine?: boolean }` concede magias divinas **avulsas**
  (Devoção, SAB como atributo) — conceito diferente de acesso a lista.
- Magias (`src/lib/constants/spells.ts`) têm `school: SpellSchool` e
  `circle: Circulo`, mas **não têm tradição** (arcana/divina).
- Catálogo novo de classes (`src/lib/data/classes/`) tem só clérigo, arcanista,
  guerreiro — **Bardo e Druida não existem** ali (só no seed do banco).
- `AbilityChoiceData` já aceita `string[]` — o tipo de dado da escolha de
  escolas já é suportado pela UI de escolhas.
- `SCHOOL_COLORS` (paleta por escola) e filtro por escola/círculo já existem em
  `SpellbookSelection.tsx` — hoje como conveniência visual, não como regra.
- `CLASS_SPELL_BUDGET` já tem os 4 conjuradores (Arcanista 3, Bardo 2,
  Clérigo 3, Druida 2) — **sem mudança nesta fatia**.
- Seed tem os números de Bardo (PV 12+3/nv, PM 3+3/nv, CAR, perícias,
  proficiências) e Druida (PV 12+3/nv, PM 3+3/nv, SAB, ...) — fonte para os
  ClassDefs novos.

---

## Decisões travadas

| # | Decisão | Escolha |
|---|---------|---------|
| 1 | Recorte | **Mini-fatia 1.5 antes do combate** (grants de magia e combate são subsistemas independentes) |
| 2 | Casos cobertos | **Bardo** (arcana, 3 escolas travadas) + **Druida** (arcana E divina, 3 escolas travadas) + **correção de Clérigo/Arcanista** |
| 3 | Modelagem | **Abordagem A**: novo primitivo `spellAccess`; escolha de escolas via nó `choice` existente (trava grátis via `isFinalized`) |
| 4 | Etiquetagem de tradição | **Claude drafta o catálogo inteiro, usuário revisa contra o livro** (incertas marcadas com `// REVISAR(livro):` + tabela de revisão) |
| 5 | Progressão de círculo | `maxCircleForLevel(nível) = ⌊(nível−1)/4⌋+1` (1º@1, 2º@5, 3º@9, 4º@13, 5º@17) — função compartilhada, fonte única |

### Contrato por classe

| Classe | Tradições | Escolas | Círculo máx |
|---|---|---|---|
| Clérigo | divina | todas | progressão padrão |
| Bardo | arcana | 3, escolha travada | progressão padrão |
| Druida | arcana + divina | 3, escolha travada | progressão padrão |
| Arcanista | arcana | todas | progressão padrão |

---

## Escopo

### ✅ Dentro
- Novo membro da união `Grant`: `spellAccess`.
- Novo módulo de derivação `src/lib/engine/spellAccess.ts` (+ testes).
- Campo `tradition` obrigatório em `SpellDef` + etiquetagem do catálogo
  inteiro (draft + revisão humana).
- `bardo.ts` e `druida.ts` no catálogo de classes (escopo: **só o subsistema
  de conjuração** — PV/PM/perícias/proficiências espelhados do seed + o nó de
  escolha de escolas).
- Correção: `spellAccess` no nível 1 de `clerigo.ts` e `arcanista.ts`.
- UI: card de escolha de escolas no passo Habilidades de Classe; grimório
  filtrando por regras derivadas; badge de tradição; guarda de escolha não
  selada; fallback de compatibilidade.
- Testes de engine, dados e store.

### ❌ Fora (explícito)
- **Demais habilidades de nível 1** de Bardo/Druida (Inspiração de Bardo,
  Forma Selvagem etc.) — trabalho de conteúdo das 9 classes restantes, outra
  fatia.
- **Level up** — a progressão de círculo fica pronta no engine, mas só ganha
  consumidor quando level up existir (já adiado em decisão anterior).
- **Combate multiplayer (Fatia 2)** — próximo brainstorm, após esta fatia.
- Meio-conjuradores (progressão de círculo diferente) — parametrizar
  `maxCircleForLevel` quando o caso aparecer (YAGNI).
- Mudança no orçamento de magias (`CLASS_SPELL_BUDGET`) — já correto.

---

## Seção A — Contrato e derivação

### Novo membro da união `Grant` (`src/types/grants.ts`)

```ts
// Acesso a uma LISTA de magias (≠ 'spell', que concede magia específica/slots).
// schools ausente = todas as escolas. Vários spellAccess se SOMAM (união).
| { type: "spellAccess"; traditions: ("arcana" | "divina")[]; schools?: SpellSchool[] }
```

### Derivação (`src/lib/engine/spellAccess.ts`, novo)

Segue o padrão dos módulos irmãos (`grants.ts`, `conditions.ts`):

- O resolvedor coleta todos os `spellAccess` do personagem (diretos em
  `grantsByLevel` + resultantes de `choice` resolvidas) numa lista de
  **regras** `SpellAccessRule[]`.
- `canLearnSpell(spell, rules, level): boolean` — verdadeiro se **alguma**
  regra casa:
  - `spell.tradition` ∈ `rule.traditions`, com `"ambas"` casando com
    qualquer tradição; **e**
  - `rule.schools` ausente **ou** `spell.school` ∈ `rule.schools`; **e**
  - `spell.circle ≤ maxCircleForLevel(level)`.
- `maxCircleForLevel(nível) = Math.floor((nível − 1) / 4) + 1` — exportada;
  vira a fonte única da progressão de círculos.
- A saída derivada do personagem expõe `spellAccess: SpellAccessRule[]` (e o
  círculo máximo), consumida pela UI do grimório.

### Escolha de escolas = nó `choice` comum

```ts
// bardo.ts — grantsByLevel[1]
{
  type: "choice",
  choiceId: "bardo-escolas",
  pick: 3,
  // ALL_SCHOOLS é a constante existente em lib/constants/spells.ts (8 escolas T20)
  options: ALL_SCHOOLS.map((e) => ({
    type: "spellAccess", traditions: ["arcana"], schools: [e],
  })),
}
// druida.ts — idêntico com traditions: ["arcana", "divina"] e choiceId "druida-escolas"
```

A trava *"uma vez feita, essa escolha não pode ser mudada"* é o `isFinalized`
existente — mesmo fluxo do Caminho do Arcanista, zero mecanismo novo de lock.

### Degradação graciosa (regressão zero)

Classe com `isCaster` mas **nenhuma** regra `spellAccess` (classe ainda não
migrada para o catálogo) → comportamento atual (lista inteira) + `console.warn`.
A fatia não quebra nenhuma classe existente fora das 4 cobertas.

---

## Seção B — Dados: etiquetagem de tradição

- `SpellDef` ganha campo **obrigatório**:
  `tradition: "arcana" | "divina" | "ambas"`.
- Claude drafta a tradição de cada magia do catálogo; incertas recebem
  `// REVISAR(livro):` no código.
- Entregável de revisão: **tabela** (magia → tradição → confiança) para o
  usuário bater com o Livro Básico antes do commit final da fatia.
- Teste de sanidade: toda magia tem `tradition` válida (magia nova sem
  etiqueta quebra o teste, não a UI).

---

## Seção C — Catálogo: Bardo e Druida + correções

- **`src/lib/data/classes/bardo.ts`** e **`druida.ts`** (padrão `arcanista.ts`):
  - Números espelhados do seed: Bardo PV 12 + 3/nv, PM 3 + 3/nv, atributo CAR,
    perícias/proficiências do seed; Druida PV 12 + 3/nv, PM 3 + 3/nv, SAB, idem.
  - `grantsByLevel[1]` = o nó `choice` de escolas (acima). Nada além do
    subsistema de conjuração.
  - `isCaster: true`; Druida `isDivineCaster: true` (informativo).
- **`clerigo.ts`**: adicionar `{ type: "spellAccess", traditions: ["divina"] }`
  ao nível 1.
- **`arcanista.ts`**: adicionar `{ type: "spellAccess", traditions: ["arcana"] }`
  ao nível 1.
- **`index.ts`**: registrar BARDO e DRUIDA.
- `CLASS_SPELL_BUDGET`: sem mudança.

---

## Seção D — UI

1. **Escolha das escolas** (wizard, passo Habilidades de Classe — mesmo lugar
   e mecânica do Caminho do Arcanista):
   - Card "Magias" com um chip por escola de `ALL_SCHOOLS` usando
     `SCHOOL_COLORS`; selecionar exatamente 3 habilita **Confirmar** → sela
     com resumo (`FinalizedSummary`).
   - Dado da escolha: `string[]` (já suportado por `AbilityChoiceData`).
   - Reverter = navegação de passo (comportamento padrão das escolhas).

2. **Grimório (`SpellbookSelection`)** — filtra pelas regras derivadas:
   - Lista exibe só o aprendível: tradição ∩ escola ∩ círculo ≤
     `maxCircleForLevel`.
   - Chips de escola renderizam **apenas escolas permitidas** (Bardo → 3;
     Clérigo → 8).
   - Card de magia ganha **badge de tradição** (arcana/divina) — relevante
     para o Druida, que vê as duas.
   - **Guarda defensiva**: escolha de escolas não selada → aviso "finalize a
     escolha de escolas" em vez de lista vazia muda (estado teoricamente
     impossível pela ordem do wizard).
   - **Fallback**: conjurador sem regras → lista inteira + `console.warn`.

3. Ficha final: resumo selado das escolas escolhidas (padrão existente);
   aba de magias sem mudança.

---

## Seção E — Testes (Vitest colocado, descrições em PT, factories)

- **`src/lib/engine/spellAccess.test.ts`**:
  - Fronteiras da progressão: nv 1,4 → 1º; 5,8 → 2º; 9 → 3º; 13 → 4º;
    17,20 → 5º.
  - Matriz `canLearnSpell`: tradição (arcana/divina/ambas) × escolas
    (subconjunto/ausente) × círculo (dentro/fora).
  - **União** de regras múltiplas (ex.: regras do Druida + acesso extra de
    outra fonte).
  - Fallback sem-regras (compat).
- **Sanidade de dados**: toda magia do catálogo tem `tradition` válida.
- **Store**: selar `bardo-escolas` com 3 escolas trava (`isFinalized`);
  re-selar é idempotente (espelha os testes do Arcanista).
- Suíte completa atual (109+ testes) permanece verde.

---

## Critérios de aceite

- [ ] **Bardo** no builder: escolhe exatamente 3 escolas → escolha sela e não
  pode ser alterada (sem reverter o passo) → grimório mostra **só magias
  arcanas das 3 escolas, 1º círculo**, orçamento 2.
- [ ] **Druida**: idem com magias **arcanas e divinas** das 3 escolas,
  orçamento 2.
- [ ] **Clérigo**: grimório mostra só **divinas** (todas as escolas).
- [ ] **Arcanista**: grimório mostra só **arcanas** (todas as escolas).
- [ ] Badge de tradição visível nos cards do grimório.
- [ ] Toda magia do catálogo etiquetada; tabela de revisão entregue e
  aprovada pelo usuário.
- [ ] `maxCircleForLevel` correto nas fronteiras (teste).
- [ ] Fallback: conjurador sem regras → lista inteira + warn (teste).
- [ ] Suíte completa verde; tsc permanece em 0 erros.

---

## Sequência (contexto)

```
Fatia 1   ✅ auth + mesa + presença (em produção)
Fatia 1.5 ← ESTE SPEC (grants de acesso a magias)
Fatia 2   combate multiplayer (próximo brainstorm)
Fatia 3   espólio em tempo real (objetivo original)
```
