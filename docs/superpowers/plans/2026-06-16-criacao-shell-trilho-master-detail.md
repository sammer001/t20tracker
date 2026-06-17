# Criação: Shell com Trilho + Master-Detail — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unificar a criação de personagem num shell estilo BG3 — trilho de etapas à esquerda + master-detail à direita, com Nome/Raça/Classe como etapas.

**Architecture:** O `CharacterWizard` vira shell (rail fixo + etapa ativa). Lógica do trilho (status, jump-back) e `buildCharacter` saem para módulos puros testáveis em `src/lib/character/`. Store ganha rascunho + `materializeCharacter` (ao confirmar Classe) + `resetToDraft`. Polish dos primitivos (feedback do tester) é a última fatia.

**Tech Stack:** Next.js 14, TypeScript, Zustand (+immer), framer-motion, Tailwind, Vitest (environment node — só `*.test.ts`; TSX por `tsc --noEmit`).

**Regra rígida do usuário:** `git add` só dos arquivos exatos da task — NUNCA `git add -A`/`.`.
**Baseline:** `npx tsc --noEmit` verde; qualquer erro novo é regressão.
**Spec:** `docs/superpowers/specs/2026-06-16-criacao-shell-trilho-master-detail-design.md`.

---

## Estrutura de arquivos

| Arquivo | Responsabilidade |
|---|---|
| `src/lib/character/creationFlow.ts` | **novo** — tipo `CreationStepId`, lista de etapas, `computeStepStatus`, `stepsToRevert` (puro) |
| `src/lib/character/creationFlow.test.ts` | **novo** — testes da lógica do trilho |
| `src/lib/character/buildCharacter.ts` | **novo** — `RaceOption`/`ClassOption` + `buildCharacter` (migrado do form) |
| `src/lib/character/buildCharacter.test.ts` | **novo** — teste do builder |
| `src/store/character-store.ts` | draft + `materializeCharacter` + `resetToDraft` |
| `src/store/creationDraft.test.ts` | **novo** — testes da store (node) |
| `src/components/character-sheet/BonusBadges.tsx` | **novo** — badges de atributo (migrado do form) |
| `src/components/character-sheet/CreationRail.tsx` | **novo** — trilho |
| `src/components/character-sheet/IdentityStep.tsx` | **novo** — etapa Nome |
| `src/components/character-sheet/RaceSelection.tsx` | **novo** — Raça master-detail |
| `src/components/character-sheet/ClassSelection.tsx` | **novo** — Classe master-detail |
| `src/components/character-sheet/CharacterWizard.tsx` | vira shell (rail + `pl`, `jumpToStep`, materialize) |
| `src/components/character-sheet/CharacterSheet.tsx` | monta o shell direto |
| `src/components/character-sheet/CharacterCreationForm.tsx` | **deletado** |
| `src/app/globals.css` | §6 scrollbar |
| `src/components/ui/ChoiceList.tsx` | §6 borda/subtitle/fonte |
| `src/components/ui/OptionCard.tsx` | §6 borda/fonte |
| `src/components/character-sheet/SelectionStepLayout.tsx` | §6 header esquerda + painel sólido |

---

## FASE A — Lógica pura do trilho

### Task 1: `creationFlow.ts` — status e revert (puro, TDD)

**Files:**
- Create: `src/lib/character/creationFlow.ts`
- Test: `src/lib/character/creationFlow.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

`src/lib/character/creationFlow.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { computeStepStatus, stepsToRevert, type CreationStepId } from "./creationFlow";

const STEPS: CreationStepId[] = ["identity", "race", "class", "attributes", "origin"];

describe("computeStepStatus", () => {
  it("marca done < current, current, e locked > maxReached", () => {
    const r = computeStepStatus(STEPS, 2, 2);
    expect(r.map((s) => s.status)).toEqual(["done", "done", "current", "locked", "locked"]);
  });
  it("etapas <= maxReached porém != current ficam done (revisitáveis)", () => {
    const r = computeStepStatus(STEPS, 1, 3);
    expect(r.map((s) => s.status)).toEqual(["done", "current", "done", "done", "locked"]);
  });
});

