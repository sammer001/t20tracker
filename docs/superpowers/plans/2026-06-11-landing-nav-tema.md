# T20 Tracker — Landing, Navegação e Tema — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Landing com hero "Tempestade" na raiz, navbar com dropdowns (Jogar Agora/Regras/Comunidade), switch de tema claro/escuro em todo o site, builder movido pra `/personagens/criar`, biblioteca funcional, carrosséis de regras e placeholders da Forja — rebrand "T20 Tracker".

**Architecture:** O tema é um flip de CSS vars (`[data-theme="dark"]` redefine os tripletos RGB já existentes em `globals.css`); script inline pré-paint no `layout.tsx` elimina flash; componentes não mudam (já vestem tokens). A navbar é um client component (`SiteNav`) montado no layout raiz, que lê a sessão Supabase server-side. Páginas novas são server components estáticos; a biblioteca consulta Prisma direto (mesma query do `GET /api/characters`).

**Tech Stack:** Next.js 16 App Router, Tailwind (tokens semânticos), Supabase auth (existente), Prisma, Vitest (colocado, descrições PT).

**Spec:** `docs/superpowers/specs/2026-06-11-landing-nav-tema-design.md`

**⚠ Regra de staging (working tree compartilha WIP alheio):** TODO commit deste plano usa `git add` APENAS dos arquivos nomeados na task. NUNCA `git add -A`/`git add .`. NUNCA tocar `.claude/settings.local.json`, `graphify-out/`, `src/lib/constants/origins.ts` nem `src/lib/data/{classes,grantedPowers}*` (WIP do usuário).

---

## Contexto pro engenheiro (leia antes)

