# Ponytail Audit — repo-wide

Escopo: complexidade e peso morto (deps, arquivos, scripts). Não cobre bugs,
segurança nem performance — isso é revisão normal. Nada foi aplicado; é lista.

## Alta prioridade (zero risco, corta peso já)

- `delete:` `tormenta20-codebase.tar.gz` (19KB) — **está commitado no git**, um
  tarball do próprio repositório dentro do repositório. Cada clone baixa uma
  cópia estática e desatualizada de si mesmo. Substituto: nada.
  [tormenta20-codebase.tar.gz]
- `delete:` `CODE-REVIEW-uncommitted.md` (353 linhas) — arquivo de scratch na
  raiz, o próprio nome diz que não devia estar aqui, não está no `.gitignore`.
  Substituto: nada (ou mover pra fora do repo se ainda precisa dele).
  [CODE-REVIEW-uncommitted.md]
- `delete:` `tsc_output.txt` (0 bytes) — log de build esquecido na raiz, não
  gitignorado. Substituto: nada. [tsc_output.txt]
- `delete:` dependência `headroom-ai` — zero imports em todo o repo.
  Substituto: nada. [package.json]
- `delete:` dependência `tailwind-merge` — zero imports em todo o repo.
  Substituto: nada. [package.json]
- `delete:` dependência `clsx` — zero imports em todo o repo. Substituto:
  nada (o projeto já usa template strings puras pra className condicional).
  [package.json]
- `delete:` dependência `@dnd-kit/sortable` — zero imports; `@dnd-kit/core` e
  `@dnd-kit/utilities` são usados de verdade (equipamento, 3 arquivos), só o
  submódulo `sortable` está solto. Substituto: nada. [package.json]

## Média prioridade (precisa de uma decisão de 1 linha antes de cortar)

- `delete:` script `"lint": "next lint"` — **já está quebrado**: rodei
  `npx next lint` e ele nem reconhece o subcomando (`Invalid project
  directory provided, no such directory: .../lint`) porque o Next 16 removeu
  `next lint`. Não existe `eslint.config.*` nem `.eslintrc*` no repo — as
  duas devs `eslint`/`eslint-config-next` estão instaladas sem nenhuma config
  rodando. Escolha uma: migra pro `eslint` flat-config direto (`npx
  @next/codemod next-lint-to-eslint-cli`) ou remove script + as 2 deps.
  [package.json]
- `delete:` 3 páginas órfãs em `src/app/dev/` (`char-sheet-new`,
  `new-home`, `ui` — 657 linhas somadas) — nenhum link de nav ou rota aponta
  pra elas, e como estão fora de qualquer gate elas vão pro bundle de
  produção mesmo assim. Se ainda servem de vitrine de componentes, seguem
  sendo candidatas a sair do `src/app` e virar Storybook/rota isolada; se não
  servem mais, deletar. [src/app/dev/char-sheet-new, src/app/dev/new-home,
  src/app/dev/ui]

## Baixa prioridade (nota, não é corte de código)

- `docs/superpowers/` tem 23 arquivos de plans/specs históricos e `docs/`
  mais 8 docs de "gaps" — não é complexidade de código, mas se ninguém mais
  consulta os mais antigos vale um `docs/archive/`. Fora do escopo desta
  varredura (não é dep nem código morto), só registrando.

## O que já está limpo (não é finding, é confirmação)

- Nenhuma classe OOP solta, nenhuma interface `I*` de implementação única,
  nenhum `debounce`/`throttle`/`clamp` reinventado — o motor de grants é
  funcional puro do jeito que devia ser.
- `items.ts` (182 entradas) e `spells.ts` (115 entradas) sem nomes duplicados
  — a limpeza de dados feita nesta sessão pegou.
- Nenhum `console.log` esquecido em `src/`.
- `index.ts` barrel files (`classes`, `powers`, `divindades`, `types`) todos
  carregam lógica real, nenhum é passthrough vazio.

net: -1030 lines, -4 deps possible (mais 2 deps opcionais se decidir matar o
lint em vez de consertar).
