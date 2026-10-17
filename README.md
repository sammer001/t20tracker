# Tormenta20 App

Aplicação web para criar, jogar e mestrar fichas de **Tormenta20**: criação guiada de personagem, ficha viva com rolagem, e mesas multijogador com iniciativa, loja, espólios e presença em tempo real.

**Stack:** Next.js 16 (App Router) · React 18 · TypeScript · Zustand + Immer · Prisma · Supabase (Postgres, Auth, Realtime) · Tailwind · Vitest

---

## Como o sistema é organizado

O centro do projeto é um **motor de derivação** (`src/lib/engine/`): uma função pura que recebe o estado da ficha e devolve todos os números derivados — atributos finais, PV, PM, Defesa, perícias, deslocamento, CDs. Nada na UI calcula regra de jogo por conta própria.

Tudo que um personagem "ganha" — de raça, classe, origem, devoção, poder ou item — é expresso como um **Grant**, um dado uniforme que o motor resolve. Adicionar conteúdo novo é escrever grants no catálogo, não código no motor.

```
src/
├── app/                        # Rotas (App Router)
│   ├── herois/                 #   lista · /criar (assistente) · /[id] (ficha) — /personagens redireciona pra cá
│   ├── mesas/                  #   lista · sala · iniciativa · loja · loot · notas · forja da campanha · configurações
│   ├── regras/                 #   consulta pública de raças e classes
│   ├── forja/                  #   homebrew: /criar (editor) · /minha · /[id]/editar — vitrine pública ainda em breve
│   ├── login/ · conta/ · auth/
│   ├── dev/                    #   playgrounds de UI (ver "Rotas de desenvolvimento")
│   └── api/
│       ├── characters/         #   GET lista · POST cria
│       ├── characters/[id]/    #   GET lê (dono; prévia da Forja) · PATCH atualiza · DELETE remove
│       └── mesas/[id]/iniciativa/  # POST rolagem de iniciativa
│
├── lib/
│   ├── engine/                 # MOTOR: pipeline puro de derivação
│   │   ├── character.ts        #   deriveCharacter() — o pipeline em 5 fases
│   │   ├── grants.ts           #   resolvedor recursivo de Grant[]
│   │   ├── handlers/           #   um handler por variante de Grant (registry tipado)
│   │   ├── modifiers.ts        #   stacking tipado, valores adiados, breakdown
│   │   ├── conditions.ts       #   bônus condicionais e situacionais
│   │   └── …                   #   devoção, cura, morte, movimento, armas
│   │
│   ├── data/ · constants/      # CATÁLOGO em código
│   │                           #   magias, poderes, habilidades de classe, origens,
│   │                           #   itens, panteão, perícias, proficiências
│   ├── character/              # Adaptadores: banco ↔ store ↔ motor
│   ├── api/                    # rotaAutenticada(): auth + JSON + Zod + try/catch das rotas
│   ├── mesa/                   # Camada de dados do multijogador (Supabase RPC + tabelas)
│   ├── forja/                  # Homebrew: formato e leitura (schemas), editor (efeitos, rascunho, prévia), dados
│   ├── supabase/               # Clients (browser · server · middleware)
│   ├── ui/ · utils/            # view-models e helpers puros de tela
│   ├── log.ts                  # registrarFalha(): o catch que degrada também registra
│   └── dice.ts                 # Rolagem de dados
│
├── store/                      # Estado da ficha viva (Zustand + Immer)
│   ├── character-store.ts      #   composição + núcleo (personagem e ciclo de vida) + seletores
│   └── slices/                 #   rascunho · vitais · perícias · magias · devoção · inventário · origem · escolhas · tibares
├── components/                 # character-sheet/ · mesa/ · forja/ · inventory/ · site/ · ui/
├── hooks/                      # useDerivedCharacter · useMesaAoVivo · useMesaPresence
└── types/                      # Grant, Power, Devotion, tipos de domínio (folha: não importa de lib/)
```

### Onde o conteúdo mora

O modelo de dados é dividido de propósito, e vale saber de que lado procurar:

| No **Postgres** (via Prisma) | Em **código** (`lib/data`, `lib/constants`) |
|---|---|
| Raças, Classes, Itens, Deuses | Magias, poderes, habilidades de classe, origens |
| Personagens e seu inventário | Panteão, perícias, proficiências, itens de criação |
| Mesas, membros, espólios, lojas | |

O catálogo em código é versionado, tipado e coberto por testes; o banco guarda o que é do usuário e o que o painel admin edita. As duas metades se encontram por *slug* (`classSlug(cls.name)`).

---

## Setup

### 1. Dependências

```bash
npm install          # roda `prisma generate` no postinstall
```

### 2. Variáveis de ambiente

Crie `.env.local` na raiz:

```env
# Postgres (Supabase → Project Settings → Database)
DATABASE_URL="postgresql://postgres:[SENHA]@db.[PROJECT].supabase.co:5432/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres:[SENHA]@db.[PROJECT].supabase.co:5432/postgres"

# Supabase (Project Settings → API)
NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="[ANON_KEY]"
```

### 3. Banco de dados

**A ordem importa.** As migrations do Supabase rodam num banco vazio, *antes* de o Prisma criar as tabelas dele — várias funções são `plpgsql` justamente para que o corpo não seja validado enquanto `public.characters` ainda não existe.

```bash
supabase db reset     # 1. migrations do Supabase: mesas, RLS, funções, triggers
npm run db:push       # 2. Prisma cria races/classes/items/gods/characters
npm run db:seed       # 3. popula o catálogo do banco
```

> **RLS não se configura à mão.** As 53 políticas do multijogador estão versionadas em `supabase/migrations/`. Para as tabelas que o Prisma cria, o *hardening* de produção está em `supabase/prod-hardening.sql` — ele é aplicado separadamente, porque `alter table public.races …` falharia durante o `db reset` (a tabela ainda não existe nesse momento). Não crie políticas pelo SQL Editor do Dashboard: isso gera divergência entre o banco e o repositório. Para conferir permissões num Postgres local, sem Supabase, há roteiros em `supabase/roteiros/` (ex.: `supabase/roteiros/forja_rls.sql`).

### 4. Desenvolvimento

```bash
npm run dev           # http://localhost:3000
```

---

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` · `build` · `start` | Ciclo Next.js |
| `npm run check` | **`tsc --noEmit` + suíte completa.** É o portão antes de abrir PR. |
| `npm test` · `test:watch` · `test:coverage` | Testes unitários (rodam offline) |
| `npm run test:int` | Testes de integração — exigem `.env.test` e `npm run db:test:setup` |
| `npm run lint` | ESLint |
| `npm run db:push` · `db:migrate` · `db:seed` · `db:studio` · `db:generate` | Prisma |
| `npm run db:test:setup` | Prepara o banco de testes de integração |
| `npm run check:content` · `check:poderes` | Verificam lacunas no catálogo (offline; rodam no CI) |
| `npm run check:trained-skills` | Consulta o banco atrás de fichas salvas antes do fix de perícias treinadas (precisa de `DATABASE_URL`) |

### Testes

A suíte padrão é **só a unitária**, e roda offline em qualquer máquina. Os testes de integração falam com um Supabase de verdade e ficam atrás da flag `VITEST_INTEGRATION=1` — sem isso eles quebrariam na importação em qualquer ambiente sem banco, e um vermelho que não é sinal de nada treina o time a ignorar a suíte.

Entre os testes unitários há *property-based testing* (`fast-check`), incluindo a lei que sustenta o motor: **resolver cada fonte de grants separadamente e fundir dá o mesmo resultado que resolver tudo junto** (`engine/grants.homomorphism.test.ts`).

---

## Como a ficha reage

Toda mudança na ficha segue o mesmo caminho. O estado do usuário vive na store; **todo número derivado vem do motor**, sempre recalculado, nunca guardado.

```
Usuário arrasta um item para um slot        (EquipmentSheet, @dnd-kit)
    ↓
useCharacterStore.equipItem(item, slot)     Zustand + Immer
    ↓