- **Tokens de cor**: `src/app/globals.css` define tripletos RGB em `:root` (`--canvas: 241 239 236;`); `tailwind.config.js` os expõe (`bg-canvas`, `text-ink`…). Família `inset` (#1a1714 etc.) é o painel escuro da ficha — NÃO flipa com o tema (o hero a usa por isso).
- **Auth**: `createSupabaseServerClient` em `src/lib/supabase/server`. Logout = `<form action="/auth/signout" method="post">` (rota existente). Login em `/login` (magic link); callback redireciona pra `/` — comportamento correto pós-mudança (hero + menu de usuário), não mexer.
- **Raiz atual** (`src/app/page.tsx`): server component que busca raças/classes (Prisma, fallback `FALLBACK_RACES`/`FALLBACK_CLASSES`) e renderiza `CharacterSheetLoader`. Esse conteúdo MOVE pra `/personagens/criar`.
- **Header atual** (`src/app/layout.tsx:13-16`): provisório, será substituído pelo `SiteNav`.
- **Catálogos pros carrosséis**: raças = `FALLBACK_RACES` (`src/lib/data/fallbackCatalog.ts`, shape `RaceOption`: `name`, `description`, `strBonus..chaBonus`, `flexibleAttrCount`, `restrictedAttrs`); classes = `CLASS_DEFS` (`src/lib/data/classes`, shape `ClassDef`: `name`, `description`, `pvBase`, `pvPerLevel`, `pmPerLevel`, `fixedSkills`, `trainedSkillsCount`, `skillList`).
- **Renderização dinâmica (decisão consciente, review T2)**: o layout raiz lê a sessão Supabase (cookies) → TODAS as rotas são ƒ (dynamic), inclusive `/regras*` e `/forja*`. Aceito: o app é auth-cêntrico e a nav mostra a sessão em toda página; shell estático reintroduziria flash. NÃO "consertar".
- **Teste**: Vitest, arquivos colocados `*.test.ts`, descrições em PT, estilo fábrica. Rodar: `npx vitest run <path>`.

## File Structure

```
src/lib/theme.ts                      util puro do tema (chave, resolução, toggle)  [novo]
src/lib/theme.test.ts                 testes do util                                  [novo]
src/lib/site/catalogCards.ts          mapeadores raça/classe → props de card          [novo]
src/lib/site/catalogCards.test.ts     testes dos mapeadores                           [novo]
src/components/site/ThemeToggle.tsx   switch sol/lua (client)                         [novo]
src/components/site/SiteNav.tsx       navbar + dropdowns + mobile (client)            [novo]
src/components/site/Carousel.tsx      carrossel scroll-snap reutilizável (client)     [novo]
src/components/site/ForjaPlaceholder.tsx  template "em breve" da Forja                [novo]
src/app/layout.tsx                    script de tema, SiteNav, sessão, metadata       [modifica]
src/app/globals.css                   bloco [data-theme="dark"]                       [modifica]
src/app/page.tsx                      REESCRITO: landing                              [modifica]
src/app/personagens/criar/page.tsx    builder (conteúdo da raiz atual)                [novo]
src/app/personagens/page.tsx          biblioteca funcional                            [novo]
src/app/regras/page.tsx               hub de regras                                   [novo]
src/app/regras/racas/page.tsx         carrossel de raças                              [novo]
src/app/regras/classes/page.tsx       carrossel de classes                            [novo]
src/app/forja/page.tsx + criar/ + minha/  placeholders                                [novos]
+ migração de cores: AdminPanel.tsx, CharacterSheet.tsx, ClassAbilitiesManager.tsx, DevotionSelection.tsx
```

---

### Task 1: Fundação do tema (util + CSS dark + bootstrap + toggle + rebrand)

**Files:**
- Create: `src/lib/theme.ts`, `src/lib/theme.test.ts`, `src/components/site/ThemeToggle.tsx`
- Modify: `src/app/globals.css` (fim do arquivo), `src/app/layout.tsx`

- [ ] **Step 1: Teste do util puro (falhando)**

Create `src/lib/theme.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { THEME_KEY, resolveTheme, nextTheme } from "./theme";

describe("tema claro/escuro — util puro", () => {
  it("chave estável de localStorage", () => {
    expect(THEME_KEY).toBe("t20-theme");
  });
  it("resolve: ausência/lixo → claro (default); 'dark' → escuro", () => {
    expect(resolveTheme(null)).toBe("light");
    expect(resolveTheme("")).toBe("light");
    expect(resolveTheme("banana")).toBe("light");
    expect(resolveTheme("dark")).toBe("dark");
  });
  it("toggle alterna os dois temas", () => {
    expect(nextTheme("light")).toBe("dark");
    expect(nextTheme("dark")).toBe("light");
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/theme.test.ts`
Expected: FAIL — `Cannot find module './theme'`.

- [ ] **Step 3: Implementar o util**

Create `src/lib/theme.ts`:

```ts
// ============================================================
// TEMA CLARO/ESCURO — util puro (testável; sem DOM)
// ============================================================
//
// O tema vive como atributo `data-theme` no <html>: ausente = claro
// (default do projeto), "dark" = escuro. globals.css flipa os tokens.
// Persistência em localStorage sob THEME_KEY; o bootstrap inline no
// layout lê ANTES do paint (zero flash).

export type Theme = "light" | "dark";

export const THEME_KEY = "t20-theme";

// Qualquer valor que não seja exatamente "dark" cai no claro — à prova
// de lixo em localStorage.
export function resolveTheme(stored: string | null): Theme {
  return stored === "dark" ? "dark" : "light";
}

export function nextTheme(t: Theme): Theme {
  return t === "dark" ? "light" : "dark";
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/theme.test.ts`
Expected: PASS (3 testes).

- [ ] **Step 5: Bloco dark no globals.css**

Append ao fim de `src/app/globals.css`:

```css
/* ============================================================
   TEMA ESCURO — [data-theme="dark"] no <html> flipa os tokens.
   Princípio: família `inset` promovida a página. Marca e vitais
   (brand/pv/pm) NÃO mudam; pmInk/ok clareiam por legibilidade.
   A própria família inset fica intacta (faixa de vitais idêntica
   nos dois temas) — por isso o hero da landing a usa.
   ============================================================ */
[data-theme="dark"] {
  --canvas:    20  17  16; /* #141110 */
  --surface:   31  26  24; /* #1f1a18 */
  --surface2:  38  32  25; /* #262019 */
  --ink:      243 239 234; /* #f3efea */
  --inkSoft:  167 159 153; /* #a79f99 */
  --line:      56  49  46; /* #38312e */

  --pmInk:     95 224 216; /* #5fe0d8 — versão clara p/ texto sobre escuro */
  --ok:       111 207 143; /* #6fcf8f — verde legível sobre escuro */
}
```

- [ ] **Step 6: ThemeToggle**

Create `src/components/site/ThemeToggle.tsx`:

```tsx
"use client";

// Switch sol/lua. Lê o estado real do <html> só após montar (evita
// mismatch de hidratação: o server não conhece o localStorage).
import { useEffect, useState } from "react";
import { THEME_KEY, nextTheme, type Theme } from "../../lib/theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  function toggle() {
    const next = nextTheme(theme);
    setTheme(next);
    if (next === "dark") {
      document.documentElement.dataset.theme = "dark";
    } else {
      delete document.documentElement.dataset.theme;
    }
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* localStorage indisponível (modo privado) — o toggle ainda funciona na sessão */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro"}
      className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface2 text-sm transition-colors hover:border-brand/50"
    >
      {/* Antes de montar, renderiza o sol (default claro) — igual ao SSR */}
      <span aria-hidden>{mounted && theme === "dark" ? "☾" : "☀"}</span>
    </button>
  );
}
```

- [ ] **Step 7: Bootstrap pré-paint + metadata no layout**

Em `src/app/layout.tsx`, substituir o metadata e adicionar o script como PRIMEIRO filho do `<body>` (script inline síncrono executa antes do paint do conteúdo abaixo):

```tsx
export const metadata: Metadata = {
  title: "T20 Tracker",
  description: "Fichas, mesas e regras de Tormenta20 — vivas, no navegador.",
};
```

```tsx
      <body className="bg-canvas text-ink antialiased">
        {/* Tema antes do paint: lê localStorage e marca o <html>. Inline e
            síncrono de propósito — elimina o flash claro→escuro. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('t20-theme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}",
          }}
        />
        {/* header antigo permanece nesta task; SiteNav entra na Task 2 */}
```

(Não remover o header antigo ainda — a Task 2 o substitui.)

- [ ] **Step 8: Verificar**

Run: `npx vitest run src/lib/theme.test.ts && npx tsc --noEmit`
Expected: 3 PASS · tsc 0 erros.

- [ ] **Step 9: Commit**

```bash
git add src/lib/theme.ts src/lib/theme.test.ts src/components/site/ThemeToggle.tsx src/app/globals.css src/app/layout.tsx
git commit -m "feat(tema): switch claro/escuro por tokens + bootstrap pré-paint + rebrand T20 Tracker"
```

---

### Task 2: SiteNav — navbar com dropdowns, mobile e sessão

**Files:**
- Create: `src/components/site/SiteNav.tsx`
- Modify: `src/app/layout.tsx` (substituir o header provisório; ler sessão)

- [ ] **Step 1: SiteNav**

Create `src/components/site/SiteNav.tsx`:

```tsx
"use client";

// ============================================================
// SITENAV — navbar do T20 Tracker (sticky, dropdowns, mobile)
// ============================================================
// Desktop: 3 dropdowns (hover abre, clique alterna, Escape/clique-fora
// fecha). Mobile: hambúrguer → acordeão com as mesmas seções.
// Sessão chega como prop (lida server-side no layout).

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

type MenuItem = { href: string; title: string; description: string; icon: string };
type Menu = { id: string; label: string; items: MenuItem[]; bigCards?: boolean };

const MENUS: Menu[] = [
  {
    id: "jogar",
    label: "Jogar Agora",
    bigCards: true,
    items: [
      { href: "/personagens/criar", title: "Criar Personagem", icon: "⚔️", description: "Do atributo à magia, com as regras derivando tudo." },
      { href: "/personagens", title: "Meus Personagens", icon: "📜", description: "Sua biblioteca de fichas, salva na nuvem." },
      { href: "/mesas", title: "Campanhas", icon: "🗺️", description: "Crie a mesa, convide o grupo, jogue em tempo real." },
    ],
  },
  {
    id: "regras",
    label: "Regras",
    items: [
      { href: "/regras/racas", title: "Raças", icon: "🧬", description: "As heranças de Arton, com seus bônus." },
      { href: "/regras/classes", title: "Classes", icon: "🛡️", description: "As 14 classes do Livro Básico." },
      { href: "/regras", title: "Regras Gerais", icon: "📖", description: "Testes, combate e magia — em construção." },
    ],
  },
  {
    id: "comunidade",
    label: "Comunidade",
    items: [
      { href: "/forja", title: "Explorar a Forja", icon: "🔥", description: "Conteúdo criado pela comunidade." },
      { href: "/forja/criar", title: "Forjar Conteúdo", icon: "🛠️", description: "Crie raças, classes e poderes homebrew." },
      { href: "/forja/minha", title: "Minha Forja", icon: "📦", description: "Suas criações, num lugar só." },
    ],
  },
];

export function SiteNav({ userEmail }: { userEmail: string | null }) {
  const [open, setOpen] = useState<string | null>(null);   // dropdown desktop
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  // Fecha com Escape e com clique fora.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setOpen(null); setMobileOpen(false); }
    }
    function onClick(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(null);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  return (
    <nav ref={navRef} className="sticky top-0 z-50 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-serif text-lg font-bold tracking-wide" onClick={() => setOpen(null)}>
          <span className="text-brand">T20</span> <span className="text-ink">Tracker</span>
        </Link>

        {/* Desktop */}
        <div className="hidden items-center gap-1 md:flex">
          {MENUS.map((menu) => (
            <div key={menu.id} className="relative" onMouseEnter={() => setOpen(menu.id)} onMouseLeave={() => setOpen((o) => (o === menu.id ? null : o))}>
              <button
                type="button"
                aria-expanded={open === menu.id}
                onClick={() => setOpen((o) => (o === menu.id ? null : menu.id))}
                className={`rounded-lg px-3 py-2 font-sans text-sm transition-colors ${
                  open === menu.id ? "text-brand" : "text-inkSoft hover:text-ink"
                }`}
              >
                {menu.label} <span aria-hidden className="text-[10px]">▾</span>
              </button>
              {open === menu.id && (
                <div className={`absolute left-1/2 top-full -translate-x-1/2 rounded-2xl border border-line bg-surface p-3 shadow-xl shadow-ink/10 ${menu.bigCards ? "grid w-[560px] grid-cols-3 gap-2" : "w-72 space-y-1"}`}>
                  {menu.items.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(null)}
                      className={`block rounded-xl border border-transparent p-3 transition-colors hover:border-line hover:bg-surface2 ${menu.bigCards ? "" : "flex items-start gap-3"}`}
                    >
                      <span className="text-lg" aria-hidden>{item.icon}</span>
                      <span className="block">
                        <span className="block font-serif text-sm font-bold text-ink">{item.title}</span>
                        <span className="mt-0.5 block font-sans text-[11px] leading-snug text-inkSoft">{item.description}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Direita: tema + auth */}
        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggle />
          {userEmail ? (
            <div className="relative" onMouseEnter={() => setOpen("user")} onMouseLeave={() => setOpen((o) => (o === "user" ? null : o))}>
              <button
                type="button"
                aria-expanded={open === "user"}
                onClick={() => setOpen((o) => (o === "user" ? null : "user"))}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-brand font-sans text-sm font-bold uppercase text-surface"
              >
                {userEmail[0]}
              </button>
              {open === "user" && (
                <div className="absolute right-0 top-full w-56 space-y-1 rounded-2xl border border-line bg-surface p-2 shadow-xl shadow-ink/10">
                  <p className="truncate px-3 py-1 font-sans text-[11px] text-inkSoft">{userEmail}</p>
                  <Link href="/mesas" onClick={() => setOpen(null)} className="block rounded-lg px-3 py-2 font-sans text-sm text-ink hover:bg-surface2">Minhas Campanhas</Link>
                  <Link href="/personagens" onClick={() => setOpen(null)} className="block rounded-lg px-3 py-2 font-sans text-sm text-ink hover:bg-surface2">Meus Personagens</Link>
                  <form action="/auth/signout" method="post">
                    <button type="submit" className="w-full rounded-lg px-3 py-2 text-left font-sans text-sm text-brand hover:bg-surface2">Sair</button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="rounded-full bg-brand px-4 py-1.5 font-sans text-sm font-semibold text-surface transition-colors hover:bg-brandDark">
              Entrar
            </Link>
          )}
        </div>

        {/* Mobile: hambúrguer */}
        <button
          type="button"
          aria-label="Abrir menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((m) => !m)}
          className="rounded-lg border border-line px-3 py-2 font-sans text-sm text-ink md:hidden"
        >
          ☰
        </button>
      </div>

      {/* Mobile: painel acordeão */}
      {mobileOpen && (
        <div className="border-t border-line bg-surface px-4 py-3 md:hidden">
          {MENUS.map((menu) => (
            <div key={menu.id} className="mb-3">
              <p className="mb-1 font-sans text-[10px] font-semibold uppercase tracking-widest text-inkSoft">{menu.label}</p>
              {menu.items.map((item) => (
                <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className="block rounded-lg px-2 py-2 font-serif text-sm text-ink hover:bg-surface2">
                  <span aria-hidden className="mr-2">{item.icon}</span>{item.title}
                </Link>
              ))}
            </div>
          ))}
          <div className="flex items-center justify-between border-t border-line pt-3">
            <ThemeToggle />
            {userEmail ? (
              <form action="/auth/signout" method="post">
                <button type="submit" className="rounded-full border border-line px-4 py-1.5 font-sans text-sm text-brand">Sair</button>
              </form>
            ) : (
              <Link href="/login" onClick={() => setMobileOpen(false)} className="rounded-full bg-brand px-4 py-1.5 font-sans text-sm font-semibold text-surface">Entrar</Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
```

- [ ] **Step 2: Layout lê a sessão e monta o SiteNav**

`src/app/layout.tsx` completo após a task:

```tsx
import type { Metadata } from "next";
import "./globals.css";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SiteNav } from "@/components/site/SiteNav";

export const metadata: Metadata = {
  title: "T20 Tracker",
  description: "Fichas, mesas e regras de Tormenta20 — vivas, no navegador.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Sessão lida server-side; o SiteNav (client) só recebe o e-mail.
  let userEmail: string | null = null;
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    userEmail = user?.email ?? null;
  } catch {
    userEmail = null; // Supabase indisponível → nav deslogada (degradação graciosa)
  }

  return (
    <html lang="pt-BR">
      <body className="bg-canvas text-ink antialiased">
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('t20-theme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}",
          }}
        />
        <SiteNav userEmail={userEmail} />
        {children}
      </body>
    </html>
  );
}
```

(O header provisório `<header>…Tormenta20/Mesas…</header>` é REMOVIDO aqui.)

- [ ] **Step 3: Verificar**

Run: `npx tsc --noEmit && npm run build`
Expected: 0 erros; build verde.

Run: `npm run dev` → conferir manualmente: navbar sticky nas rotas existentes (`/`, `/login`, `/mesas`), dropdowns abrem/fecham (hover, clique, Escape, clique fora), toggle persiste após F5, mobile (<768px) abre o acordeão.

- [ ] **Step 4: Commit**

```bash
git add src/components/site/SiteNav.tsx src/app/layout.tsx
git commit -m "feat(nav): SiteNav com dropdowns Jogar Agora/Regras/Comunidade + sessão + mobile"
```

---

### Task 3: Builder move pra /personagens/criar + Landing na raiz

**Files:**
- Create: `src/app/personagens/criar/page.tsx` (conteúdo da raiz atual)
- Modify: `src/app/page.tsx` (REESCRITO: landing)

- [ ] **Step 1: Mover o builder**

Create `src/app/personagens/criar/page.tsx` com o conteúdo INTEGRAL do atual `src/app/page.tsx` (o server component com fetch de raças/classes + fallback + `CharacterSheetLoader`), com dois ajustes:
- renomear a função: `export default async function CriarPersonagemPage()`
- os imports relativos sobem dois níveis: `../../../lib/prisma`, `../../../components/character-sheet/CharacterSheetLoader`, `../../../lib/data/fallbackCatalog` (e o type import de `CharacterSheet` idem).

- [ ] **Step 2: Landing na raiz**

`src/app/page.tsx` REESCRITO por completo:

```tsx
// ============================================================
// LANDING — T20 Tracker (hero "Tempestade" + capacidades + roadmap)
// ============================================================
// O hero usa a família `inset` (que NÃO flipa com o tema) — é sempre
// escuro, o pôster da marca. O corpo abaixo veste tokens e segue o
// tema ativo: no claro vira o híbrido validado no design.

import Link from "next/link";

const FEATURES = [
  { icon: "⚙️", title: "Ficha que se deriva", description: "Atributos, perícias, defesa e carga calculados pelas regras — você escolhe, o motor resolve." },
  { icon: "🔮", title: "Grimório inteligente", description: "Magias filtradas por tradição e escola, exatamente como a sua classe permite." },
  { icon: "🎲", title: "Mesas em tempo real", description: "Convite por código, presença ao vivo — o grupo inteiro na mesma página." },
];

const ROADMAP: { state: "done" | "now" | "soon"; label: string; items: string[] }[] = [
  { state: "done", label: "✓ Lançado", items: ["Criação de personagem", "Mesas multiplayer", "Grimório por tradição e escola"] },
  { state: "now", label: "◐ Agora", items: ["Catálogo das 14 classes", "Origens e devoções completas"] },
  { state: "soon", label: "○ Em breve", items: ["Combate e iniciativa", "Loot em tempo real", "Forja de homebrew", "Level up"] },
];

const ROADMAP_COLOR: Record<string, string> = { done: "text-ok", now: "text-alert1", soon: "text-inkSoft" };

export default function Home() {
  return (
    <main className="min-h-screen bg-canvas">
      {/* ─── HERO (sempre escuro — tokens inset não flipam) ─── */}
      <section
        className="bg-inset px-4 pb-16 pt-20 text-center"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 75% 60% at 88% -10%, rgba(181,23,37,.55) 0%, rgba(181,23,37,0) 60%)," +
            "radial-gradient(ellipse 60% 45% at 50% 108%, rgba(27,168,160,.28) 0%, rgba(27,168,160,0) 65%)",
        }}
      >
        <h1 className="mx-auto max-w-3xl font-serif text-4xl font-bold leading-tight text-insetInk md:text-6xl">
          Sua mesa de <span className="text-brand">Tormenta20</span>, viva.
        </h1>
        <p className="mx-auto mt-4 max-w-xl font-sans text-sm leading-relaxed text-insetSoft md:text-base">
          Crie fichas que se calculam sozinhas, jogue com seu grupo em tempo real
          e carregue Arton no bolso — de graça, no navegador.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/personagens/criar"
            className="rounded-full bg-brand px-6 py-3 font-sans text-sm font-bold text-surface shadow-[0_0_18px_rgba(213,33,34,.45)] transition-colors hover:bg-brandDark"
          >
            Criar Personagem
          </Link>
          <Link
            href="/regras"
            className="rounded-full border border-pm px-6 py-3 font-sans text-sm font-semibold text-pm shadow-[0_0_12px_rgba(54,214,206,.3)] transition-colors hover:bg-pm/10"
          >
            Explorar Regras
          </Link>
        </div>
      </section>

      {/* ─── CAPACIDADES (segue o tema) ─── */}
      <section className="mx-auto max-w-5xl px-4 py-14">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">O que a ferramenta faz</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-line bg-surface p-5">
              <span className="text-2xl" aria-hidden>{f.icon}</span>
              <h2 className="mt-3 font-serif text-lg font-bold text-ink">{f.title}</h2>
              <p className="mt-1 font-sans text-sm leading-relaxed text-inkSoft">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── ROADMAP ─── */}
      <section className="mx-auto max-w-5xl px-4 pb-16">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Roadmap</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {ROADMAP.map((col) => (
            <div key={col.state} className="rounded-2xl border border-line bg-surface p-5">
              <p className={`font-sans text-sm font-bold ${ROADMAP_COLOR[col.state]}`}>{col.label}</p>
              <ul className="mt-2 space-y-1">
                {col.items.map((item) => (
                  <li key={item} className="font-sans text-sm text-inkSoft">{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ─── RODAPÉ ─── */}
      <footer className="border-t border-line bg-surface px-4 py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <p className="font-serif font-bold"><span className="text-brand">T20</span> <span className="text-ink">Tracker</span></p>
          <p className="font-sans text-xs text-inkSoft">Tormenta20 é © Jambô Editora. Projeto de fãs, sem fins lucrativos.</p>
        </div>
      </footer>
    </main>
  );
}
```

- [ ] **Step 3: Verificar**

Run: `npx tsc --noEmit && npm run build`
Expected: 0 erros; build lista `/` e `/personagens/criar`.

Manual: `/` mostra a landing (hero escuro nos DOIS temas; corpo flipa); `/personagens/criar` mostra o builder de sempre; CTA "Criar Personagem" navega pro builder.

- [ ] **Step 4: Commit**

```bash
git add src/app/page.tsx src/app/personagens/criar/page.tsx
git commit -m "feat(landing): hero Tempestade na raiz + builder movido para /personagens/criar"
```

---

### Task 4: Biblioteca funcional (/personagens)

**Files:**
- Create: `src/app/personagens/page.tsx`

- [ ] **Step 1: Página**

Create `src/app/personagens/page.tsx`:

```tsx
// ============================================================
// BIBLIOTECA DE PERSONAGENS — lista as fichas salvas do usuário
// ============================================================
// Server component: sessão via Supabase; dados via Prisma (mesma
// query do GET /api/characters). Sem ação de "abrir" — hidratar o
// builder a partir do banco é fatia futura (declarado no spec).

import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic"; // sempre por usuário — nunca pré-renderizar

export default async function PersonagensPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/personagens");

  const characters = await prisma.character.findMany({
    where: { userId: user.id },
    include: { race: true, classes: { include: { class: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Jogar Agora</p>
          <h1 className="font-serif text-3xl font-bold text-ink">Meus Personagens</h1>
        </div>
        <Link
          href="/personagens/criar"
          className="rounded-full bg-brand px-5 py-2.5 font-sans text-sm font-bold text-surface transition-colors hover:bg-brandDark"
        >
          + Criar personagem
        </Link>
      </div>

      {characters.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-line bg-surface p-12 text-center">
          <p className="text-4xl" aria-hidden>🛡️</p>
          <h2 className="mt-3 font-serif text-xl font-bold text-ink">Nenhum herói ainda</h2>
          <p className="mt-1 font-sans text-sm text-inkSoft">Forje o primeiro — Arton não vai se salvar sozinha.</p>
          <Link
            href="/personagens/criar"
            className="mt-5 inline-block rounded-full bg-brand px-5 py-2.5 font-sans text-sm font-bold text-surface hover:bg-brandDark"
          >
            Criar meu primeiro personagem
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {characters.map((c) => {
            const cls = c.classes[0];
            return (
              <div key={c.id} className="rounded-2xl border border-line bg-surface p-5">
                <h2 className="font-serif text-lg font-bold text-ink">{c.name}</h2>
                <p className="mt-1 font-sans text-sm text-inkSoft">
                  {c.race.name} · {cls ? `${cls.class.name} ${cls.classLevel}` : `Nível ${c.level}`}
                </p>
                <p className="mt-3 font-sans text-[11px] text-inkSoft">
                  Criado em {new Intl.DateTimeFormat("pt-BR").format(c.createdAt)}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
```

- [ ] **Step 2: Verificar**

Run: `npx tsc --noEmit && npm run build`
Expected: 0 erros (a rota aparece como dinâmica ƒ).

Manual: deslogado → `/personagens` redireciona pra `/login?next=/personagens`; logado → lista os personagens salvos (testar com a conta que já tem persistidos) e o estado vazio com conta nova.

- [ ] **Step 3: Commit**

```bash
git add src/app/personagens/page.tsx
git commit -m "feat(biblioteca): /personagens lista as fichas do usuário (server + Prisma)"
```

---

### Task 5: Carrosséis de Regras (raças e classes) + hub

**Files:**
- Create: `src/lib/site/catalogCards.ts`, `src/lib/site/catalogCards.test.ts`, `src/components/site/Carousel.tsx`, `src/app/regras/page.tsx`, `src/app/regras/racas/page.tsx`, `src/app/regras/classes/page.tsx`

- [ ] **Step 1: Teste dos mapeadores (falhando)**

Create `src/lib/site/catalogCards.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { raceCard, classCard, allRaceCards, allClassCards } from "./catalogCards";
import { FALLBACK_RACES } from "../data/fallbackCatalog";
import { CLASS_DEFS } from "../data/classes";

describe("catalogCards — raça → card", () => {
  it("bônus fixos viram chips com rótulo T20 e sinal", () => {
    const anao = FALLBACK_RACES.find((r) => r.name === "Anão")!;
    const card = raceCard(anao);
    expect(card.name).toBe("Anão");
    expect(card.chips).toContain("CON +2");
    expect(card.chips).toContain("SAB +1");
    expect(card.chips).toContain("CAR −1");
  });
  it("bônus flexível vira texto de escolha (com exceções)", () => {
    const humano = FALLBACK_RACES.find((r) => r.name === "Humano")!;
    expect(raceCard(humano).chips).toContain("+1 em 3 atributos à escolha");
    const lefou = FALLBACK_RACES.find((r) => r.name === "Lefou")!;
    expect(raceCard(lefou).chips.some((c) => c.includes("exceto CAR"))).toBe(true);
  });
  it("todas as raças do catálogo viram cards", () => {
    expect(allRaceCards().length).toBe(FALLBACK_RACES.length);
  });
});

describe("catalogCards — classe → card", () => {
  it("PV/PM e perícias derivados do ClassDef", () => {
    const card = classCard(CLASS_DEFS.guerreiro);
    expect(card.name).toBe("Guerreiro");
    expect(card.stats).toContain("20 PV");
    expect(card.stats).toContain("3 PM/nível");
    expect(card.skills).toContain("Fortitude");
  });
  it("description TODO vira placeholder amigável", () => {
    const card = classCard({ ...CLASS_DEFS.guerreiro, description: "TODO" });
    expect(card.description).toBe("Descrição em breve — consulte o Livro Básico.");
  });
  it("as 14 classes viram cards", () => {
    expect(allClassCards().length).toBe(14);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/site/catalogCards.test.ts`
Expected: FAIL — `Cannot find module './catalogCards'`.

- [ ] **Step 3: Implementar os mapeadores**

Create `src/lib/site/catalogCards.ts`:

```ts
// ============================================================
// CATALOG CARDS — mapeia catálogos → props de card (páginas de Regras)
// ============================================================
// Puro e testável: nenhum JSX aqui. Raças vêm de FALLBACK_RACES
// (catálogo local, espelho do seed); classes do CLASS_DEFS (fonte viva
// pós-cutover).

import type { RaceOption } from "../../components/character-sheet/CharacterSheet";
import { FALLBACK_RACES } from "../data/fallbackCatalog";
import { CLASS_DEFS, type ClassDef } from "../data/classes";

const ATTR_LABEL: Record<string, string> = {
  str: "FOR", dex: "DES", con: "CON", int: "INT", wis: "SAB", cha: "CAR",
};

export interface CatalogCard {
  name: string;
  description: string;
  chips: string[];   // raça: bônus de atributo
  stats: string[];   // classe: PV/PM
  skills: string[];  // classe: perícias fixas
}

// "−" tipográfico para negativos (consistente com a ficha).
function signed(n: number): string {
  return n > 0 ? `+${n}` : `−${Math.abs(n)}`;
}

export function raceCard(race: RaceOption): CatalogCard {
  const chips: string[] = [];
  const fixed: [string, number][] = [
    ["str", race.strBonus], ["dex", race.dexBonus], ["con", race.conBonus],
    ["int", race.intBonus], ["wis", race.wisBonus], ["cha", race.chaBonus],
  ];
  for (const [attr, value] of fixed) {
    if (value !== 0) chips.push(`${ATTR_LABEL[attr]} ${signed(value)}`);
  }
  if (race.flexibleAttrCount > 0) {
    const exceto = (race.restrictedAttrs ?? []).map((a) => ATTR_LABEL[a] ?? a).join(", ");
    chips.push(
      `+1 em ${race.flexibleAttrCount} atributos à escolha${exceto ? ` (exceto ${exceto})` : ""}`
    );
  }
  return { name: race.name, description: race.description, chips, stats: [], skills: [] };
}

export function classCard(def: ClassDef): CatalogCard {
  const description =
    !def.description || def.description === "TODO"
      ? "Descrição em breve — consulte o Livro Básico."
      : def.description;
  return {
    name: def.name,
    description,
    chips: [],
    stats: [
      `${def.pvBase} PV inicial`,
      `+${def.pvPerLevel} PV/nível`,
      `${def.pmPerLevel} PM/nível`,
      `${def.trainedSkillsCount} perícias treinadas`,
    ],
    skills: def.fixedSkills,
  };
}

export function allRaceCards(): CatalogCard[] {
  return FALLBACK_RACES.map(raceCard);
}

export function allClassCards(): CatalogCard[] {
  return Object.values(CLASS_DEFS).map(classCard);
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/site/catalogCards.test.ts`
Expected: PASS (6 testes).

- [ ] **Step 5: Carousel**

Create `src/components/site/Carousel.tsx`:

```tsx
"use client";

// Carrossel scroll-snap nativo: setas fazem scrollBy de um card;
// dots refletem o índice via onScroll. Sem biblioteca.
import { useRef, useState } from "react";

export function Carousel({ children, count }: { children: React.ReactNode; count: number }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  function cardWidth(): number {
    const track = trackRef.current;
    if (!track || !track.firstElementChild) return 0;
    return (track.firstElementChild as HTMLElement).offsetWidth + 16; // 16 = gap-4
  }

  function go(delta: number) {
    trackRef.current?.scrollBy({ left: delta * cardWidth(), behavior: "smooth" });
  }

  function onScroll() {
    const w = cardWidth();
    if (w > 0 && trackRef.current) setIndex(Math.round(trackRef.current.scrollLeft / w));
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Anterior" onClick={() => go(-1)} className="hidden h-10 w-10 shrink-0 rounded-full border border-line bg-surface text-ink transition-colors hover:border-brand/60 md:block">‹</button>
        <div
          ref={trackRef}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {children}
        </div>
        <button type="button" aria-label="Próximo" onClick={() => go(1)} className="hidden h-10 w-10 shrink-0 rounded-full border border-line bg-surface text-ink transition-colors hover:border-brand/60 md:block">›</button>
      </div>
      <div className="mt-2 flex justify-center gap-1.5" aria-hidden>
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className={`h-1.5 w-1.5 rounded-full transition-colors ${i === index ? "bg-brand" : "bg-line"}`} />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Páginas de Regras**

Create `src/app/regras/page.tsx`:

```tsx
import Link from "next/link";

const SECTIONS = [
  { href: "/regras/racas", icon: "🧬", title: "Raças", description: "As heranças de Arton: bônus, história e identidade de cada povo.", ready: true },
  { href: "/regras/classes", icon: "🛡️", title: "Classes", description: "As 14 classes do Livro Básico — PV, PM, perícias e habilidades.", ready: true },
  { href: "/regras", icon: "📖", title: "Regras Gerais", description: "Testes, combate, condições e magia. Em construção.", ready: false },
];

export default function RegrasPage() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10">
      <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Regras</p>
      <h1 className="font-serif text-3xl font-bold text-ink">O sistema, explicado</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {SECTIONS.map((s) =>
          s.ready ? (
            <Link key={s.title} href={s.href} className="rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-brand/50">
              <span className="text-3xl" aria-hidden>{s.icon}</span>
              <h2 className="mt-3 font-serif text-xl font-bold text-ink">{s.title}</h2>
              <p className="mt-1 font-sans text-sm leading-relaxed text-inkSoft">{s.description}</p>
            </Link>
          ) : (
            <div key={s.title} className="rounded-2xl border border-dashed border-line bg-surface2 p-6 opacity-75">
              <span className="text-3xl grayscale" aria-hidden>{s.icon}</span>
              <h2 className="mt-3 font-serif text-xl font-bold text-inkSoft">
                {s.title}{" "}
                <span className="rounded-full border border-line px-2 py-0.5 font-sans text-[9px] font-semibold uppercase tracking-widest">em breve</span>
              </h2>
              <p className="mt-1 font-sans text-sm leading-relaxed text-inkSoft">{s.description}</p>
            </div>
          )
        )}
      </div>
    </main>
  );
}
```

Create `src/app/regras/racas/page.tsx`:

```tsx
import { Carousel } from "@/components/site/Carousel";
import { allRaceCards } from "@/lib/site/catalogCards";

