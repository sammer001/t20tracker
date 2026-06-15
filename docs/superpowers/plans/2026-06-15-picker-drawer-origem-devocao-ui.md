# Picker (drawer) + Redesign de Origem/Devoção — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir a camada de UI do motor de Grants — um picker de `pendingChoices` em drawer lateral e o redesign master-detail (sem rolagem de página) de Origem/Devoção — reusando 4 peças comuns, sem mudar nenhum contrato de dados.

**Architecture:** Peças puras testáveis em `.ts` (vitest) + componentes apresentacionais finos em `.tsx`. O picker lê `useDerivedCharacter().pendingChoices`, filtra os que têm `query` e não são reivindicados por telas dedicadas, resolve a pool via `resolveEntityQuery`, e grava com a ação de store já existente `resolveChoice`. Origem/Devoção passam a usar `SelectionStepLayout` (viewport travado + barra de ação fixa) + `ChoiceList` (lista buscável) + `OptionCard` (sub-escolha com estado/razão).

**Tech Stack:** Next.js 14, TypeScript, React, Zustand, Tailwind (tema `canvas/ink/brand/pmInk`), framer-motion, vitest (`environment: "node"`).

---

## Convenção de testes deste projeto (LEIA ANTES DE COMEÇAR)

- O runner é **vitest**, `environment: "node"`, e o `include` é **`src/**/*.test.ts`** (NÃO `.test.tsx`). **Não existe** `@testing-library/react`/jsdom e **não há** testes de componente no projeto.
- Portanto: **toda lógica testável vai em módulos `.ts` puros** (Tasks 1–3), com testes vitest reais (TDD). Os componentes `.tsx` (Tasks 4–10) são finos e verificados por **`npx tsc --noEmit`** (deve ficar 0 erros — é a baseline do projeto) + um **smoke manual** descrito em cada task. NÃO adicione RTL/jsdom (fora de escopo, contraria o padrão do projeto).
- `npm` precisa de `--legacy-peer-deps` se você instalar algo (você não deve precisar instalar nada — framer-motion já existe; embla NÃO é usado).
- **Commits:** use SOMENTE `git add <caminho-exato>` dos arquivos que a task toca. NUNCA `git add -A`/`git add .`.

## Estrutura de arquivos

| Arquivo | Responsabilidade | Task |
|---|---|---|
| `src/lib/engine/claimedChoices.ts` | `isClaimedChoice` + `shouldPickerHandle` (anti-double-render) | 1 |
| `src/lib/engine/claimedChoices.test.ts` | testes do filtro | 1 |
| `src/lib/ui/choiceSearch.ts` | `normalizeText` + `filterItems` (busca acento/caixa-insensível) | 2 |
| `src/lib/ui/choiceSearch.test.ts` | testes da busca | 2 |
| `src/lib/ui/pickerOptions.ts` | `OptionVM`/`OptionState` + `buildPickerOptions` (PendingChoice → view-models) | 3 |
| `src/lib/ui/pickerOptions.test.ts` | testes do builder | 3 |
| `src/components/ui/OptionCard.tsx` | card de sub-escolha (estados) | 4 |
| `src/components/ui/ChoiceList.tsx` | lista buscável single-select (master) | 5 |
| `src/components/ui/SelectionDrawer.tsx` | casca do overlay drawer | 6 |
| `src/components/character-sheet/SelectionStepLayout.tsx` | casca de passo viewport + barra fixa | 7 |
| `src/components/character-sheet/PendingChoicesDrawer.tsx` | wiring do picker | 8 |
| `src/components/character-sheet/OriginSelection.tsx` (modificar) | refatorar p/ peças comuns | 9 |
| `src/components/character-sheet/DevotionSelection.tsx` (modificar) | refatorar p/ peças comuns | 10 |
| `src/components/character-sheet/CharacterSheet.tsx` (modificar) | montar `<PendingChoicesDrawer/>` | 8 |

**Parte 1 (Tasks 1–8):** primitivas + picker funcionando. **Parte 2 (Tasks 9–11):** redesign de Origem/Devoção. Cada parte é entregável de forma independente.

---

### Task 1: `isClaimedChoice` / `shouldPickerHandle` (puro + TDD)

**Files:**
- Create: `src/lib/engine/claimedChoices.ts`
- Test: `src/lib/engine/claimedChoices.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

```ts
// src/lib/engine/claimedChoices.test.ts
import { describe, it, expect } from "vitest";
import { isClaimedChoice, shouldPickerHandle } from "./claimedChoices";
import type { PendingChoice } from "../../types/grants";

function choice(over: Partial<PendingChoice>): PendingChoice {
  return { choiceId: "x", pick: 1, remaining: 1, options: [], ...over };
}

describe("isClaimedChoice", () => {
  it("reivindica o sufixo :beneficios (tela de Origem)", () => {
    expect(isClaimedChoice("campones:beneficios")).toBe(true);
  });
  it("não reivindica choiceId de pool genérica", () => {
    expect(isClaimedChoice("batedor:arma")).toBe(false);
  });
});