useDerivedCharacter()                       re-render → useMemo
    ↓
deriveCharacter(fatias)                     função PURA, sem side effects
    │   BASE        resolve os grants de todas as fontes
    │   ATRIBUTOS   fecha os modificadores finais
    │   CONDICIONAL avalia condições e funde as duas fontes
    │   DERIVADA    valores adiados viram números
    │   EXIBIÇÃO    PV, PM, Defesa, perícias, deslocamento
    ↓
UI atualizada no mesmo tick                 zero latência percebida
    ↓ (ficha já salva)
PATCH /api/characters/[id]                  persiste o estado de criação
```

Durante a **criação**, nada vai ao banco até o botão Salvar. Depois que a ficha existe (`isPersisted`), cada mexida é gravada na hora — senão ela viveria só na store e sumiria no próximo carregamento.

`characters.max_hp` e `max_pm` são **espelhos** do motor, não fonte de verdade: existem para a sala desenhar as barras de todo mundo sem rodar o motor de cada jogador. Toda ficha que passa pelo servidor reconcilia esse espelho (`lib/character/espelharVitais.ts`).

---

## Autorização

Três camadas, com papéis distintos:

1. **RLS no Postgres** — protege o que o cliente acessa direto via PostgREST (mesas, membros, notas, espólios, lojas, homebrew da Forja). Versionada em `supabase/migrations/`.
2. **Gate de servidor** — o Prisma conecta com um papel `BYPASSRLS`, então as políticas **não** alcançam as queries dele. Toda leitura de catálogo precisa filtrar por `entitledBooks()` (`lib/entitlements.ts`), e cada rota confere o dono antes de escrever. As rotas passam por `rotaAutenticada()` (`lib/api/rota.ts`), que resolve a sessão, valida o corpo com Zod e transforma exceção em 500 sem vazar detalhe do banco.
3. **`can_view_character()`** — função `SECURITY DEFINER` que autoriza o mestre a abrir, em somente leitura, a ficha de um jogador ativo na mesa dele. É só uma *checagem*: a ficha continua sendo lida no servidor via Prisma, sem abrir superfície nova de leitura no PostgREST.

Por decisão de projeto, **não há política de RLS em `characters`, `character_classes` e `character_inventory`** — a autorização desses recursos é feita no servidor, nas rotas de API.

---

## Rotas de desenvolvimento

`/dev/*` contém playgrounds de UI (a sala com roster falso, a ficha com dados fixos, `/dev/criar` com o assistente de criação montado a partir do catálogo) que permitem olhar layout sem dois navegadores logados e um Supabase de pé.

Só existem em desenvolvimento: `src/app/dev/layout.tsx` responde 404 quando `NODE_ENV === "production"`.

---

## Documentação

- **`docs/auditoria-tecnica.md`** — auditoria de arquitetura, clean code e débito técnico, com roadmap priorizado. **Comece por aqui** se for mexer no motor ou na store.
- `docs/superpowers/specs/` e `plans/` — decisões de design por subsistema.
- `docs/*-gaps-engine.md` — lacunas conhecidas entre o livro e o que o motor implementa.
- `docs/mesa-*.md` — os subsistemas de mesa.

### Débito técnico conhecido

O que a auditoria mediu e ainda não foi resolvido (estado atual e histórico em `docs/auditoria-tecnica.md`):

- **O maior arquivo de lógica é `lib/engine/character.ts` (~1.170 linhas)** — é o pipeline do motor, fase por fase e bem comentado; partir mais só espalharia a ordem das fases. Os componentes grandes de `components/character-sheet/` já foram partidos em subpastas — `components/character-sheet/sheet/`, `components/character-sheet/equipamento/`, `components/character-sheet/rolagem/` e `components/character-sheet/atributos/` —, um arquivo por parte da tela.

Resolvidos e que não devem voltar (o CI bloqueia): o motor legado de regra D&D 5e foi removido (todo número vem de `lib/engine/`), `tsconfig.json` está com `"strict": true`, e `npm run check`, `npm run lint` e os checks de catálogo são verdes e bloqueantes.