export default function RacasPage() {
  const cards = allRaceCards();
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10">
      <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Regras · Raças de Arton</p>
      <h1 className="mb-6 font-serif text-3xl font-bold text-ink">Escolha sua herança</h1>
      <Carousel count={cards.length}>
        {cards.map((card) => (
          <article key={card.name} className="w-[280px] shrink-0 snap-center rounded-2xl border border-line bg-surface p-5 md:w-[320px]">
            <h2 className="font-serif text-xl font-bold text-ink">{card.name}</h2>
            <p className="mt-2 font-sans text-sm leading-relaxed text-inkSoft">{card.description}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {card.chips.map((chip) => (
                <span key={chip} className="rounded-full border border-line bg-surface2 px-2.5 py-1 font-sans text-[11px] font-semibold text-inkSoft">{chip}</span>
              ))}
            </div>
          </article>
        ))}
      </Carousel>
    </main>
  );
}
```

Create `src/app/regras/classes/page.tsx`:

```tsx
import { Carousel } from "@/components/site/Carousel";
import { allClassCards } from "@/lib/site/catalogCards";

export default function ClassesPage() {
  const cards = allClassCards();
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10">
      <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Regras · Classes</p>
      <h1 className="mb-6 font-serif text-3xl font-bold text-ink">As 14 do Livro Básico</h1>
      <Carousel count={cards.length}>
        {cards.map((card) => (
          <article key={card.name} className="w-[280px] shrink-0 snap-center rounded-2xl border border-line bg-surface p-5 md:w-[320px]">
            <h2 className="font-serif text-xl font-bold text-ink">{card.name}</h2>
            <p className="mt-2 font-sans text-sm leading-relaxed text-inkSoft">{card.description}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {card.stats.map((s) => (
                <span key={s} className="rounded-full border border-line bg-surface2 px-2.5 py-1 font-sans text-[11px] font-semibold text-inkSoft">{s}</span>
              ))}
            </div>
            {card.skills.length > 0 && (
              <p className="mt-3 font-sans text-[11px] text-inkSoft">
                <span className="font-semibold text-ink">Treinadas: </span>{card.skills.join(", ")}
              </p>
            )}
          </article>
        ))}
      </Carousel>
    </main>
  );
}
```

- [ ] **Step 7: Verificar**

Run: `npx vitest run src/lib/site/catalogCards.test.ts && npx tsc --noEmit && npm run build`
Expected: 6 PASS · tsc 0 · build com `/regras`, `/regras/racas`, `/regras/classes` presentes (ƒ dinâmicas — o layout raiz lê sessão; ver nota de renderização dinâmica no Contexto).

Manual: carrosséis deslizam (setas, swipe, snap), dots acompanham, cards legíveis nos dois temas.

- [ ] **Step 8: Commit**

```bash
git add src/lib/site/catalogCards.ts src/lib/site/catalogCards.test.ts src/components/site/Carousel.tsx src/app/regras/page.tsx src/app/regras/racas/page.tsx src/app/regras/classes/page.tsx
git commit -m "feat(regras): hub + carrosséis de raças (fallback) e das 14 classes (catálogo)"
```

---

### Task 6: Forja — placeholders estéticos

**Files:**
- Create: `src/components/site/ForjaPlaceholder.tsx`, `src/app/forja/page.tsx`, `src/app/forja/criar/page.tsx`, `src/app/forja/minha/page.tsx`

- [ ] **Step 1: Template compartilhado**

Create `src/components/site/ForjaPlaceholder.tsx`:

```tsx
// Template das páginas da Forja (homebrew) — visual completo, função futura.
export function ForjaPlaceholder({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
      <span className="text-6xl" aria-hidden>{icon}</span>
      <p className="mt-6 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Comunidade · Forja</p>
      <h1 className="mt-1 font-serif text-3xl font-bold text-ink">{title}</h1>
      <p className="mt-3 max-w-md font-sans text-sm leading-relaxed text-inkSoft">{description}</p>
      <span className="mt-6 rounded-full border border-line bg-surface2 px-4 py-1.5 font-sans text-[10px] font-bold uppercase tracking-widest text-inkSoft">Em breve</span>
      <button type="button" disabled className="mt-4 cursor-not-allowed rounded-full bg-brand/40 px-6 py-3 font-sans text-sm font-bold text-surface">
        {title}
      </button>
    </main>
  );
}
```

- [ ] **Step 2: As 3 páginas**

Create `src/app/forja/page.tsx`:

```tsx
import { ForjaPlaceholder } from "@/components/site/ForjaPlaceholder";