describe("shouldPickerHandle", () => {
  it("aceita choice com query e não-reivindicado", () => {
    expect(shouldPickerHandle(choice({ choiceId: "batedor:arma", query: { entity: "item", weaponCategory: "marcial" } }))).toBe(true);
  });
  it("rejeita choice sem query (resolvido inline)", () => {
    expect(shouldPickerHandle(choice({ choiceId: "ladino-pericia" }))).toBe(false);
  });
  it("rejeita choice com query mas reivindicado por tela dedicada", () => {
    expect(shouldPickerHandle(choice({ choiceId: "x:beneficios", query: { entity: "item" } }))).toBe(false);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/engine/claimedChoices.test.ts`
Expected: FAIL — "Cannot find module './claimedChoices'".

- [ ] **Step 3: Implementar**

```ts
// src/lib/engine/claimedChoices.ts
// ============================================================
// Anti-double-render: quais pendingChoices o picker genérico NÃO toca.
// ============================================================
// Telas dedicadas (Origem) resolvem certos choiceIds por conta própria.
// Além disso, TODA escolha resolvida inline hoje (benefícios de Origem,
// escolha de escolas de classe) usa `options` ESTÁTICAS — `query` é o
// marcador das pools dinâmicas que NÃO têm UI dedicada. Por isso o picker
// só assume choices com `query` e fora da denylist.
import type { PendingChoice } from "../../types/grants";

export const CLAIMED_CHOICE_SUFFIXES = [":beneficios"] as const;

export function isClaimedChoice(choiceId: string): boolean {
  return CLAIMED_CHOICE_SUFFIXES.some((suf) => choiceId.endsWith(suf));
}

export function shouldPickerHandle(choice: PendingChoice): boolean {
  return choice.query != null && !isClaimedChoice(choice.choiceId);
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/engine/claimedChoices.test.ts`
Expected: PASS (5 testes).

- [ ] **Step 5: Commit**

```bash
git add src/lib/engine/claimedChoices.ts src/lib/engine/claimedChoices.test.ts
git commit -m "feat(ui): filtro anti-double-render do picker (isClaimedChoice/shouldPickerHandle)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 2: busca da lista (`choiceSearch`, puro + TDD)

**Files:**
- Create: `src/lib/ui/choiceSearch.ts`
- Test: `src/lib/ui/choiceSearch.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

```ts
// src/lib/ui/choiceSearch.test.ts
import { describe, it, expect } from "vitest";
import { normalizeText, filterItems } from "./choiceSearch";

const items = [
  { id: "a", title: "Acólito", subtitle: "Cresceu num templo" },
  { id: "b", title: "Batedor", subtitle: "Vivia nas matas" },
  { id: "c", title: "Camponês", subtitle: "Trabalhou a terra" },
];

describe("normalizeText", () => {
  it("remove acentos e baixa a caixa", () => {
    expect(normalizeText("Acólito")).toBe("acolito");
    expect(normalizeText("CAMPONÊS")).toBe("campones");
  });
});

describe("filterItems", () => {
  it("query vazia devolve tudo", () => {
    expect(filterItems(items, "")).toHaveLength(3);
  });
  it("casa por título sem acento/caixa", () => {
    expect(filterItems(items, "acol").map((i) => i.id)).toEqual(["a"]);
  });
  it("casa também pelo subtítulo", () => {
    expect(filterItems(items, "matas").map((i) => i.id)).toEqual(["b"]);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/ui/choiceSearch.test.ts`
Expected: FAIL — módulo inexistente.

- [ ] **Step 3: Implementar**

```ts
// src/lib/ui/choiceSearch.ts
// Busca acento/caixa-insensível compartilhada (ChoiceList + pool do picker).
export function normalizeText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

export function matchesQuery(haystack: string, query: string): boolean {
  const q = normalizeText(query);
  return q === "" ? true : normalizeText(haystack).includes(q);
}

export function filterItems<T extends { title: string; subtitle?: string }>(
  items: T[],
  query: string
): T[] {
  const q = normalizeText(query);
  if (q === "") return items;
  return items.filter(
    (it) =>
      normalizeText(it.title).includes(q) ||
      (it.subtitle ? normalizeText(it.subtitle).includes(q) : false)
  );
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/ui/choiceSearch.test.ts`
Expected: PASS (4 testes).

- [ ] **Step 5: Commit**

```bash
git add src/lib/ui/choiceSearch.ts src/lib/ui/choiceSearch.test.ts
git commit -m "feat(ui): busca de lista acento/caixa-insensível (choiceSearch)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 3: `buildPickerOptions` (puro + TDD)

**Files:**
- Create: `src/lib/ui/pickerOptions.ts`
- Test: `src/lib/ui/pickerOptions.test.ts`

Contexto de tipos já existentes (não recriar):
- `resolveEntityQuery(query, catalogs)` e `QueryCatalogs` em `src/lib/engine/queryResolver.ts` (catalogs = `{ items: Record<string, ExtendedItemDef>; powers?: Power[] }`).
- `Grant` e `PendingChoice` em `src/types/grants.ts`.
- `Power` (`{ id; name; description; category }`) em `src/types/powers.ts`.

- [ ] **Step 1: Escrever o teste que falha**

```ts
// src/lib/ui/pickerOptions.test.ts
import { describe, it, expect } from "vitest";
import { buildPickerOptions } from "./pickerOptions";
import type { QueryCatalogs } from "../engine/queryResolver";
import type { PendingChoice } from "../../types/grants";

const catalogs: QueryCatalogs = {
  items: {
    "Espada Longa": { name: "Espada Longa", category: "weapon", equipSlot: "mainHand", weaponCategory: "marcial", weight: 1.5, price: "70 TO" } as never,
    "Maça": { name: "Maça", category: "weapon", equipSlot: "mainHand", weaponCategory: "simples", weight: 2.5, price: "35 TO" } as never,
  },
  powers: [{ id: "pa", name: "Patrono", description: "um contato", category: "destiny", prerequisites: [], grants: [] }],
};

function choice(over: Partial<PendingChoice>): PendingChoice {
  return { choiceId: "c", pick: 1, remaining: 1, options: [], ...over };
}

describe("buildPickerOptions", () => {
  it("resolve pool dinâmica (query item) com nomes do catálogo", () => {
    const vms = buildPickerOptions(choice({ query: { entity: "item", weaponCategory: "marcial" } }), catalogs, []);
    expect(vms).toHaveLength(1);
    expect(vms[0]).toMatchObject({ id: "Espada Longa", title: "Espada Longa", state: "available", typeTag: { tone: "item" } });
  });

  it("mapeia options estáticas de perícia", () => {
    const vms = buildPickerOptions(choice({ options: [{ type: "skill", skill: "Furtividade" }] }), catalogs, []);
    expect(vms[0]).toMatchObject({ id: "Furtividade", title: "Furtividade", typeTag: { tone: "skill" } });
  });

  it("ao atingir o pick, não-selecionados ficam lockedLimit com motivo", () => {
    const vms = buildPickerOptions(
      choice({ pick: 1, options: [{ type: "skill", skill: "Furtividade" }, { type: "skill", skill: "Sobrevivência" }] }),
      catalogs,
      ["Furtividade"]
    );
    const surv = vms.find((v) => v.id === "Sobrevivência")!;
    expect(surv.state).toBe("lockedLimit");
    expect(surv.reason).toContain("limite");
    expect(vms.find((v) => v.id === "Furtividade")!.state).toBe("selected");
  });

  it("collidingSkills viram alreadyOwned anexados", () => {
    const vms = buildPickerOptions(
      choice({ options: [{ type: "skill", skill: "Furtividade" }], collidingSkills: ["Adestramento"] }),
      catalogs,
      []
    );
    const adv = vms.find((v) => v.id === "Adestramento")!;
    expect(adv.state).toBe("alreadyOwned");
    expect(adv.reason).toBe("já treinada");
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/ui/pickerOptions.test.ts`
Expected: FAIL — módulo inexistente.

- [ ] **Step 3: Implementar**

```ts
// src/lib/ui/pickerOptions.ts
// ============================================================
// PendingChoice → view-models (OptionVM) que o OptionCard renderiza.
// Puro: recebe os catálogos por parâmetro (testável sem React).
// ============================================================
import type { Grant, PendingChoice } from "../../types/grants";
import { resolveEntityQuery, type QueryCatalogs } from "../engine/queryResolver";

export type OptionState = "selected" | "available" | "lockedLimit" | "alreadyOwned";

export interface OptionVM {
  id: string;
  title: string;
  description?: string;
  typeTag?: { label: string; tone: "skill" | "power" | "item" };
  state: OptionState;
  reason?: string;
  /** Grant a gravar quando selecionado (presente para options do picker). */
  grant?: Grant;
}

function grantKey(g: Grant): string {
  if (g.type === "item") return g.itemId;
  if (g.type === "ability") return g.abilityId;
  if (g.type === "skill") return g.skill;
  return g.type;
}

function grantView(
  g: Grant,
  catalogs: QueryCatalogs
): Pick<OptionVM, "id" | "title" | "description" | "typeTag"> {
  switch (g.type) {
    case "item": {
      const def = catalogs.items[g.itemId];
      return { id: g.itemId, title: def?.name ?? g.itemId, typeTag: { label: "Item", tone: "item" } };
    }
    case "ability": {
      const p = catalogs.powers?.find((pw) => pw.id === g.abilityId);
      return { id: g.abilityId, title: p?.name ?? g.abilityId, description: p?.description, typeTag: { label: "Poder", tone: "power" } };
    }
    case "skill":
      return { id: g.skill, title: g.skill, typeTag: { label: "Perícia", tone: "skill" } };
    default:
      return { id: grantKey(g), title: grantKey(g) };
  }
}

export function buildPickerOptions(
  choice: PendingChoice,
  catalogs: QueryCatalogs,
  selectedIds: string[]
): OptionVM[] {
  const rawGrants: Grant[] = choice.query
    ? resolveEntityQuery(choice.query, catalogs)
    : choice.options;
  const atLimit = selectedIds.length >= choice.pick;

  const main: OptionVM[] = rawGrants.map((g) => {
    const view = grantView(g, catalogs);
    const selected = selectedIds.includes(view.id);
    const state: OptionState = selected ? "selected" : atLimit ? "lockedLimit" : "available";
    return {
      ...view,
      grant: g,
      state,
      reason: state === "lockedLimit" ? `limite ${choice.pick}/${choice.pick} atingido` : undefined,
    };
  });

  const colliding: OptionVM[] = (choice.collidingSkills ?? []).map((skill) => ({
    id: skill,
    title: skill,
    typeTag: { label: "Perícia", tone: "skill" as const },
    state: "alreadyOwned" as const,
    reason: "já treinada",
    grant: { type: "skill", skill },
  }));

  return [...main, ...colliding];
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/ui/pickerOptions.test.ts`
Expected: PASS (4 testes).

- [ ] **Step 5: Commit**

```bash
git add src/lib/ui/pickerOptions.ts src/lib/ui/pickerOptions.test.ts
git commit -m "feat(ui): buildPickerOptions — PendingChoice → OptionVM (query/estático/colisão)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 4: `OptionCard.tsx` (apresentacional)

**Files:**
- Create: `src/components/ui/OptionCard.tsx`

- [ ] **Step 1: Implementar o componente**

```tsx
// src/components/ui/OptionCard.tsx
"use client";

import type { OptionVM } from "../../lib/ui/pickerOptions";

const TONE_CLS: Record<NonNullable<OptionVM["typeTag"]>["tone"], string> = {
  skill: "text-pmInk border-pmInk",
  power: "text-ok border-ok",
  item: "text-inkSoft border-line",
};

// Card de sub-escolha com estado + razão explícita. Selecionável só em
// 'selected'/'available'; 'lockedLimit'/'alreadyOwned' ficam inertes com motivo.
export function OptionCard({ vm, onClick }: { vm: OptionVM; onClick?: () => void }) {
  const disabled = vm.state === "lockedLimit" || vm.state === "alreadyOwned";
  const selected = vm.state === "selected";

  const containerCls = selected
    ? "bg-surface2 border-pmInk shadow-[0_0_0_1px_#6b5fd430] cursor-pointer"
    : disabled
    ? "bg-canvas border-line opacity-60 cursor-not-allowed"
    : "bg-canvas border-line hover:border-brand hover:bg-surface cursor-pointer";

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-disabled={disabled}
      disabled={disabled}
      onClick={() => !disabled && onClick?.()}
      className={`w-full text-left rounded-xl border px-4 py-3 transition-all duration-150 ${containerCls}`}
    >
      <div className="flex items-center gap-2 flex-wrap">
        <span className={`text-sm leading-none shrink-0 ${selected ? "text-pmInk" : "text-inkSoft"}`}>
          {selected ? "✓" : disabled ? "⊘" : "○"}
        </span>
        <span className={`text-sm font-serif font-semibold ${selected ? "text-pmInk" : disabled ? "text-inkSoft" : "text-ink"}`}>
          {vm.title}
        </span>
        {vm.typeTag && (
          <span className={`text-[8px] font-sans uppercase tracking-wider px-1.5 py-0.5 rounded border ml-auto ${TONE_CLS[vm.typeTag.tone]}`}>
            {vm.typeTag.label}
          </span>
        )}
      </div>
      {vm.description && (
        <p className={`text-[10px] font-sans leading-snug mt-1 ${selected ? "text-pmInk" : "text-inkSoft"}`}>
          {vm.description}
        </p>
      )}
      {vm.reason && (
        <span className="inline-block text-[9px] font-sans text-pv mt-1.5 bg-surface2 rounded px-1.5 py-0.5">
          {vm.reason}
        </span>
      )}
    </button>
  );
}
```

- [ ] **Step 2: Verificar tipos**

Run: `npx tsc --noEmit`
Expected: 0 erros.

- [ ] **Step 3: Commit**

```bash
git add src/components/ui/OptionCard.tsx
git commit -m "feat(ui): OptionCard — sub-escolha com estados (selected/available/locked/owned)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 5: `ChoiceList.tsx` (apresentacional, lista buscável)

**Files:**
- Create: `src/components/ui/ChoiceList.tsx`

- [ ] **Step 1: Implementar o componente**

```tsx
// src/components/ui/ChoiceList.tsx
"use client";

import { useState } from "react";
import { filterItems } from "../../lib/ui/choiceSearch";

export interface ChoiceListItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
}

// Lista buscável single-select (o "master" de Origem/Devoção).
export function ChoiceList({
  items,
  selectedId,
  onSelect,
  searchPlaceholder = "buscar…",
  emptyHint = "Nenhum resultado.",
}: {
  items: ChoiceListItem[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
  searchPlaceholder?: string;
  emptyHint?: string;
}) {
  const [query, setQuery] = useState("");
  const filtered = filterItems(items, query);

  return (
    <div className="flex flex-col min-h-0 h-full">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={searchPlaceholder}
        aria-label={searchPlaceholder}
        className="w-full bg-surface border border-line text-ink placeholder-inkSoft rounded-lg px-3 py-2 text-sm font-sans focus:border-brand focus:outline-none transition-colors mb-2 shrink-0"
      />
      <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
        {filtered.map((it) => {
          const isSel = selectedId === it.id;
          return (
            <button
              key={it.id}
              type="button"
              aria-pressed={isSel}
              onClick={() => onSelect(it.id)}
              className={`w-full text-left rounded-xl border px-4 py-3 transition-all duration-150 ${
                isSel
                  ? "bg-canvas border-brand shadow-[0_0_0_1px_#d4a85330]"
                  : "bg-canvas border-line hover:border-brand/50 hover:bg-surface"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-serif font-semibold ${isSel ? "text-brand" : "text-ink"}`}>
                  {it.title}
                </span>
                {isSel && <span className="text-brand text-sm leading-none">✓</span>}
              </div>
              {it.subtitle && (
                <p className="text-[10px] font-sans text-inkSoft mt-0.5 leading-snug line-clamp-2">
                  {it.subtitle}
                </p>
              )}
            </button>
          );
        })}
        {filtered.length === 0 && (
          <p className="text-[11px] font-sans text-inkSoft italic px-1 py-2">{emptyHint}</p>
        )}
      </div>
      <p className="text-[10px] font-sans text-inkSoft text-center pt-1.5 shrink-0">
        {filtered.length} {filtered.length === 1 ? "resultado" : "resultados"}
      </p>
    </div>
  );
}
```

- [ ] **Step 2: Verificar tipos**

Run: `npx tsc --noEmit`
Expected: 0 erros.

- [ ] **Step 3: Commit**

```bash
git add src/components/ui/ChoiceList.tsx
git commit -m "feat(ui): ChoiceList — lista buscável single-select

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 6: `SelectionDrawer.tsx` (casca do overlay)

**Files:**
- Create: `src/components/ui/SelectionDrawer.tsx`

Segue a convenção do projeto (`ConfirmDialog` em CharacterSheet.tsx e `SpellDetailPopover`): `fixed inset-0` sem portal, framer-motion, Esc + clique no backdrop fecham, `useReducedMotion` desliga o slide, `role="dialog"`/`aria-modal`, foco move pro painel ao abrir.

- [ ] **Step 1: Implementar o componente**

```tsx
// src/components/ui/SelectionDrawer.tsx
"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

// Drawer lateral (direita). Backdrop escurece o fundo (que continua visível).
export function SelectionDrawer({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);

  // Esc fecha; foco entra no painel ao abrir.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    panelRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex justify-end bg-ink/50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0.12 : 0.2 }}
          onClick={onClose}
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={(e) => e.stopPropagation()}
            initial={reduce ? { opacity: 0 } : { x: "100%" }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: "100%" }}
            transition={{ type: reduce ? "tween" : "spring", duration: reduce ? 0.12 : undefined, stiffness: 320, damping: 34 }}
            className="h-full w-full max-w-md bg-canvas border-l border-brand shadow-2xl flex flex-col outline-none"
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-line shrink-0">
              <h2 className="text-base font-serif font-bold text-brand">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="text-inkSoft hover:text-brand text-lg leading-none w-7 h-7 flex items-center justify-center rounded-lg hover:bg-surface transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
            {footer && <div className="border-t border-line bg-surface px-5 py-3 shrink-0">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
```

- [ ] **Step 2: Verificar tipos**

Run: `npx tsc --noEmit`
Expected: 0 erros.

- [ ] **Step 3: Commit**

```bash
git add src/components/ui/SelectionDrawer.tsx
git commit -m "feat(ui): SelectionDrawer — overlay drawer (Esc/backdrop/reduced-motion/a11y)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 7: `SelectionStepLayout.tsx` (casca de passo + barra fixa)

**Files:**
- Create: `src/components/character-sheet/SelectionStepLayout.tsx`

- [ ] **Step 1: Implementar o componente**

```tsx
// src/components/character-sheet/SelectionStepLayout.tsx
"use client";

// Casca de passo de tela cheia, viewport-bounded (a PÁGINA não rola):
// header → grid [lista │ detalhe] com rolagem interna → barra de ação fixa.
export function SelectionStepLayout({
  stageLabel,
  title,
  characterSummary,
  counter,
  list,
  detail,
  confirm,
}: {
  stageLabel?: string;
  title: string;
  characterSummary?: string;
  counter?: React.ReactNode;
  list: React.ReactNode;
  detail: React.ReactNode;
  confirm: { label: string; disabled: boolean; onConfirm: () => void; helper?: string };
}) {
  return (
    <div className="h-screen bg-canvas text-ink font-serif flex flex-col overflow-hidden">
      <div className="text-center pt-8 pb-4 px-4 shrink-0">
        {stageLabel && (
          <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-1">{stageLabel}</p>
        )}
        <h2 className="text-3xl font-bold text-brand">{title}</h2>
        {characterSummary && <p className="text-inkSoft font-sans text-sm mt-1">{characterSummary}</p>}
      </div>

      <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6">
        <div className="min-h-0 overflow-hidden flex flex-col">{list}</div>
        <div className="min-h-0 overflow-y-auto pb-4">{detail}</div>
      </div>

      <div className="shrink-0 border-t border-line bg-surface">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-4">
          {counter && <div className="shrink-0">{counter}</div>}
          <div className="flex-1 text-right">
            {confirm.disabled && confirm.helper && (
              <span className="text-xs font-sans text-inkSoft mr-3">{confirm.helper}</span>
            )}
          </div>
          <button
            type="button"
            onClick={confirm.onConfirm}
            disabled={confirm.disabled}
            className="py-3 px-8 bg-brand text-surface font-bold rounded-xl font-serif text-base tracking-wide transition-all disabled:opacity-35 disabled:cursor-not-allowed hover:bg-brandDark active:scale-[0.99] shrink-0"
          >
            {confirm.label}
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verificar tipos**

Run: `npx tsc --noEmit`
Expected: 0 erros.

- [ ] **Step 3: Commit**

```bash
git add src/components/character-sheet/SelectionStepLayout.tsx
git commit -m "feat(ui): SelectionStepLayout — passo viewport-bounded + barra de ação fixa

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 8: `PendingChoicesDrawer.tsx` + montagem na ficha

**Files:**
- Create: `src/components/character-sheet/PendingChoicesDrawer.tsx`
- Modify: `src/components/character-sheet/CharacterSheet.tsx` (2 pontos de montagem)

- [ ] **Step 1: Implementar o componente**

```tsx
// src/components/character-sheet/PendingChoicesDrawer.tsx
"use client";

import { useMemo, useState } from "react";
import { useCharacterStore } from "../../store/character-store";
import { useDerivedCharacter } from "../../lib/engine/character";
import { CREATION_ITEMS } from "../../lib/constants/items";
import { GENERAL_POWERS } from "../../lib/data/powers/general";
import type { QueryCatalogs } from "../../lib/engine/queryResolver";
import { shouldPickerHandle } from "../../lib/engine/claimedChoices";
import { buildPickerOptions } from "../../lib/ui/pickerOptions";
import { matchesQuery } from "../../lib/ui/choiceSearch";
import { SelectionDrawer } from "../ui/SelectionDrawer";
import { OptionCard } from "../ui/OptionCard";
import type { Grant } from "../../types/grants";

// Catálogos para resolver pools dinâmicas. CREATION_ITEMS é compatível com
// ExtendedItemDef (category/equipSlot/tags estendidos na Task 2.1).
const CATALOGS: QueryCatalogs = { items: CREATION_ITEMS as never, powers: GENERAL_POWERS };

export function PendingChoicesDrawer() {
  const derived = useDerivedCharacter();
  const resolveChoice = useCharacterStore((s) => s.resolveChoice);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  // Seleção local em construção, por choiceId (ids já escolhidos nesta sessão).
  const [draft, setDraft] = useState<Record<string, string[]>>({});

  // Pendências que o picker assume (têm query e não são reivindicadas).
  const pending = useMemo(
    () => (derived?.pendingChoices ?? []).filter(shouldPickerHandle),
    [derived]
  );

  // A "atual" é a primeira pendência ainda não resolvida.
  const current = pending[0] ?? null;

  if (!current) {
    // Sem pendências do picker: nada de gatilho.
    return null;
  }

  const selectedIds = draft[current.choiceId] ?? [];
  const allVms = buildPickerOptions(current, CATALOGS, selectedIds);
  const vms = allVms.filter((v) => matchesQuery(v.title, query));
  const complete = selectedIds.length === current.pick;

  function toggle(id: string) {
    setDraft((d) => {
      const cur = d[current!.choiceId] ?? [];
      if (cur.includes(id)) return { ...d, [current!.choiceId]: cur.filter((x) => x !== id) };
      if (cur.length >= current!.pick) return d; // no limite
      return { ...d, [current!.choiceId]: [...cur, id] };
    });
  }

  function confirm() {
    const grants: Grant[] = (draft[current!.choiceId] ?? [])
      .map((id) => allVms.find((v) => v.id === id)?.grant)
      .filter((g): g is Grant => !!g);
    resolveChoice(current!.choiceId, grants);
    setDraft((d) => {
      const next = { ...d };
      delete next[current!.choiceId];
      return next;
    });
    setQuery("");
    setOpen(false);
  }

  const title = `Escolha ${current.pick === 1 ? "1 opção" : `${current.pick} opções`}`;

  return (
    <>
      {/* Gatilho flutuante — aparece quando há pendência do picker. */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-xl border border-brand bg-surface/95 backdrop-blur px-4 py-2.5 text-sm font-sans font-semibold text-brand shadow-lg transition-colors hover:bg-surface2"
      >
        <span aria-hidden>◈</span>
        {pending.length} escolha{pending.length !== 1 ? "s" : ""} pendente{pending.length !== 1 ? "s" : ""}
      </button>

      <SelectionDrawer
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        footer={
          <button
            type="button"
            onClick={confirm}
            disabled={!complete}
            className="w-full py-2.5 bg-brand text-surface font-bold rounded-xl font-serif text-sm tracking-wide transition-all disabled:opacity-35 disabled:cursor-not-allowed hover:bg-brandDark"
          >
            {complete ? "Confirmar" : `Faltam ${current.pick - selectedIds.length}`}
          </button>
        }
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="buscar…"
          aria-label="buscar opção"
          className="w-full bg-surface border border-line text-ink placeholder-inkSoft rounded-lg px-3 py-2 text-sm font-sans focus:border-brand focus:outline-none mb-3"
        />
        <div className="space-y-2">
          {vms.map((vm) => (
            <OptionCard key={vm.id} vm={vm} onClick={() => toggle(vm.id)} />
          ))}
          {vms.length === 0 && (
            <p className="text-[11px] font-sans text-inkSoft italic px-1 py-2">Nenhuma opção.</p>
          )}
        </div>
      </SelectionDrawer>
    </>
  );
}
```

> Nota: `useDerivedCharacter` já assina as fatias da store de que depende, então `pending` recalcula quando `resolvedChoices` muda — não é preciso assinar `resolvedChoices` diretamente aqui.

- [ ] **Step 2: Montar na ficha — wizard**

Em `src/components/character-sheet/CharacterSheet.tsx`, adicionar o import no topo (junto aos demais de `./`):

```tsx
import { PendingChoicesDrawer } from "./PendingChoicesDrawer";
```

No bloco do wizard (`if (phase === "wizard" && character)`), dentro do `<div className="relative min-h-screen overflow-x-hidden bg-canvas">`, logo após o `<AnimatePresence>…</AnimatePresence>` e antes do `<ConfirmDialog … />`, inserir:

```tsx
        <PendingChoicesDrawer />
```

- [ ] **Step 3: Montar na ficha — ficha final**

No `return` da ficha completa, dentro do `<div className="min-h-screen bg-canvas text-ink font-serif">`, logo após o fechamento do `</main>` e antes do fechamento desse `</div>`, inserir:

```tsx
      <PendingChoicesDrawer />
```

- [ ] **Step 4: Verificar tipos e build**

Run: `npx tsc --noEmit`
Expected: 0 erros.

Run: `npx vitest run`
Expected: todos os testes passam (incl. as 13 novas asserções das Tasks 1–3).

- [ ] **Step 5: Smoke manual**

Run: `npm run dev` e abra a criação. Verifique: se houver origem/habilidade que gere uma escolha com `query` (pool de arma/poder), o botão "N escolhas pendentes" aparece; abrir → buscar → selecionar até o `pick` → Confirmar fecha o drawer e a pendência some. Esc e clique no backdrop fecham. (Se nenhuma pool dinâmica estiver ativa nos dados atuais, confirme ao menos que `PendingChoicesDrawer` retorna `null` e não quebra a tela.)

- [ ] **Step 6: Commit**

```bash
git add src/components/character-sheet/PendingChoicesDrawer.tsx src/components/character-sheet/CharacterSheet.tsx
git commit -m "feat(ui): PendingChoicesDrawer — picker de pendingChoices em drawer + montagem na ficha

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 9: Refatorar `OriginSelection.tsx` para as peças comuns

**Files:**
- Modify: `src/components/character-sheet/OriginSelection.tsx` (reescrita do componente principal; lógica de domínio preservada)

Comportamento que NÃO muda: `setOrigin`, `toggleOriginBenefit`, gravação em `resolvedChoices['${origin}:beneficios']`, trava `allTrainedSkills` (perícia já treinada não pode ser reescolhida), limite `MAX_BENEFITS = 2`, `onConfirm` quando completo.

- [ ] **Step 1: Substituir o conteúdo do arquivo**

Reescreva `src/components/character-sheet/OriginSelection.tsx` inteiro por:

```tsx
"use client";

import { useCharacterStore, useAllTrainedSkills } from "../../store/character-store";
import { ORIGINS, ORIGIN_BY_ID } from "../../lib/constants/origins";
import { SKILL_BY_NAME, ATTR_ABBR } from "../../lib/constants/skills";
import { SelectionStepLayout } from "./SelectionStepLayout";
import { ChoiceList, type ChoiceListItem } from "../ui/ChoiceList";
import { OptionCard } from "../ui/OptionCard";
import type { OptionVM } from "../../lib/ui/pickerOptions";

const MAX_BENEFITS = 2;

interface OriginSelectionProps {
  onConfirm: () => void;
}

export function OriginSelection({ onConfirm }: OriginSelectionProps) {
  const character = useCharacterStore((s) => s.character);
  const origin = useCharacterStore((s) => s.origin);
  const resolvedChoices = useCharacterStore((s) => s.resolvedChoices);
  const setOrigin = useCharacterStore((s) => s.setOrigin);
  const toggleOriginBenefit = useCharacterStore((s) => s.toggleOriginBenefit);

  const allTrainedSkills = useAllTrainedSkills();

  const selectedGrants = origin ? resolvedChoices[`${origin}:beneficios`] ?? [] : [];
  const selectedOrigin = origin ? ORIGIN_BY_ID[origin] : null;
  const benefitCount = selectedGrants.length;
  const isComplete = !!origin && benefitCount === MAX_BENEFITS;

  const items: ChoiceListItem[] = ORIGINS.map((o) => ({
    id: o.id,
    title: o.name,
    subtitle: `${o.description.split(".")[0]}.`,
  }));

  // Mapeia um benefício da origem para o view-model do OptionCard.
  function benefitVm(benefit: (typeof ORIGINS)[number]["benefitOptions"][number]): OptionVM {
    const isSelected =
      benefit.type === "skill"
        ? selectedGrants.some((g) => g.type === "skill" && g.skill === benefit.name)
        : selectedGrants.some((g) => g.type === "ability" && g.abilityId === benefit.id);
    const alreadyTrained = benefit.type === "skill" && allTrainedSkills.includes(benefit.name);
    const atLimit = !isSelected && !alreadyTrained && benefitCount >= MAX_BENEFITS;
    const skillDef = benefit.type === "skill" ? SKILL_BY_NAME[benefit.name] : null;
    const tag =
      benefit.type === "skill"
        ? { label: `Perícia${skillDef ? ` · ${ATTR_ABBR[skillDef.attr]}` : ""}`, tone: "skill" as const }
        : { label: "Poder", tone: "power" as const };

    return {
      id: benefit.id,
      title: benefit.name,
      description: benefit.description,
      typeTag: tag,
      state: isSelected ? "selected" : alreadyTrained ? "alreadyOwned" : atLimit ? "lockedLimit" : "available",
      reason: alreadyTrained ? "já treinada" : atLimit ? `limite ${MAX_BENEFITS}/${MAX_BENEFITS} atingido` : undefined,
    };
  }

  const counter = (
    <div className="flex items-center gap-2">
      <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">Benefícios</span>
      <span className={`text-xl font-bold font-serif ${benefitCount === MAX_BENEFITS ? "text-ok" : "text-brand"}`}>
        {benefitCount}
      </span>
      <span className="text-inkSoft font-sans text-sm">/ {MAX_BENEFITS}</span>
    </div>
  );

  return (
    <SelectionStepLayout
      stageLabel="Criação · Etapa 5 de 6"
      title="Escolha sua Origem"
      characterSummary={
        character ? `${character.name} · ${character.race.name} · ${character.classes[0]?.class.name}` : undefined
      }
      counter={counter}
      confirm={{
        label: "Confirmar Origem →",
        disabled: !isComplete,
        onConfirm,
        helper: !origin
          ? "Selecione uma origem para continuar"
          : `Escolha mais ${MAX_BENEFITS - benefitCount} benefício${MAX_BENEFITS - benefitCount !== 1 ? "s" : ""}`,
      }}
      list={
        <ChoiceList
          items={items}
          selectedId={origin}
          onSelect={(id) => setOrigin(id)}
          searchPlaceholder="buscar origem…"
          emptyHint="Nenhuma origem encontrada."
        />
      }
      detail={
        selectedOrigin ? (
          <div className="space-y-5">
            <div className="bg-canvas border border-line rounded-xl p-5">
              <h3 className="text-xl font-bold text-brand mb-2">{selectedOrigin.name}</h3>
              <p className="text-sm font-sans text-inkSoft leading-relaxed mb-4">{selectedOrigin.description}</p>
              <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
                Itens Concedidos
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedOrigin.grantedItems.map((item) => (
                  <span key={item} className="text-[11px] font-sans bg-surface border border-line text-ink px-2.5 py-1 rounded-lg">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-3">
                Escolha {MAX_BENEFITS} Benefícios
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedOrigin.benefitOptions.map((benefit) => (
                  <OptionCard key={benefit.id} vm={benefitVm(benefit)} onClick={() => toggleOriginBenefit(benefit.id)} />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center rounded-xl border border-dashed border-line bg-canvas min-h-[320px]">
            <div className="text-center px-6">
              <p className="text-inkSoft font-serif text-4xl mb-3">◈</p>
              <p className="text-inkSoft font-sans text-sm italic">
                Selecione uma origem para ver seus detalhes e benefícios
              </p>
            </div>
          </div>
        )
      }
    />
  );
}
```

- [ ] **Step 2: Verificar tipos**

Run: `npx tsc --noEmit`
Expected: 0 erros. (Se `ORIGIN_BY_ID` ou os campos de benefício tiverem nomes diferentes do esperado, ajuste conforme `src/lib/constants/origins.ts` — os nomes usados aqui (`id`, `name`, `description`, `grantedItems`, `benefitOptions`, `benefit.type`, `benefit.name`, `benefit.id`, `benefit.description`) batem com o componente original.)

- [ ] **Step 3: Smoke manual**

`npm run dev` → passo de Origem: busca filtra a lista; selecionar origem mostra detalhe; escolher 2 benefícios habilita Confirmar; "já treinada" aparece com motivo e não é clicável; ao atingir 2, os demais ficam `lockedLimit`. A barra de Confirmar fica fixa no rodapé — sem rolar a página.

- [ ] **Step 4: Commit**

```bash
git add src/components/character-sheet/OriginSelection.tsx
git commit -m "refactor(origin): usar SelectionStepLayout + ChoiceList + OptionCard (busca, barra fixa, estados)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 10: Refatorar `DevotionSelection.tsx` para as peças comuns

**Files:**
- Modify: `src/components/character-sheet/DevotionSelection.tsx`

Preservar TODA a lógica de domínio e os subcomponentes auxiliares existentes (`GodDetail`, `EnergyChoice`, `HolySymbolBanner`, `BroadDetail`, `Tag`, `PlaceholderBlock`, `MechRow` se houver). Só o **componente principal** `DevotionSelection` muda: a lista de deuses passa a usar `ChoiceList`, os poderes concedidos passam a usar `OptionCard`, e tudo é embrulhado em `SelectionStepLayout` (Confirmar vai pra barra fixa). As devoções amplas (Paladino) e o botão "Limpar devoção" continuam no slot da lista, abaixo do `ChoiceList`.

- [ ] **Step 1: Trocar os imports do topo**

Adicionar abaixo dos imports existentes:

```tsx
import { SelectionStepLayout } from "./SelectionStepLayout";
import { ChoiceList, type ChoiceListItem } from "../ui/ChoiceList";
import { OptionCard } from "../ui/OptionCard";
import type { OptionVM } from "../../lib/ui/pickerOptions";
```

- [ ] **Step 2: Substituir o `return (...)` do componente principal**

No componente `DevotionSelection`, substituir TODO o `return ( <div className="min-h-screen …"> … </div> )` (do `return (` até o fechamento que precede o primeiro `// ─── Card de deus`) por:

```tsx
  const godItems: ChoiceListItem[] = gods.map((g) => ({
    id: g.id,
    title: g.nome,
    subtitle: g.dominio,
  }));

  // Poderes concedidos → view-models do OptionCard.
  function powerVm(pid: string): OptionVM | null {
    const power = GRANTED_POWER_BY_ID[pid];
    if (!power) return null;
    const isSelected = chosenPowers.includes(pid);
    const atLimit = !isSelected && chosenPowers.length >= powerLimit;
    return {
      id: pid,
      title: power.nome,
      description: power.description.trim().startsWith("//")
        ? "Efeito aplicado via Grants — descrição do livro pendente."
        : power.description,
      typeTag: { label: "Poder", tone: "power" },
      state: isSelected ? "selected" : atLimit ? "lockedLimit" : "available",
      reason: atLimit ? `limite ${powerLimit}/${powerLimit} atingido` : !hasSymbol && isSelected ? "inativo sem Símbolo Sagrado" : undefined,
    };
  }

  const counter =
    powerLimit > 0 ? (
      <div className="flex items-center gap-2">
        <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">Poderes</span>
        <span className={`text-xl font-bold font-serif ${powersDone ? "text-ok" : "text-brand"}`}>{chosenPowers.length}</span>
        <span className="text-inkSoft font-sans text-sm">/ {powerLimit}</span>
      </div>
    ) : undefined;

  return (
    <SelectionStepLayout
      stageLabel="Criação · Devoção"
      title="Escolha sua Devoção"
      characterSummary={
        character ? `${character.name} · ${character.race.name} · ${character.classes[0]?.class.name}` : undefined
      }
      counter={counter}
      confirm={{
        label: !devotion && !isDivine ? "Seguir sem Devoção →" : "Confirmar Devoção →",
        disabled: !canProceed,
        onConfirm,
        helper: !selectedGod
          ? "Escolha um deus para continuar"
          : !energyDone
          ? "Confirme a canalização de energia"
          : `Escolha mais ${powerLimit - chosenPowers.length} poder(es) concedido(s)`,
      }}
      list={
        <div className="flex flex-col min-h-0 h-full">
          <div className="flex-1 min-h-0">
            {gods.length > 0 ? (
              <ChoiceList
                items={godItems}
                selectedId={devotion?.godId}
                onSelect={(id) => setDevotion(id)}
                searchPlaceholder="buscar deus…"
                emptyHint="Nenhum deus encontrado."
              />
            ) : (
              <p className="text-[11px] font-sans text-inkSoft italic border border-dashed border-line rounded-lg p-3">
                Nenhum deus específico disponível para esta combinação de raça e classe.
              </p>
            )}
          </div>

          {isPaladino && (
            <div className="pt-2 space-y-2 shrink-0">
              <p className="text-[9px] uppercase tracking-widest text-inkSoft font-sans">Devoção Ampla</p>
              <BroadCard label="O Bem" hint="+2 PM por patamar · sem poderes concedidos" selected={broadId === BEM_DEVOTION_ID} onClick={() => setDevotion(BEM_DEVOTION_ID)} />
              <BroadCard label="Panteão" hint="Devoção a todos os deuses · restrições menores" selected={broadId === PANTEAO_DEVOTION_ID} onClick={() => setDevotion(PANTEAO_DEVOTION_ID)} />
            </div>
          )}

          {devotion && (
            <button
              onClick={() => clearDevotion()}
              className="mt-3 w-full text-[10px] font-sans text-inkSoft hover:text-pv border border-line hover:border-pv rounded-lg py-1.5 transition-colors shrink-0"
            >
              Limpar devoção
            </button>
          )}
        </div>
      }
      detail={
        broadId ? (
          <BroadDetail broadId={broadId} />
        ) : selectedGod ? (
          <div className="space-y-5">
            <GodDetail god={selectedGod} />
            {energyNeeded && (
              <EnergyChoice
                energy={devotion?.energyChoice}
                sealed={energySealed}
                onPick={(e) => setEnergyChoice(e)}
                onSeal={() => setEnergySealed(true)}
                onEdit={() => setEnergySealed(false)}
              />
            )}
            {powerLimit > 0 && <HolySymbolBanner present={hasSymbol} />}
            {powerLimit > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-3">
                  Poderes Concedidos
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {selectedGod.poderesConcedidos.map((pid) => {
                    const vm = powerVm(pid);
                    return vm ? <OptionCard key={pid} vm={vm} onClick={() => chooseGrantedPower(pid)} /> : null;
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-center rounded-xl border border-dashed border-line bg-canvas min-h-[320px]">
            <div className="text-center px-6">
              <p className="text-inkSoft font-serif text-4xl mb-3">✦</p>
              <p className="text-inkSoft font-sans text-sm italic">
                Selecione um deus para ver dogmas, obrigações e poderes concedidos
              </p>
            </div>
          </div>
        )
      }
    />
  );
```

> O bloco "Obrigatória/Opcional" (badge `isDivine`) do cabeçalho antigo sai do header — se quiser preservá-lo, ele pode ir como primeira linha do slot `detail` ou ao lado do `counter`. Decisão de implementação: inserir, logo no início do slot `list`, antes do `<div className="flex-1 min-h-0">`:
> ```tsx
>           <div className="mb-2 shrink-0">
>             {isDivine ? (
>               <span className="text-[10px] font-sans font-semibold text-pv bg-surface2 border border-pv rounded px-2 py-0.5">Obrigatória</span>
>             ) : (
>               <span className="text-[10px] font-sans text-inkSoft border border-line rounded px-2 py-0.5">Opcional</span>
>             )}
>           </div>
> ```

- [ ] **Step 3: Verificar tipos**

Run: `npx tsc --noEmit`
Expected: 0 erros. Conferir que os subcomponentes `BroadCard`, `GodDetail`, `EnergyChoice`, `HolySymbolBanner`, `BroadDetail` continuam definidos no arquivo (não foram removidos) e que `GRANTED_POWER_BY_ID` segue importado de `../../lib/data/grantedPowers` no topo (já existe no original — não remover).

- [ ] **Step 4: Smoke manual**

`npm run dev` → passo de Devoção: busca filtra deuses; selecionar deus mostra detalhe + canalização + poderes; selar energia funciona; poderes selecionam até o limite e travam; devoções amplas (Paladino) e "Limpar devoção" presentes; Confirmar na barra fixa habilita conforme `canProceed`.

- [ ] **Step 5: Commit**

```bash
git add src/components/character-sheet/DevotionSelection.tsx
git commit -m "refactor(devotion): usar SelectionStepLayout + ChoiceList + OptionCard (busca, barra fixa)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 11: Verificação integrada final

**Files:** nenhum novo (verificação).

- [ ] **Step 1: Suite completa**

Run: `npx vitest run`
Expected: PASS — todos os testes (os existentes + claimedChoices/choiceSearch/pickerOptions).

- [ ] **Step 2: Tipos + build**

Run: `npx tsc --noEmit`
Expected: 0 erros.

Run: `npm run build`
Expected: build conclui sem erro.

- [ ] **Step 3: Checklist de smoke manual (criação ponta-a-ponta)**

`npm run dev` e percorra o wizard:
- Origem: busca, painel fixo, 2 benefícios, estados (já-treinada/limite), barra fixa. ✓
- Devoção: busca de deuses, canalização selada, símbolo sagrado, poderes, amplas, barra fixa. ✓
- Picker: se houver pool dinâmica pendente, o botão flutuante aparece; drawer abre/busca/seleciona/confirma; pendência some; `:beneficios` NUNCA aparece no picker. ✓
- Esc / clique no backdrop fecham o drawer; `prefers-reduced-motion` desliga o slide. ✓

- [ ] **Step 4: Commit (se houver ajuste)**

Se algum ajuste fino foi necessário, commitar só os arquivos tocados:

```bash
git add <arquivos-ajustados>
git commit -m "fix(ui): ajustes de integração do picker/seleção

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

Caso contrário, nenhum commit nesta task.

---

## Notas de design herdadas do spec

- Spec fonte: `docs/superpowers/specs/2026-06-15-picker-drawer-origem-devocao-ui-design.md`.
- Refinamento aplicado neste plano: o filtro do picker é `choice.query != null && !isClaimedChoice(...)` (não só denylist), porque toda escolha resolvida inline hoje usa `options` estáticas — `query` marca as pools sem UI dedicada.
- Refinamento: a pool do picker usa **grade de `OptionCard`** (multi-pick com estados) + busca via `choiceSearch`, enquanto `ChoiceList` é o master single-select de Origem/Devoção. Ambos compartilham os helpers puros de busca.
- Fora de escopo (próximo spec): equip drop-target no `CompanionSlots`, controles de cargo, wiring do `splitGrantedItems` — vivem na ficha completa.