describe("stepsToRevert", () => {
  const hasCommitment = (id: CreationStepId) => id === "class" || id === "attributes";
  it("ao pular pra trás, reverte de current-1 até target, só com commitment", () => {
    expect(stepsToRevert(STEPS, 4, 1, hasCommitment)).toEqual(["attributes", "class"]);
  });
  it("sem commitment no intervalo, lista vazia", () => {
    expect(stepsToRevert(STEPS, 4, 3, hasCommitment)).toEqual([]);
  });
  it("alvo >= current (não é voltar) → vazio", () => {
    expect(stepsToRevert(STEPS, 1, 3, hasCommitment)).toEqual([]);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/character/creationFlow.test.ts`
Expected: FAIL — módulo não existe.

- [ ] **Step 3: Implementar**

`src/lib/character/creationFlow.ts`:

```ts
// Lógica pura do trilho de criação — sem React, testável em node.

export type CreationStepId =
  | "identity" | "race" | "class"
  | "class-abilities" | "devotion" | "attributes" | "skills"
  | "origin" | "inventory" | "spellbook";

export type StepStatus = "done" | "current" | "locked";

// Status de cada etapa: a atual é "current"; índices <= maxReached são
// navegáveis ("done"); o resto é "locked". maxReached = maior índice alcançado.
export function computeStepStatus(
  steps: CreationStepId[],
  currentIndex: number,
  maxReached: number
): { id: CreationStepId; status: StepStatus }[] {
  return steps.map((id, i) => ({
    id,
    status: i === currentIndex ? "current" : i <= maxReached ? "done" : "locked",
  }));
}

// Ao clicar numa etapa anterior (target < current), devolve as etapas a reverter
// — de current-1 descendo até target — filtrando as que têm escolha finalizada.
export function stepsToRevert(
  steps: CreationStepId[],
  currentIndex: number,
  targetIndex: number,
  hasCommitment: (id: CreationStepId) => boolean
): CreationStepId[] {
  if (targetIndex >= currentIndex) return [];
  const out: CreationStepId[] = [];
  for (let i = currentIndex - 1; i >= targetIndex; i--) {
    if (hasCommitment(steps[i])) out.push(steps[i]);
  }
  return out;
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/character/creationFlow.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/character/creationFlow.ts src/lib/character/creationFlow.test.ts
git commit -m "feat(criacao): lógica pura do trilho (status + revert)"
```

---

### Task 2: `buildCharacter.ts` — migrar builder do form (TDD)

**Files:**
- Create: `src/lib/character/buildCharacter.ts`
- Test: `src/lib/character/buildCharacter.test.ts`
- Reference: `src/components/character-sheet/CharacterCreationForm.tsx:9-126` (origem do código)

- [ ] **Step 1: Escrever o teste que falha**

`src/lib/character/buildCharacter.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { buildCharacter, type RaceOption, type ClassOption } from "./buildCharacter";

const race: RaceOption = {
  id: "humano", name: "Humano", description: "d", strBonus: 0, dexBonus: 0,
  conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 0, flexibleAttrCount: 3,
  restrictedAttrs: [], supplementSource: "Livro Básico",
};
const cls: ClassOption = {
  id: "guerreiro", name: "Guerreiro", description: "d", hitDie: "d10",
  primaryAttribute: "str", initialHp: 20, hpPerLevel: 5, initialMana: 3,
  manaPerLevel: 1, fixedSkills: [], classSkills: [], flexibleSkillChoices: 2,
  initialEquipment: [], supplementSource: "Livro Básico",
};

describe("buildCharacter", () => {
  it("monta personagem com nome aparado, raça e classe nível 1", () => {
    const c = buildCharacter("  Aldric  ", race, cls);
    expect(c.name).toBe("Aldric");
    expect(c.race.id).toBe("humano");
    expect(c.classes[0].class.name).toBe("Guerreiro");
    expect(c.classes[0].classLevel).toBe(1);
    expect(c.maxHp).toBe(20);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/character/buildCharacter.test.ts`
Expected: FAIL — módulo não existe.

- [ ] **Step 3: Implementar (mover de `CharacterCreationForm`)**

Criar `src/lib/character/buildCharacter.ts` movendo `RaceOption`, `ClassOption` e `buildCharacter` de `CharacterCreationForm.tsx` **sem alterar a lógica**:

```ts
import { isSpellcaster } from "../constants/spells";
import { getClassProficiencyIds } from "../constants/proficiencies";
import type { AttributeKey, Character } from "../../types/index";

export interface RaceOption {
  id: string; name: string; description: string;
  strBonus: number; dexBonus: number; conBonus: number;
  intBonus: number; wisBonus: number; chaBonus: number;
  flexibleAttrCount: number; restrictedAttrs: string[]; supplementSource: string;
}

export interface ClassOption {
  id: string; name: string; description: string; hitDie: string;
  primaryAttribute: string; initialHp: number; hpPerLevel: number;
  initialMana: number; manaPerLevel: number; fixedSkills: string[];
  classSkills: string[]; flexibleSkillChoices: number;
  initialEquipment: string[]; supplementSource: string;
}

export function buildCharacter(name: string, race: RaceOption, cls: ClassOption): Character {
  return {
    id: crypto.randomUUID(),
    userId: "local-session",
    name: name.trim(),
    level: 1,
    race: {
      id: race.id, name: race.name, description: race.description,
      strBonus: race.strBonus, dexBonus: race.dexBonus, conBonus: race.conBonus,
      intBonus: race.intBonus, wisBonus: race.wisBonus, chaBonus: race.chaBonus,
      specialAbilities: [],
      flexibleAttrCount: race.flexibleAttrCount,
      restrictedAttrs: race.restrictedAttrs as AttributeKey[],
      supplementSource: race.supplementSource,
    },
    classes: [{
      id: crypto.randomUUID(),
      class: {
        id: cls.id, name: cls.name, description: cls.description, hitDie: cls.hitDie,
        primaryAttribute: cls.primaryAttribute as AttributeKey,
        proficiencies: getClassProficiencyIds(cls.name),
        levelFeatures: { 1: [] },
        initialHp: cls.initialHp, hpPerLevel: cls.hpPerLevel,
        initialMana: cls.initialMana, manaPerLevel: cls.manaPerLevel,
        fixedSkills: cls.fixedSkills, classSkills: cls.classSkills,
        flexibleSkillChoices: cls.flexibleSkillChoices,
        initialEquipment: cls.initialEquipment,
        supplementSource: cls.supplementSource,
        isCaster: isSpellcaster(cls.name),
      },
      classLevel: 1,
    }],
    baseStr: 10, baseDex: 10, baseCon: 10, baseInt: 10, baseWis: 10, baseCha: 10,
    currentHp: cls.initialHp, maxHp: cls.initialHp,
    inventory: [], notes: {}, isPublic: false,
  };
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/character/buildCharacter.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/character/buildCharacter.ts src/lib/character/buildCharacter.test.ts
git commit -m "feat(criacao): extrair buildCharacter + tipos p/ lib testável"
```

---

### Task 3: Store — rascunho, `materializeCharacter`, `resetToDraft` (TDD)

**Files:**
- Modify: `src/store/character-store.ts:24-129` (interface) + bloco de implementação
- Test: `src/store/creationDraft.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

`src/store/creationDraft.test.ts`:

```ts
import { describe, it, expect, beforeEach } from "vitest";
import { useCharacterStore } from "./character-store";
import type { RaceOption, ClassOption } from "../lib/character/buildCharacter";

const race: RaceOption = {
  id: "humano", name: "Humano", description: "d", strBonus: 0, dexBonus: 0,
  conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 0, flexibleAttrCount: 3,
  restrictedAttrs: [], supplementSource: "Livro Básico",
};
const cls: ClassOption = {
  id: "guerreiro", name: "Guerreiro", description: "d", hitDie: "d10",
  primaryAttribute: "str", initialHp: 20, hpPerLevel: 5, initialMana: 3,
  manaPerLevel: 1, fixedSkills: [], classSkills: [], flexibleSkillChoices: 2,
  initialEquipment: [], supplementSource: "Livro Básico",
};

beforeEach(() => {
  useCharacterStore.getState().resetToDraft();
  useCharacterStore.setState({ draftName: "", draftRaceId: null, draftClassId: null });
});

describe("rascunho de criação", () => {
  it("materializeCharacter cria o personagem a partir do rascunho", () => {
    const s = useCharacterStore.getState();
    s.setDraftName("Aldric");
    s.setDraftRace("humano");
    s.setDraftClass("guerreiro");
    s.materializeCharacter(race, cls);
    const c = useCharacterStore.getState().character;
    expect(c?.name).toBe("Aldric");
    expect(c?.classes[0].class.name).toBe("Guerreiro");
  });

  it("resetToDraft limpa o personagem e o downstream", () => {
    const s = useCharacterStore.getState();
    s.setDraftName("Aldric"); s.setDraftRace("humano"); s.setDraftClass("guerreiro");
    s.materializeCharacter(race, cls);
    s.setOrigin("acolito");
    useCharacterStore.getState().resetToDraft();
    const st = useCharacterStore.getState();
    expect(st.character).toBeNull();
    expect(st.origin).toBeNull();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/store/creationDraft.test.ts`
Expected: FAIL — `setDraftName`/`materializeCharacter`/`resetToDraft` não existem.

- [ ] **Step 3: Estender a interface `CharacterState`**

Em `src/store/character-store.ts`, dentro de `interface CharacterState` (após a linha 27 `isSaving: boolean;`), adicionar:

```ts
  // Rascunho de criação (antes de materializar o Character ao confirmar a Classe)
  draftName: string;
  draftRaceId: string | null;
  draftClassId: string | null;
  setDraftName: (name: string) => void;
  setDraftRace: (raceId: string | null) => void;
  setDraftClass: (classId: string | null) => void;
  materializeCharacter: (race: RaceOption, cls: ClassOption) => void;
  resetToDraft: () => void;
```

E adicionar o import no topo (após a linha 19 `import type { Grant }...`):

```ts
import { buildCharacter, type RaceOption, type ClassOption } from "../lib/character/buildCharacter";
```

- [ ] **Step 4: Implementar as ações + estado inicial**

No objeto passado a `create(immer((set, get) => ({ ... })))`, adicionar ao estado inicial (junto de `character: null`):

```ts
    draftName: "",
    draftRaceId: null,
    draftClassId: null,
```

E as ações (junto das demais):

```ts
    setDraftName: (name) => set((s) => { s.draftName = name; }),
    setDraftRace: (raceId) => set((s) => { s.draftRaceId = raceId; }),
    setDraftClass: (classId) => set((s) => { s.draftClassId = classId; }),

    materializeCharacter: (race, cls) =>
      set((s) => { s.character = buildCharacter(s.draftName, race, cls); }),

    // Revisitar Raça/Classe: como tudo depende delas, limpa o personagem e
    // TODO o downstream (reusa os clears existentes via get()).
    resetToDraft: () => {
      const g = get();
      g.clearDevotion();
      g.clearFlexibleBonuses();
      g.clearTrainedSkills();
      g.revertClassAbilities();
      g.clearSpells();
      g.setOrigin(null);
      g.clearCreationInventory();
      set((s) => { s.character = null; });
    },
```

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run src/store/creationDraft.test.ts`
Expected: PASS.

- [ ] **Step 6: Verificar baseline**

Run: `npx tsc --noEmit && npx vitest run`
Expected: 0 erros, todos passam.

- [ ] **Step 7: Commit**

```bash
git add src/store/character-store.ts src/store/creationDraft.test.ts
git commit -m "feat(criacao): rascunho + materializeCharacter + resetToDraft na store"
```

---

## FASE B — Componentes e shell

### Task 4: `BonusBadges.tsx` (migrar do form)

**Files:**
- Create: `src/components/character-sheet/BonusBadges.tsx`
- Reference: `src/components/character-sheet/CharacterCreationForm.tsx:41-64`

- [ ] **Step 1: Criar o componente (movido sem mudar lógica)**

`src/components/character-sheet/BonusBadges.tsx`:

```tsx
import type { RaceOption } from "../../lib/character/buildCharacter";

const ATTR_KEYS = ["strBonus", "dexBonus", "conBonus", "intBonus", "wisBonus", "chaBonus"] as const;
const ATTR_DISPLAY: Record<(typeof ATTR_KEYS)[number], string> = {
  strBonus: "FOR", dexBonus: "DES", conBonus: "CON",
  intBonus: "INT", wisBonus: "SAB", chaBonus: "CAR",
};

type HasBonuses = Pick<RaceOption, "strBonus" | "dexBonus" | "conBonus" | "intBonus" | "wisBonus" | "chaBonus">;

export function BonusBadges({ entity }: { entity: HasBonuses }) {
  const badges = ATTR_KEYS.filter((k) => entity[k] !== 0);
  if (badges.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {badges.map((key) => (
        <span key={key} className="text-[10px] font-sans font-semibold bg-surface border border-line text-brand rounded px-2 py-0.5">
          {ATTR_DISPLAY[key]} {entity[key] > 0 ? "+" : ""}{entity[key]}
        </span>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Verificar tipo**

Run: `npx tsc --noEmit`
Expected: 0 erros.

- [ ] **Step 3: Commit**

```bash
git add src/components/character-sheet/BonusBadges.tsx
git commit -m "feat(criacao): extrair BonusBadges"
```

---

### Task 5: `CreationRail.tsx`

**Files:**
- Create: `src/components/character-sheet/CreationRail.tsx`

- [ ] **Step 1: Criar o componente**

`src/components/character-sheet/CreationRail.tsx`:

```tsx
"use client";

import type { CreationStepId, StepStatus } from "../../lib/character/creationFlow";

export interface RailEntry {
  id: CreationStepId;
  label: string;
  status: StepStatus;
}

export function CreationRail({
  entries,
  onJump,
}: {
  entries: RailEntry[];
  onJump: (id: CreationStepId, index: number) => void;
}) {
  return (
    <aside className="fixed left-0 top-0 h-screen w-[210px] border-r border-line bg-surface/95 backdrop-blur px-3 py-6 overflow-y-auto z-40">
      <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold px-2 mb-3">
        Criação
      </p>
      <nav className="space-y-0.5">
        {entries.map((e, i) => {
          const clickable = e.status === "done";
          return (
            <button
              key={e.id}
              type="button"
              disabled={!clickable && e.status !== "current"}
              aria-current={e.status === "current" ? "step" : undefined}
              onClick={() => clickable && onJump(e.id, i)}
              className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-sans transition-colors ${
                e.status === "current"
                  ? "bg-canvas text-brand font-semibold"
                  : e.status === "done"
                  ? "text-ink hover:bg-canvas cursor-pointer"
                  : "text-inkSoft/50 cursor-not-allowed"
              }`}
            >
              <span aria-hidden className="text-xs w-4 text-center shrink-0">
                {e.status === "done" ? "✓" : e.status === "current" ? "◈" : "○"}
              </span>
              {e.label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
```

- [ ] **Step 2: Verificar tipo**

Run: `npx tsc --noEmit`
Expected: 0 erros.

- [ ] **Step 3: Commit**

```bash
git add src/components/character-sheet/CreationRail.tsx
git commit -m "feat(criacao): componente CreationRail (trilho)"
```

---

### Task 6: Steps `IdentityStep`, `RaceSelection`, `ClassSelection`

**Files:**
- Create: `src/components/character-sheet/IdentityStep.tsx`
- Create: `src/components/character-sheet/RaceSelection.tsx`
- Create: `src/components/character-sheet/ClassSelection.tsx`

- [ ] **Step 1: `IdentityStep.tsx`**

```tsx
"use client";

import { useCharacterStore } from "../../store/character-store";

export function IdentityStep({ onConfirm }: { onConfirm: () => void }) {
  const draftName = useCharacterStore((s) => s.draftName);
  const setDraftName = useCharacterStore((s) => s.setDraftName);
  const ok = draftName.trim().length > 0;

  return (
    <div className="h-screen flex flex-col items-center justify-center px-6 bg-canvas">
      <div className="w-full max-w-md text-center">
        <h2 className="text-3xl font-bold text-brand font-serif mb-1">Tormenta20</h2>
        <p className="text-inkSoft font-sans text-sm mb-8">Como se chama seu herói?</p>
        <input
          type="text"
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          placeholder="Ex: Aldric Ironstone"
          autoFocus
          onKeyDown={(e) => { if (e.key === "Enter" && ok) onConfirm(); }}
          className="w-full bg-surface border border-line text-ink placeholder-inkSoft rounded-lg px-4 py-3 font-serif text-center focus:border-brand focus:outline-none transition-colors mb-6"
        />
        <button
          type="button"
          onClick={onConfirm}
          disabled={!ok}
          className="w-full py-3 bg-brand text-surface font-bold rounded-xl font-serif tracking-wide transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-brandDark"
        >
          Continuar →
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: `RaceSelection.tsx`**

```tsx
"use client";

import { useCharacterStore } from "../../store/character-store";
import { SelectionStepLayout } from "./SelectionStepLayout";
import { ChoiceList, type ChoiceListItem } from "../ui/ChoiceList";
import { BonusBadges } from "./BonusBadges";
import type { RaceOption } from "../../lib/character/buildCharacter";

export function RaceSelection({
  races,
  onConfirm,
}: {
  races: RaceOption[];
  onConfirm: () => void;
}) {
  const draftRaceId = useCharacterStore((s) => s.draftRaceId);
  const setDraftRace = useCharacterStore((s) => s.setDraftRace);
  const draftName = useCharacterStore((s) => s.draftName);
  const selected = races.find((r) => r.id === draftRaceId) ?? null;

  const items: ChoiceListItem[] = races.map((r) => ({
    id: r.id,
    title: r.name,
    badge: r.supplementSource !== "Livro Básico" ? r.supplementSource : undefined,
  }));

  return (
    <SelectionStepLayout
      stageLabel="Criação · Raça"
      title="Escolha sua Raça"
      characterSummary={draftName || undefined}
      confirm={{
        label: "Confirmar Raça →",
        disabled: !selected,
        onConfirm,
        helper: selected ? undefined : "Selecione uma raça para continuar",
      }}
      list={
        <ChoiceList
          items={items}
          selectedId={draftRaceId}
          onSelect={(id) => setDraftRace(id)}
          searchPlaceholder="buscar raça…"
          emptyHint="Nenhuma raça encontrada."
        />
      }
      detail={
        selected ? (
          <div className="bg-canvas border border-line rounded-xl p-5 space-y-3">
            <h3 className="text-xl font-bold text-brand">{selected.name}</h3>
            <p className="text-sm font-sans text-inkSoft leading-relaxed">{selected.description}</p>
            <BonusBadges entity={selected} />
          </div>
        ) : (
          <div className="flex items-center justify-center min-h-[320px] text-inkSoft font-sans text-sm italic">
            Selecione uma raça para ver seus detalhes.
          </div>
        )
      }
    />
  );
}
```

- [ ] **Step 3: `ClassSelection.tsx`**

```tsx
"use client";

import { useCharacterStore } from "../../store/character-store";
import { SelectionStepLayout } from "./SelectionStepLayout";
import { ChoiceList, type ChoiceListItem } from "../ui/ChoiceList";
import type { RaceOption, ClassOption } from "../../lib/character/buildCharacter";

export function ClassSelection({
  races,
  classes,
  onConfirm,
}: {
  races: RaceOption[];
  classes: ClassOption[];
  onConfirm: () => void;
}) {
  const draftClassId = useCharacterStore((s) => s.draftClassId);
  const draftRaceId = useCharacterStore((s) => s.draftRaceId);
  const setDraftClass = useCharacterStore((s) => s.setDraftClass);
  const materializeCharacter = useCharacterStore((s) => s.materializeCharacter);
  const selected = classes.find((c) => c.id === draftClassId) ?? null;

  function handleConfirm() {
    const race = races.find((r) => r.id === draftRaceId);
    if (!race || !selected) return;
    materializeCharacter(race, selected);
    onConfirm();
  }

  const items: ChoiceListItem[] = classes.map((c) => ({ id: c.id, title: c.name }));

  return (
    <SelectionStepLayout
      stageLabel="Criação · Classe"
      title="Escolha sua Classe"
      confirm={{
        label: "Confirmar Classe →",
        disabled: !selected,
        onConfirm: handleConfirm,
        helper: selected ? undefined : "Selecione uma classe para continuar",
      }}
      list={
        <ChoiceList
          items={items}
          selectedId={draftClassId}
          onSelect={(id) => setDraftClass(id)}
          searchPlaceholder="buscar classe…"
          emptyHint="Nenhuma classe encontrada."
        />
      }
      detail={
        selected ? (
          <div className="bg-canvas border border-line rounded-xl p-5 space-y-3">
            <h3 className="text-xl font-bold text-brand">{selected.name}</h3>
            <p className="text-sm font-sans text-inkSoft leading-relaxed">{selected.description}</p>
            <div className="flex gap-4 text-[11px] font-sans">
              <span className="text-ink">PV <span className="text-ok font-semibold">{selected.initialHp}</span></span>
              <span className="text-ink">PM <span className="text-pmInk font-semibold">{selected.initialMana}</span></span>
              <span className="text-ink">Atributo <span className="text-brand font-semibold uppercase">{selected.primaryAttribute}</span></span>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center min-h-[320px] text-inkSoft font-sans text-sm italic">
            Selecione uma classe para ver seus detalhes.
          </div>
        )
      }
    />
  );
}
```

- [ ] **Step 4: Verificar tipo**

Run: `npx tsc --noEmit`
Expected: 0 erros.

- [ ] **Step 5: Commit**

```bash
git add src/components/character-sheet/IdentityStep.tsx src/components/character-sheet/RaceSelection.tsx src/components/character-sheet/ClassSelection.tsx
git commit -m "feat(criacao): steps Nome/Raça/Classe em master-detail"
```

---

### Task 7: `CharacterWizard` vira shell (rail + steps novos + jumpToStep)

**Files:**
- Modify: `src/components/character-sheet/CharacterWizard.tsx` (todo o componente)

- [ ] **Step 1: Reescrever o `CharacterWizard`**

Substituir o conteúdo de `src/components/character-sheet/CharacterWizard.tsx` por (mantém `ConfirmDialog` e a animação; adiciona rail, etapas Nome/Raça/Classe, `jumpToStep`, props `races`/`classes`):

```tsx
"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCharacterStore } from "../../store/character-store";
import { ClassAbilitiesManager } from "./ClassAbilitiesManager";
import { DevotionSelection } from "./DevotionSelection";
import { AttributeGenerator } from "./AttributeGenerator";
import { SkillSelection } from "./SkillSelection";
import { OriginSelection } from "./OriginSelection";
import { StartingEquipment } from "./StartingEquipment";
import { SpellbookSelection } from "./SpellbookSelection";
import { IdentityStep } from "./IdentityStep";
import { RaceSelection } from "./RaceSelection";
import { ClassSelection } from "./ClassSelection";
import { CreationRail, type RailEntry } from "./CreationRail";
import { computeStepStatus, stepsToRevert, type CreationStepId } from "../../lib/character/creationFlow";
import type { RaceOption, ClassOption } from "../../lib/character/buildCharacter";

const STEP_LABELS: Record<CreationStepId, string> = {
  identity: "Nome", race: "Raça", class: "Classe",
  "class-abilities": "Habilidades", devotion: "Devoção", attributes: "Atributos",
  skills: "Perícias", origin: "Origem", inventory: "Inventário", spellbook: "Grimório",
};

function ConfirmDialog({ open, onCancel, onConfirm }: { open: boolean; onCancel: () => void; onConfirm: () => void; }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/60 backdrop-blur-sm px-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }} onClick={onCancel} role="dialog" aria-modal="true"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="bg-surface border border-line rounded-xl p-6 max-w-sm w-full shadow-2xl"
          >
            <h3 className="text-base font-serif font-bold text-brand mb-2">Voltar para esta etapa?</h3>
            <p className="text-sm font-sans text-inkSoft leading-relaxed mb-5">
              Revisitar vai desfazer as escolhas das etapas seguintes — e os efeitos que elas concederam. Você poderá refazê-las.
            </p>
            <div className="flex gap-3">
              <button onClick={onCancel} className="flex-1 py-2 rounded-lg border border-line text-inkSoft font-sans text-sm hover:text-ink">Cancelar</button>
              <button onClick={onConfirm} className="flex-1 py-2 rounded-lg bg-surface2 border border-pv text-pv font-sans text-sm font-semibold">Voltar e desfazer</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function CharacterWizard({
  races,
  classes,
  onComplete,
}: {
  races: RaceOption[];
  classes: ClassOption[];
  onComplete: () => void;
}) {
  const isCaster = useCharacterStore((s) => !!s.character?.classes[0]?.class.isCaster);
  const draftName = useCharacterStore((s) => s.draftName);
  const draftRaceId = useCharacterStore((s) => s.draftRaceId);
  const draftClassId = useCharacterStore((s) => s.draftClassId);
  const classAbilitiesChoices = useCharacterStore((s) => s.classAbilitiesChoices);
  const devotion = useCharacterStore((s) => s.devotion);
  const flexibleRacialBonuses = useCharacterStore((s) => s.flexibleRacialBonuses);
  const classTrainedSkills = useCharacterStore((s) => s.classTrainedSkills);
  const intTrainedSkills = useCharacterStore((s) => s.intTrainedSkills);
  const origin = useCharacterStore((s) => s.origin);
  const knownSpells = useCharacterStore((s) => s.knownSpells);
  const revertClassAbilities = useCharacterStore((s) => s.revertClassAbilities);
  const clearDevotion = useCharacterStore((s) => s.clearDevotion);
  const clearFlexibleBonuses = useCharacterStore((s) => s.clearFlexibleBonuses);
  const clearTrainedSkills = useCharacterStore((s) => s.clearTrainedSkills);
  const setOrigin = useCharacterStore((s) => s.setOrigin);
  const clearSpells = useCharacterStore((s) => s.clearSpells);
  const resetToDraft = useCharacterStore((s) => s.resetToDraft);

  const [stepIndex, setStepIndex] = useState(0);
  const [maxReached, setMaxReached] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [pendingJump, setPendingJump] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();

  const stepIds = useMemo<CreationStepId[]>(() => {
    const ids: CreationStepId[] = [
      "identity", "race", "class", "class-abilities", "devotion", "attributes", "skills", "origin", "inventory",
    ];
    if (isCaster) ids.push("spellbook");
    return ids;
  }, [isCaster]);

  function stepHasCommitment(id: CreationStepId): boolean {
    switch (id) {
      case "identity":        return draftName.trim().length > 0;
      case "race":            return !!draftRaceId;
      case "class":           return !!draftClassId;
      case "class-abilities": return Object.keys(classAbilitiesChoices).length > 0;
      case "devotion":        return !!devotion;
      case "attributes":      return flexibleRacialBonuses.length > 0;
      case "skills":          return classTrainedSkills.length + intTrainedSkills.length > 0;
      case "origin":          return !!origin;
      case "spellbook":       return knownSpells.length > 0;
      default:                return false;
    }
  }

  function revertStep(id: CreationStepId) {
    switch (id) {
      case "race":
      case "class":           resetToDraft(); break;
      case "class-abilities": revertClassAbilities(); break;
      case "devotion":        clearDevotion(); break;
      case "attributes":      clearFlexibleBonuses(); break;
      case "skills":          clearTrainedSkills(); break;
      case "origin":          setOrigin(null); break;
      case "spellbook":       clearSpells(); break;
    }
  }

  function goNext() {
    if (stepIndex >= stepIds.length - 1) { onComplete(); return; }
    setDirection("forward");
    const next = stepIndex + 1;
    setStepIndex(next);
    setMaxReached((m) => Math.max(m, next));
  }

  function performJump(target: number) {
    for (const id of stepsToRevert(stepIds, stepIndex, target, stepHasCommitment)) revertStep(id);
    setDirection("back");
    setStepIndex(target);
    setMaxReached(target);
    setPendingJump(null);
  }

  function requestJump(target: number) {
    if (target >= stepIndex) return;
    if (stepsToRevert(stepIds, stepIndex, target, stepHasCommitment).length > 0) setPendingJump(target);
    else performJump(target);
  }

  const railEntries: RailEntry[] = computeStepStatus(stepIds, stepIndex, maxReached).map((s) => ({
    id: s.id, label: STEP_LABELS[s.id], status: s.status,
  }));

  function renderActiveStep() {
    switch (stepIds[stepIndex]) {
      case "identity":        return <IdentityStep onConfirm={goNext} />;
      case "race":            return <RaceSelection races={races} onConfirm={goNext} />;
      case "class":           return <ClassSelection races={races} classes={classes} onConfirm={goNext} />;
      case "class-abilities": return <ClassAbilitiesManager onConfirm={goNext} />;
      case "devotion":        return <DevotionSelection onConfirm={goNext} />;
      case "attributes":      return <AttributeGenerator onConfirm={goNext} />;
      case "skills":          return <SkillSelection onConfirm={goNext} />;
      case "origin":          return <OriginSelection onConfirm={goNext} />;
      case "inventory":       return <StartingEquipment onConfirm={goNext} />;
      case "spellbook":       return <SpellbookSelection onConfirm={goNext} />;
      default:                return null;
    }
  }

  const slide = reduceMotion ? 0 : 32;
  const variants = {
    enter: (dir: "forward" | "back") => ({ opacity: 0, x: dir === "forward" ? slide : -slide }),
    center: { opacity: 1, x: 0 },
    exit: (dir: "forward" | "back") => ({ opacity: 0, x: dir === "forward" ? -slide : slide }),
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-canvas">
      <CreationRail entries={railEntries} onJump={(_id, i) => requestJump(i)} />
      <div className="pl-[210px]">
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.div
            key={stepIds[stepIndex]}
            custom={direction}
            variants={variants}
            initial="enter" animate="center" exit="exit"
            transition={{ duration: reduceMotion ? 0.15 : 0.3, ease: "easeOut" }}
            transformTemplate={(latest, generated) => (parseFloat(`${latest.x ?? 0}`) === 0 ? "none" : generated)}
          >
            {renderActiveStep()}
          </motion.div>
        </AnimatePresence>
      </div>

      <ConfirmDialog
        open={pendingJump !== null}
        onCancel={() => setPendingJump(null)}
        onConfirm={() => pendingJump !== null && performJump(pendingJump)}
      />
    </div>
  );
}
```

- [ ] **Step 2: Verificar tipo**

Run: `npx tsc --noEmit`
Expected: 0 erros (a chamada antiga em `CharacterSheet` vai acusar props faltando — corrigida na Task 8).

- [ ] **Step 3: Commit**

```bash
git add src/components/character-sheet/CharacterWizard.tsx
git commit -m "feat(criacao): CharacterWizard vira shell com trilho + etapas Nome/Raça/Classe"
```

---

### Task 8: Montar o shell no `CharacterSheet` + deletar o form

**Files:**
- Modify: `src/components/character-sheet/CharacterSheet.tsx`
- Delete: `src/components/character-sheet/CharacterCreationForm.tsx`

- [ ] **Step 1: Reescrever `CharacterSheet.tsx`**

```tsx
"use client";

import { useState } from "react";
import { CharacterWizard } from "./CharacterWizard";
import { CharacterSheetView } from "./CharacterSheetView";
import type { RaceOption, ClassOption } from "../../lib/character/buildCharacter";

export type { RaceOption, ClassOption };

interface CharacterSheetProps {
  races: RaceOption[];
  classes: ClassOption[];
}

export function CharacterSheet({ races, classes }: CharacterSheetProps) {
  const [done, setDone] = useState(false);

  if (!done) {
    return <CharacterWizard races={races} classes={classes} onComplete={() => setDone(true)} />;
  }
  return <CharacterSheetView />;
}
```

- [ ] **Step 2: Apagar o form antigo**

```bash
git rm src/components/character-sheet/CharacterCreationForm.tsx
```

- [ ] **Step 3: Verificar baseline (qualquer import órfão do form aparece aqui)**

Run: `npx tsc --noEmit && npx vitest run`
Expected: 0 erros, testes passam.

- [ ] **Step 4: Commit**

```bash
git add src/components/character-sheet/CharacterSheet.tsx
git commit -m "feat(criacao): montar shell direto + aposentar CharacterCreationForm"
```

---

## FASE C — Polish dos primitivos (§6 do spec — POR ÚLTIMO)

### Task 9: Scrollbar no `globals.css`

**Files:**
- Modify: `src/app/globals.css` (adicionar ao fim do `@layer base`)

- [ ] **Step 1: Adicionar a estilização da scrollbar**

Dentro do `@layer base { ... }` em `src/app/globals.css` (após o bloco `body { ... }`), adicionar:

```css
  * {
    scrollbar-width: thin;
    scrollbar-color: rgb(var(--surface2)) transparent;
  }
  *::-webkit-scrollbar { width: 8px; height: 8px; }
  *::-webkit-scrollbar-track { background: transparent; }
  *::-webkit-scrollbar-thumb {
    background-color: rgb(var(--surface2));
    border-radius: 9999px;
    border: 2px solid transparent;
    background-clip: content-box;
  }
  *::-webkit-scrollbar-thumb:hover { background-color: rgb(var(--line)); }
```

- [ ] **Step 2: Verificar build**

Run: `npx tsc --noEmit`
Expected: 0 erros (CSS não afeta tipos; confirma que nada quebrou).

- [ ] **Step 3: Commit**

```bash
git add src/app/globals.css
git commit -m "style(ui): scrollbar fina e escura (tema), trilho transparente"
```

---

### Task 10: Polish do `ChoiceList` (borda, subtitle, fonte)

**Files:**
- Modify: `src/components/ui/ChoiceList.tsx:48-64`

- [ ] **Step 1: Trocar o card do item (borda + fonte) e remover o subtitle**

Em `src/components/ui/ChoiceList.tsx`, substituir o `<button>` do item (linhas 43-65) por:

```tsx
            <button
              key={it.id}
              type="button"
              aria-pressed={isSel}
              onClick={() => onSelect(it.id)}
              className={`w-full text-left rounded-lg px-3 py-2.5 transition-colors duration-150 ${
                isSel
                  ? "bg-surface border-l-2 border-brand text-brand"
                  : "bg-transparent border-l-2 border-transparent text-ink hover:bg-surface"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-sans font-semibold ${isSel ? "text-brand" : "text-ink"}`}>
                  {it.title}
                </span>
                {it.badge ? (
                  <span className="text-[9px] font-sans uppercase tracking-wider text-inkSoft border border-line rounded px-1.5 py-0.5 shrink-0">
                    {it.badge}
                  </span>
                ) : isSel ? (
                  <span className="text-brand text-sm leading-none">✓</span>
                ) : null}
              </div>
            </button>
```

(Remove o `<p>` do `subtitle` — o flavor longo vive só no painel direito.)

- [ ] **Step 2: Verificar tipo**

Run: `npx tsc --noEmit`
Expected: 0 erros. (`subtitle` continua no tipo `ChoiceListItem`, só não é mais renderizado — não-quebra.)

- [ ] **Step 3: Commit**

```bash
git add src/components/ui/ChoiceList.tsx
git commit -m "style(ui): ChoiceList sem borda-caixa, acento lateral, nome em sans, sem flavor"
```

---

### Task 11: Polish do `OptionCard` (borda, fonte)

**Files:**
- Modify: `src/components/ui/OptionCard.tsx:15-34`

- [ ] **Step 1: Trocar borda por acento + nome em sans**

Em `src/components/ui/OptionCard.tsx`, substituir `containerCls` (linhas 15-19) por:

```tsx
  const containerCls = selected
    ? "bg-surface border-l-2 border-pmInk cursor-pointer"
    : disabled
    ? "bg-transparent border-l-2 border-transparent opacity-50 cursor-not-allowed"
    : "bg-transparent border-l-2 border-transparent hover:bg-surface cursor-pointer";
```

E na linha 34, trocar a fonte do nome:

```tsx
        <span className={`text-sm font-sans font-semibold ${selected ? "text-pmInk" : disabled ? "text-inkSoft" : "text-ink"}`}>
```

E na linha 28, trocar `rounded-xl border` por `rounded-lg`:

```tsx
      className={`w-full text-left rounded-lg px-4 py-3 transition-colors duration-150 ${containerCls}`}
```

- [ ] **Step 2: Verificar tipo**

Run: `npx tsc --noEmit`
Expected: 0 erros.

- [ ] **Step 3: Commit**

```bash
git add src/components/ui/OptionCard.tsx
git commit -m "style(ui): OptionCard com acento lateral e nome em sans"
```

---

### Task 12: Polish do `SelectionStepLayout` (header à esquerda + painel sólido)

**Files:**
- Modify: `src/components/character-sheet/SelectionStepLayout.tsx:24-34`

- [ ] **Step 1: Alinhar o header à esquerda**

Em `src/components/character-sheet/SelectionStepLayout.tsx`, trocar o bloco do header (linhas 24-30) de `text-center` para alinhado à esquerda dentro da largura do conteúdo:

```tsx
      <div className="w-full max-w-5xl mx-auto px-4 pt-8 pb-4 shrink-0">
        {stageLabel && (
          <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-1">{stageLabel}</p>
        )}
        <h2 className="text-3xl font-bold text-brand font-serif">{title}</h2>
        {characterSummary && <p className="text-inkSoft font-sans text-sm mt-1">{characterSummary}</p>}
      </div>
```

- [ ] **Step 2: Painel de detalhe com fundo sólido sutil**

Na mesma file, trocar a coluna de detalhe (linha 34) por um container com fundo sutil:

```tsx
        <div className="min-h-0 overflow-y-auto pb-4">
          <div className="bg-surface/40 rounded-xl p-1">{detail}</div>
        </div>
```

- [ ] **Step 3: Verificar tipo**

Run: `npx tsc --noEmit && npx vitest run`
Expected: 0 erros, testes passam.

- [ ] **Step 4: Commit**

```bash
git add src/components/character-sheet/SelectionStepLayout.tsx
git commit -m "style(ui): header do passo à esquerda + painel de detalhe com fundo sólido"
```

---

## Self-Review (autor do plano)

**1. Cobertura do spec:**
- §1 shell + trilho → Tasks 1 (lógica), 5 (rail), 7 (shell + jumpToStep). ✓
- §2 Nome/Raça/Classe master-detail → Tasks 4 (BonusBadges), 6 (steps). ✓
- §3 rascunho → materializar → Tasks 2 (buildCharacter), 3 (store draft/materialize/reset), 6 (ClassSelection materializa). ✓
- §4 anti-colisão → não toca OriginSelection; API do SelectionStepLayout estável (só header/painel via §6, mesmas props). ✓
- §5 testes → Tasks 1, 2, 3 (node); TSX por tsc. ✓
- §6 polish (por último) → Tasks 9-12. ✓

**2. Placeholder scan:** sem TBD/"similar a"/etc. Cada passo de código tem o código real.

**3. Consistência de tipos:** `CreationStepId` (Task 1) usado em 5,7; `RaceOption`/`ClassOption`/`buildCharacter` (Task 2) em 3,6,7,8; `materializeCharacter(race, cls)`/`resetToDraft` (Task 3) em 6,7; `RailEntry` (Task 5) em 7; props `races`/`classes` do `CharacterWizard` (Task 7) casam com `CharacterSheet` (Task 8). `ChoiceListItem.badge` (Task 10) já existe no tipo. ✓