export default function ForjaPage() {
  return (
    <ForjaPlaceholder
      icon="🔥"
      title="Explorar a Forja"
      description="Raças, classes, poderes e itens criados pela comunidade — avaliados, versionados e prontos para entrar na sua mesa."
    />
  );
}
```

Create `src/app/forja/criar/page.tsx`:

```tsx
import { ForjaPlaceholder } from "@/components/site/ForjaPlaceholder";

export default function ForjarConteudoPage() {
  return (
    <ForjaPlaceholder
      icon="🛠️"
      title="Forjar Conteúdo"
      description="Um editor guiado pelo mesmo motor de regras da ficha: você descreve a ideia, o sistema garante que ela funcione em jogo."
    />
  );
}
```

Create `src/app/forja/minha/page.tsx`:

```tsx
import { ForjaPlaceholder } from "@/components/site/ForjaPlaceholder";

export default function MinhaForjaPage() {
  return (
    <ForjaPlaceholder
      icon="📦"
      title="Minha Forja"
      description="Suas criações num lugar só — rascunhos, publicadas e o que a comunidade achou delas."
    />
  );
}
```

- [ ] **Step 3: Verificar e commitar**

Run: `npx tsc --noEmit && npm run build`
Expected: 0 erros; 3 rotas `/forja*` presentes (ƒ dinâmicas, ver nota no Contexto).

```bash
git add src/components/site/ForjaPlaceholder.tsx src/app/forja/page.tsx src/app/forja/criar/page.tsx src/app/forja/minha/page.tsx
git commit -m "feat(forja): placeholders esteticos de Explorar/Forjar/Minha Forja"
```

---

### Task 7: Migração das cores hardcoded (compatibilidade dark)

**Files:**
- Modify: `src/components/admin/AdminPanel.tsx`, `src/components/character-sheet/CharacterSheet.tsx`, `src/components/character-sheet/ClassAbilitiesManager.tsx`, `src/components/character-sheet/DevotionSelection.tsx`

- [ ] **Step 1: Localizar as ocorrências**

Run:
```bash
grep -rnE "(bg|text|border|from|to|ring|shadow)-(red|blue|amber|emerald|green|yellow|purple|cyan|teal|orange|gray|white|black)" src/components/admin/AdminPanel.tsx src/components/character-sheet/CharacterSheet.tsx src/components/character-sheet/ClassAbilitiesManager.tsx src/components/character-sheet/DevotionSelection.tsx
```

- [ ] **Step 2: Aplicar o mapa de migração**

Substituir cada ocorrência pelo token equivalente (manter a MESMA intensidade visual no claro):

| Hardcoded | Token | Racional |
|---|---|---|
| `text-gray-400/500` | `text-inkSoft` | texto secundário |
| `text-gray-600/700/800/900` | `text-ink` | texto principal |
| `border-gray-*` | `border-line` | bordas |
| `bg-gray-50/100` | `bg-surface2` | fundo inset claro |
| `bg-gray-200+` | `bg-line` | trilhos/divisores |
| `bg-white` | `bg-surface` | cards |
| `text-white` | `text-surface` | texto sobre fill de marca |
| `bg-black/NN` (overlay modal) | `bg-ink/NN` | overlay que flipa junto |
| `shadow-black/NN` | `shadow-ink/NN` | sombra temática |
| `text-red-*` / `border-red-*` | `text-brand` / `border-brand` (erro: `text-alert2`) | semântica de marca/erro |
| `bg-blue-100 text-blue-700 border-blue-300` (badge PM) | `bg-pm/15 text-pmInk border-pmInk/40` | PM é ciano no sistema |
| `text-green-*` | `text-ok` | sucesso |
| `text-purple-*` | `text-pmInk` | místico = família PM |

**Exceção consciente (NÃO migrar):** as cores de linhagem do Arcanista em `ClassAbilitiesManager.tsx` (`LINEAGE_POPOVER`, `ARCANE_LINEAGES.accent/ring` — amber/emerald/red) são identidade das linhagens; ficam. Conferir contraste no escuro durante o walkthrough.

- [ ] **Step 3: Verificar**

Run: `npx tsc --noEmit && npx vitest run src`
Expected: 0 erros; suíte completa verde (164 = 155 + 3 tema + 6 cards).

Manual: wizard de criação inteiro no tema ESCURO — nenhum texto ilegível, nenhum card branco gritando; admin idem.

- [ ] **Step 4: Commit**

```bash
git add src/components/admin/AdminPanel.tsx src/components/character-sheet/CharacterSheet.tsx src/components/character-sheet/ClassAbilitiesManager.tsx src/components/character-sheet/DevotionSelection.tsx
git commit -m "refactor(tema): cores hardcoded migradas para tokens (compatibilidade dark)"
```

---

### Task 8: Verificação final + walkthrough

**Files:** nenhum (verificação) — exceto o plano, se ainda não commitado.

- [ ] **Step 1: Gates automáticos**

Run: `npx vitest run src && npx tsc --noEmit && npm run build`
Expected: suíte completa verde · tsc 0 · build com TODAS as rotas: `/`, `/personagens`, `/personagens/criar`, `/regras`, `/regras/racas`, `/regras/classes`, `/forja`, `/forja/criar`, `/forja/minha`, `/login`, `/mesas`, `/mesas/[id]`, `/admin`.

- [ ] **Step 2: Walkthrough manual (nos DOIS temas)**

1. `/` → hero escuro sempre; corpo flipa com o toggle; CTAs navegam.
2. Navbar: 3 dropdowns + menu de usuário (logado) + Entrar (deslogado); Escape/clique-fora; F5 mantém o tema; mobile.
3. `/personagens/criar` → wizard completo de um personagem (Guerreiro): salvar funciona.
4. `/personagens` → personagem aparece; deslogado redireciona.
5. `/regras` + carrosséis → 14 classes presentes, chips de raça corretos.
6. `/forja*` → placeholders.
7. `/mesas` → intacta (presença/convite), agora com navbar.

- [ ] **Step 3: Commit do plano**

```bash
git add docs/superpowers/plans/2026-06-11-landing-nav-tema.md
git commit -m "docs(plan): plano da landing, navegacao e tema do T20 Tracker"
```

---

## Self-Review

- **Cobertura do spec:** tema/toggle/bootstrap (T1) · navbar+sessão+mobile (T2) · landing+mover builder (T3) · biblioteca funcional+redirect (T4) · hub+carrosséis raças/classes (T5) · Forja ×3 (T6) · higiene de cores (T7) · rebrand metadata (T1) · verificação+walkthrough (T8). Callback de login conferido: cai em `/`, comportamento correto sem mudança. ✓
- **Placeholders:** nenhum TBD; todo step de código tem o código; o "TODO" citado em catalogCards é literal de dado, tratado. ✓
- **Consistência de tipos:** `Theme`/`THEME_KEY`/`nextTheme` (T1) batem com o uso no ThemeToggle; `CatalogCard` (T5) bate com os consumos nas páginas; `SiteNav({ userEmail })` bate com o layout (T2); `Carousel({ children, count })` bate com as 2 páginas. `classes[0].classLevel`/`c.level` existem no schema (usados em useDerivedCharacter/API). ✓
