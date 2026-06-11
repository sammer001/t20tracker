# T20 Tracker — Landing, Navegação e Tema Claro/Escuro (Design)

**Data:** 2026-06-11 · **Status:** aprovado pelo usuário (blocos I e II) · **Branch alvo:** `feat/spell-access-grants` (o working tree compartilha WIP não-commitado de catálogo/origens — trocar de branch agora é inviável; a fatia de UI entra em commits próprios e separáveis)

## Objetivo

Transformar a entrada do site: em vez de cair direto no wizard de criação, o visitante chega numa **landing** (hero + capacidades + roadmap), navega por uma **navbar com dropdowns** (Jogar Agora / Regras / Comunidade / Entrar) e pode alternar **tema claro/escuro em todas as páginas**, incluindo o app. Rebrand: o projeto chama-se **T20 Tracker** (era "Tormenta20 — Criação de Personagem" no metadata).

## Decisões tomadas (com o usuário)

| Tema | Decisão |
|---|---|
| Rota da criação | Sai da raiz: `/personagens/criar`. Biblioteca em `/personagens`. |
| Raiz p/ logado | Hero pra todos; logado vê menu de usuário no lugar de "Entrar". |
| Termo homebrew | **Forja** — "Explorar a Forja", "Forjar Conteúdo", "Minha Forja". |
| Campanhas | Mesmo conceito das mesas atuais → botão aponta pra `/mesas` (rótulo visual "Campanhas"). |
| Biblioteca | **Funcional** já nesta fatia (lista personagens do banco). |
| Tema | **Switch claro/escuro em todas as páginas** (pedido da comunidade; claro continua default). |
| Direção visual do hero | **B1 "Tempestade no canto"**: fundo inset escuro, mancha radial carmesim invadindo pelo canto superior direito (a Tormenta), glow ciano de mana respondendo na base. Selecionado via visual companion. |
| Hero × tema | O hero é **sempre escuro** nos dois temas (pôster da marca). O corpo da landing segue o tema ativo — no claro, vira o híbrido validado (faixa escura + corpo claro). |
| Nome | **T20 Tracker** (logo: "T20" em carmesim + "Tracker" em ink). |

## Arquitetura

### 1. Sistema de tema (hand-rolled, zero dependências)

A paleta já é 100% tokens semânticos (tripletos RGB em CSS vars, `globals.css` + `tailwind.config.js`). O dark mode é um bloco de override:

- `globals.css`: bloco `[data-theme="dark"]` redefinindo os tokens. Princípio: **família `inset` promovida a página**.
  - `canvas → 20 17 16` (#141110) · `surface → 31 26 24` (#1f1a18) · `surface2 → 38 32 25` (#262019) · `ink → 243 239 234` (#f3efea) · `inkSoft → 167 159 153` (#a79f99) · `line → 56 49 46` (#38312e)
  - **Não mudam:** `brand`, `brandDark`, `pv`, `pm`, `pmDeep`, `alert1`, `alert2`, família `inset` (a faixa de vitais escura continua idêntica nos dois temas).
  - **Clareiam por legibilidade:** `pmInk → 95 224 216` (#5fe0d8) · `ok → 111 207 143` (#6fcf8f).
- `layout.tsx`: script inline no `<head>` (3 linhas) lê `localStorage("t20-theme")` e seta `document.documentElement.dataset.theme` **antes do paint** (zero flash). Default: **claro** (ausência do atributo = claro; só "dark" é gravado).
- `src/components/site/ThemeToggle.tsx`: client component (sol/lua) — alterna o atributo + persiste no localStorage.
- **Higiene de cor:** migrar cores Tailwind hardcoded para tokens nos 4 arquivos que as usam: `AdminPanel.tsx`, `CharacterSheet.tsx`, `ClassAbilitiesManager.tsx`, `DevotionSelection.tsx` (ex.: `bg-blue-100 text-blue-700` do badge de PM → tokens `pm`/`pmInk`; `text-gray-*` → `inkSoft`; `bg-white` → `surface`). Exceção consciente: as cores de linhagem (amber/emerald/red) do Arcanista são identidade própria e ficam — apenas conferir contraste no escuro.

### 2. Navbar — `src/components/site/SiteNav.tsx`

Client component, substitui o header atual do `layout.tsx` (que tem só "Tormenta20"/"Mesas").

- Sticky topo, `bg-surface/90` + `backdrop-blur`, borda inferior `line`. Logo "T20 Tracker".
- **3 dropdowns** (abre no hover com intenção no desktop; clique alterna — funciona em touch; fecha em `Escape`/clique fora; `aria-expanded`):
  - **Jogar Agora** → painel com 3 cards grandes (ícone + título + descrição): Criar Personagem → `/personagens/criar` · Meus Personagens → `/personagens` · Campanhas → `/mesas`.
  - **Regras** → lista: Raças → `/regras/racas` · Classes → `/regras/classes` · Regras Gerais → `/regras`.
  - **Comunidade** → Explorar a Forja → `/forja` · Forjar Conteúdo → `/forja/criar` · Minha Forja → `/forja/minha`.
- Direita: `ThemeToggle` + auth:
  - Deslogado: pill carmesim **Entrar** → `/login` (página existente, magic link).
  - Logado: menu do usuário (e-mail truncado, links Minhas Mesas e Sair → rota `/auth/signout` existente). Sessão lida server-side no `layout.tsx` (Supabase) e passada como prop.
- Mobile (`< md`): hambúrguer → painel full-width com as mesmas seções em acordeão.

### 3. Rotas e páginas

| Rota | Conteúdo | Estado |
|---|---|---|
| `/` | Landing (abaixo) | novo |
| `/personagens` | Biblioteca funcional | novo |
| `/personagens/criar` | Builder atual movido da raiz | mudança de rota |
| `/regras` | Hub com 3 cards (Raças, Classes, Regras Gerais "em construção") | novo |
| `/regras/racas` | Carrossel de raças (dados: `FALLBACK_RACES`) | novo |
| `/regras/classes` | Carrossel das 14 classes (dados: `CLASS_DEFS` do catálogo) | novo |
| `/forja`, `/forja/criar`, `/forja/minha` | Placeholders estéticos ("em breve") | novo |
| `/login`, `/mesas`, `/admin` | Inalterados (ganham a navbar nova pelo layout) | — |

**Landing (`/`)** — server component estático:
1. **Hero B1** (sempre escuro): headline "Sua mesa de **Tormenta20**, viva." + sub ("Crie fichas que se calculam sozinhas, jogue com seu grupo em tempo real…") + CTAs: Criar Personagem (carmesim, glow) e Explorar Regras (contorno ciano). Fundo: 2 radial-gradients (carmesim canto sup. direito, ciano base) sobre `#1a1714`.
2. **Capacidades** (3 cards, tema ativo): Ficha que se deriva · Grimório inteligente · Mesas em tempo real.
3. **Roadmap honesto** (3 colunas): ✓ Lançado (criação, mesas multiplayer, grimório por tradição/escola) · ◐ Agora (catálogo das 14 classes, origens e devoções) · ○ Em breve (combate e iniciativa, loot em tempo real, Forja de homebrew, level up).
4. **Rodapé**: wordmark + "Tormenta20 é © Jambô Editora. Projeto de fãs, sem fins lucrativos." + links das três seções.

**Biblioteca (`/personagens`)** — server component:
- Sem sessão → `redirect("/login")`.
- Com sessão: consulta Prisma direta (mesma query do `GET /api/characters`: `character.findMany({ where: { userId }, include: { race, classes.class } })`), grid de cards: nome, raça · classe · nível, data. CTA "Criar personagem" e estado vazio ilustrado ("Nenhum herói ainda — forje o primeiro").
- **Fora de escopo declarado:** abrir/editar ficha salva (o loader de hidratação do builder a partir do banco não existe; cards são resumo, sem ação de abrir).

**Criação (`/personagens/criar`)**: mover o conteúdo de `src/app/page.tsx` (fetch raças/classes + fallback + `CharacterSheetLoader`) intacto pra `src/app/personagens/criar/page.tsx`.

**Carrosséis (`/regras/racas`, `/regras/classes`)**:
- Scroll horizontal nativo com `scroll-snap`, setas ‹ › (scrollBy), dots de posição. Sem biblioteca.
- Card de raça: nome, descrição, chips de bônus de atributo (lidos de `FALLBACK_RACES`; flexível → "+1 em N atributos à escolha").
- Card de classe: nome, descrição (se `"TODO"` → texto placeholder estilizado "Descrição em breve — consulte o Livro Básico"), PV/PM por nível, perícias fixas, nº de treinadas. Dados: `CLASS_DEFS` (o catálogo recém-cortado é a fonte).

**Forja (3 páginas)**: mesmo template — ícone grande, título, parágrafo do que vem ("compartilhe raças, classes e poderes da comunidade…"), badge "em breve", CTA desabilitado. Visual completo pra rota não nascer crua.

### 4. Metadata e rebrand

- `layout.tsx`: `title: "T20 Tracker"`, `description: "Fichas, mesas e regras de Tormenta20 — vivas, no navegador."`.
- Toda menção visual "Tormenta20 — Criação…"/"T20 Beyond" → "T20 Tracker".

## Estrutura de arquivos

```
src/components/site/          ← novo namespace (UI do "site")
  SiteNav.tsx                 navbar + dropdowns + mobile
  ThemeToggle.tsx             switch claro/escuro
  Carousel.tsx                carrossel scroll-snap reutilizável (raças/classes)
src/app/
  page.tsx                    REESCRITO: landing
  personagens/page.tsx        biblioteca (novo)
  personagens/criar/page.tsx  builder movido (novo arquivo, conteúdo da raiz atual)
  regras/page.tsx             hub (novo)
  regras/racas/page.tsx       carrossel raças (novo)
  regras/classes/page.tsx     carrossel classes (novo)
  forja/page.tsx              + forja/criar/page.tsx + forja/minha/page.tsx (novos)
  layout.tsx                  MODIFICADO: script de tema, SiteNav, metadata, sessão
  globals.css                 MODIFICADO: bloco [data-theme="dark"]
```

## Testes

- `theme.test.ts` (util puro): resolução do tema inicial (localStorage vazio → claro; "dark" → dark) e toggle.
- `catalogCards.test.ts` (util puro): mapeamento `ClassDef`/`FALLBACK_RACES` → props de card (descrição TODO → placeholder; bônus flexível → texto correto; 14 classes presentes).
- Navbar/landing/carrossel: validação por walkthrough manual (são apresentação); `npx tsc --noEmit` e `npm run build` permanecem 0/verde.

## Fora de escopo (fatias futuras)

- Abrir/editar personagem salvo a partir da biblioteca.
- Conteúdo real de Regras Gerais (usuário preencherá; estética será revisitada).
- Forja funcional (explorar/criar homebrew de verdade).
- Widget de `skillChoice` no wizard (pendência do cutover, já documentada no plano do cutover).
- Detecção de `prefers-color-scheme` (default é claro por decisão; revisitável).

## Riscos e mitigação

- **Flash de tema:** mitigado pelo script inline pré-paint.
- **Cores hardcoded sob dark:** os 4 arquivos nomeados migram pra tokens; varredura visual no walkthrough.
- **Links externos pra raiz** (ex.: redirect pós-login pra `/`): conferir fluxos que esperavam o builder na raiz e atualizá-los pra `/personagens/criar` quando a intenção for "criar".
- **Realtime/mesas intactos:** nada em `/mesas` muda além do header herdado.
