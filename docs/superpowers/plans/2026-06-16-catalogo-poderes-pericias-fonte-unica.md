# Catálogo de Poderes/Perícias como Fonte Única — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Definir cada poder e cada descrição de perícia uma única vez num catálogo, referenciado por id canônico, eliminando a redigitação entre origens.

**Architecture:** O motor (`grants.ts`) e o picker (`pickerOptions.ts`) já resolvem poder por id contra um catálogo único. Criamos `ALL_POWERS` (general + origin), separamos features exclusivas de origem com `category: "granted"` (mantém pools de query corretos), migramos as origens para ids canônicos, e convergimos `OriginSelection`+store no `buildPickerOptions`, apagando `benefitOptions`.

**Tech Stack:** Next.js 14, TypeScript, Zustand, Vitest (environment node — só `*.test.ts`, sem RTL/jsdom; TSX é verificado por `tsc --noEmit`).

**Convenção de commit do repo:** mensagens em PT, estilo `tipo(escopo): assunto`. **Regra rígida do usuário:** `git add` só dos arquivos exatos que a task toca — NUNCA `git add -A`/`.`.

**Baseline:** `npx tsc --noEmit` está limpo (0 erros) e `vitest run` passa. Qualquer erro novo é regressão.

---

## Tabela canônica de poderes (fonte da migração)

Cada `abilityId` prefixado por origem hoje vira um id canônico. **G** = Poder Geral (`general.ts`, categoria real) · **O** = exclusivo de origem (`origin.ts`, `category: "granted"`). Só `combat`/`tormenta` afetam pools de query — as demais categorias são livres.

| id canônico | Nome | Tipo | Categoria | Origens que referenciam (id antigo) |
|---|---|---|---|---|
| `sortudo` | Sortudo | G | destiny | artesao, artista |
| `vontade-de-ferro` | Vontade de Ferro | G | destiny | acolito, curandeiro, eremita, estudioso |
| `torcida` | Torcida | G | destiny | artista, circense, gladiador |
| `atraente` | Atraente | G | destiny | artista, gladiador |
| `acrobatico` | Acrobático | G | destiny | circense |
| `vitalidade` | Vitalidade | G | destiny | escravo, fazendeiro |
| `lobo-solitario` | Lobo Solitário | G | destiny | eremita, forasteiro |
| `sentidos-agucados` | Sentidos Aguçados | G | destiny | batedor |
| `medicina` | Medicina | G | destiny | curandeiro |
| `comandar` | Comandar | G | destiny | aristocrata |
| `investigador` | Investigador | G | destiny | guarda |
| `aparencia-inofensiva` | Aparência Inofensiva | G | destiny | estudioso |
| `bravura` | Bravura | G | destiny | heroi-do-povo |
| `combate-defensivo` | Combate Defensivo | G | **combat** | criminoso |
| `estilo-de-disparo` | Estilo de Disparo | G | **combat** | batedor |
| `veneficio` | Venefício | G | **combat** | assistente-de-laboratorio, criminoso |
| `membro-da-igreja` | Membro da Igreja | O | granted | acolito |
| `amigo-especial` | Amigo Especial | O | granted | amigo-dos-animais |
| `lembrancas-graduais` | Lembranças Graduais | O | granted | amnesico |
| `sangue-azul` | Sangue Azul | O | granted | aristocrata |
| `frutos-do-trabalho` | Frutos do Trabalho | O | granted | artesao |
| `dom-artistico` | Dom Artístico | O | granted | artista |
| `esse-cheiro` | Esse Cheiro... | O | granted | assistente-de-laboratorio |
| `a-prova-de-tudo` | À Prova de Tudo | O | granted | batedor |
| `confissao` | Confissão | O | granted | capanga |
| `truque-de-magica` | Truque de Mágica | O | granted | circense |
| `punguista` | Punguista | O | granted | criminoso |
| `medico-de-campo` | Médico de Campo | O | granted | curandeiro |
| `busca-interior` | Busca Interior | O | granted | eremita |
| `palpite-fundamentado` | Palpite Fundamentado | O | granted | estudioso |
| `agua-no-feijao` | Água no Feijão | O | granted | fazendeiro |
| `cultura-exotica` | Cultura Exótica | O | granted | forasteiro |
| `pao-e-circo` | Pão e Circo | O | granted | gladiador |
| `detetive` | Detetive | O | granted | guarda |
| `desejo-de-liberdade` | Desejo de Liberdade | O | granted | escravo |

**Descrições:** copie o texto do `description` que já existe em `origins.ts` para a entrada do catálogo (citado por task). Onde o `description` está vazio (`""`), **omita** o campo (ele é opcional) — o autor preenche depois nesse único lugar.

**Grants:** toda entrada migrada nasce com `grants: []`. Isso **preserva o comportamento atual** (hoje esses ids não têm `abilityDefs`, então o motor só registra a flag). Enriquecer mecânica é trabalho de conteúdo posterior, fora deste plano.

---

## Task 1: Perícias — campo `description?` + resolução no picker

**Files:**
- Modify: `src/lib/constants/skills.ts:7-12` (interface `SkillDef`)
- Modify: `src/lib/engine/queryResolver.ts:20-23` (`QueryCatalogs`)
- Modify: `src/lib/ui/pickerOptions.ts:25-43` (`grantView`)
- Test: `src/lib/ui/pickerOptions.test.ts` (criar)

- [ ] **Step 1: Escrever o teste que falha**

Criar `src/lib/ui/pickerOptions.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { buildPickerOptions } from "./pickerOptions";
import type { QueryCatalogs } from "../engine/queryResolver";
import type { PendingChoice } from "../../types/grants";

const catalogs: QueryCatalogs = {
  items: {},
  powers: [],
  skills: { Furtividade: { name: "Furtividade", attr: "dex", untrained: true, description: "Mover-se em silêncio e se esconder." } },
};

const choice: PendingChoice = {
  choiceId: "t:beneficios",
  pick: 1,
  remaining: 1,
  options: [{ type: "skill", skill: "Furtividade" }],
};

describe("buildPickerOptions — perícia resolve descrição do catálogo", () => {
  it("usa SkillDef.description e tag de atributo", () => {
    const [vm] = buildPickerOptions(choice, catalogs, []);
    expect(vm.description).toBe("Mover-se em silêncio e se esconder.");
    expect(vm.typeTag?.label).toBe("Perícia · Des");
  });
});
```

- [ ] **Step 2: Rodar o teste e ver falhar**

Run: `npx vitest run src/lib/ui/pickerOptions.test.ts`
Expected: FAIL — `vm.description` é `undefined` e label é `"Perícia"` (sem atributo). Pode também falhar a tipagem de `skills` em `QueryCatalogs`.

- [ ] **Step 3: Adicionar `description?` ao `SkillDef`**

Em `src/lib/constants/skills.ts`, na interface `SkillDef`:

```ts
export interface SkillDef {
  name: string;
  attr: AttributeKey;
  // Pode ser usada sem treinamento?
  untrained: boolean;
  // Descrição curta da perícia — fonte única (puxada pelos pickers). Opcional:
  // preenchida incrementalmente; ausente = card sem descrição.
  description?: string;
}
```

(Não preencher as 29 agora — campo opcional. O autor preenche depois neste único lugar.)

- [ ] **Step 4: Estender `QueryCatalogs` com `skills`**

Em `src/lib/engine/queryResolver.ts`, adicionar import e campo:

```ts
import type { CreationItemDef } from "../constants/items";
import type { Power } from "../../types/powers";
import type { SkillDef } from "../constants/skills";
```

```ts
export interface QueryCatalogs {
  items: Record<string, ExtendedItemDef>;
  powers?: Power[];
  skills?: Record<string, SkillDef>;
}
```

- [ ] **Step 5: `grantView` resolve perícia do catálogo**

Em `src/lib/ui/pickerOptions.ts`, importar abreviações de atributo e trocar o caso `skill`:

```ts
import { ATTR_ABBR } from "../constants/skills";
```

```ts
    case "skill": {
      const def = catalogs.skills?.[g.skill];
      const label = def ? `Perícia · ${ATTR_ABBR[def.attr]}` : "Perícia";
      return { id: g.skill, title: g.skill, description: def?.description, typeTag: { label, tone: "skill" } };
    }
```

- [ ] **Step 6: Rodar o teste e ver passar**

Run: `npx vitest run src/lib/ui/pickerOptions.test.ts`
Expected: PASS.

- [ ] **Step 7: Garantir baseline verde**

Run: `npx tsc --noEmit`
Expected: 0 erros.

- [ ] **Step 8: Commit**

```bash
git add src/lib/constants/skills.ts src/lib/engine/queryResolver.ts src/lib/ui/pickerOptions.ts src/lib/ui/pickerOptions.test.ts
git commit -m "feat(catalogo): perícia resolve descrição/atributo do catálogo no picker"
```

---

## Task 2: `ALL_POWERS` + `origin.ts` vazio + trocar consumidores

**Files:**
- Create: `src/lib/data/powers/origin.ts`
- Create: `src/lib/data/powers/index.ts`
- Modify: `src/lib/engine/character.ts:18` (import) e `:437` (uso)
- Modify: `src/components/character-sheet/PendingChoicesDrawer.tsx:7,16`

- [ ] **Step 1: Criar `origin.ts` vazio**

`src/lib/data/powers/origin.ts`:

```ts
// ============================================================
// PODERES EXCLUSIVOS DE ORIGEM — category: "granted"
// ============================================================
// Features que só existem dentro de uma origem específica. Categoria
// "granted" as mantém FORA dos pools de query (combat/tormenta).

import type { Power } from "../../../types/powers";

export const ORIGIN_POWERS: Power[] = [];
```

- [ ] **Step 2: Criar `index.ts` com `ALL_POWERS`**

`src/lib/data/powers/index.ts`:

```ts
// ============================================================
// CATÁLOGO UNIFICADO DE PODERES
// ============================================================
// ALL_POWERS alimenta o motor (abilityDefs + query) e o picker. A separação
// general/origin é por arquivo (ergonomia); a correção dos pools de query vem
// de category: "granted" nos exclusivos, não do arquivo.

import type { Power } from "../../../types/powers";
import { GENERAL_POWERS } from "./general";
import { ORIGIN_POWERS } from "./origin";

export const ALL_POWERS: Power[] = [...GENERAL_POWERS, ...ORIGIN_POWERS];

export const POWER_BY_ID: Record<string, Power> = Object.fromEntries(
  ALL_POWERS.map((p) => [p.id, p])
);
```

- [ ] **Step 3: Trocar consumidor — motor**

Em `src/lib/engine/character.ts` linha 18, trocar o import:

```ts
import { ALL_POWERS } from "../data/powers";
```

E na linha ~437, trocar o valor:

```ts
      powerCatalog: ALL_POWERS,
```

(`GENERAL_POWERS` não é mais usado neste arquivo — remover da lista de imports se estava só aqui.)

- [ ] **Step 4: Trocar consumidor — picker**

Em `src/components/character-sheet/PendingChoicesDrawer.tsx`:

```ts
import { ALL_POWERS } from "../../lib/data/powers";
```

```ts
const CATALOGS: QueryCatalogs = { items: CREATION_ITEMS as never, powers: ALL_POWERS, skills: SKILL_BY_NAME };
```

E adicionar o import de `SKILL_BY_NAME` no topo:

```ts
import { SKILL_BY_NAME } from "../../lib/constants/skills";
```

- [ ] **Step 5: Verificar baseline**

Run: `npx tsc --noEmit && npx vitest run`
Expected: 0 erros, todos os testes passam. (`ALL_POWERS` == `GENERAL_POWERS` por ora, então comportamento idêntico.)

- [ ] **Step 6: Commit**

```bash
git add src/lib/data/powers/origin.ts src/lib/data/powers/index.ts src/lib/engine/character.ts src/components/character-sheet/PendingChoicesDrawer.tsx
git commit -m "refactor(catalogo): ALL_POWERS (general+origin) alimenta motor e picker"
```

---

## Task 3: Poderes Gerais referenciados pelas origens em `general.ts`

**Files:**
- Modify: `src/lib/data/powers/general.ts:19-73` (array `GENERAL_POWERS`)

- [ ] **Step 1: Adicionar as 16 entradas General da tabela**

No array `GENERAL_POWERS` (após `magia-discreta`, antes do `]`), adicionar uma entrada por linha **G** da tabela canônica. Padrão de cada entrada:

```ts
  {
    id: "sortudo",
    name: "Sortudo",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    category: "destiny",
    prerequisites: [],
    grants: [],
  },
```

Regras ao transcrever a tabela:
- `id`, `name`, `category` vêm da tabela. `combate-defensivo`, `estilo-de-disparo`, `veneficio` usam `category: "combat"`; o resto `category: "destiny"`.
- `description`: para `veneficio` e `combate-defensivo` não há texto em origins.ts → use o placeholder `"// TODO: preencher do livro (conteúdo licenciado)."` (mesmo padrão já usado em `grantedPowers.ts`). Não invente regra.
- `prerequisites: []`, `grants: []` em todas.

Entradas a criar (16): `sortudo`, `vontade-de-ferro`, `torcida`, `atraente`, `acrobatico`, `vitalidade`, `lobo-solitario`, `sentidos-agucados`, `medicina`, `comandar`, `investigador`, `aparencia-inofensiva`, `bravura`, `combate-defensivo` (combat), `estilo-de-disparo` (combat), `veneficio` (combat).

- [ ] **Step 2: Verificar baseline**

Run: `npx tsc --noEmit && npx vitest run`
Expected: 0 erros, testes passam. (Nada referencia esses ids ainda.)

- [ ] **Step 3: Commit**

```bash
git add src/lib/data/powers/general.ts
git commit -m "feat(catalogo): Poderes Gerais usados por origens (ids canônicos)"
```

---

## Task 4: Popular `powers/origin.ts` (exclusivos, `granted`) + teste de forma

**Files:**
- Modify: `src/lib/data/powers/origin.ts`
- Test: `src/lib/data/powers/catalog.test.ts` (criar)

- [ ] **Step 1: Escrever o teste de forma que falha**

`src/lib/data/powers/catalog.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { POWER_BY_ID, ALL_POWERS } from "./index";
import { ORIGIN_POWERS } from "./origin";

describe("catálogo de poderes — forma", () => {
  it("ids canônicos esperados existem", () => {
    for (const id of ["sortudo", "vontade-de-ferro", "combate-defensivo", "membro-da-igreja", "agua-no-feijao"]) {
      expect(POWER_BY_ID[id], `faltou ${id}`).toBeDefined();
    }
  });

  it("todo poder de origin.ts é category 'granted'", () => {
    for (const p of ORIGIN_POWERS) {
      expect(p.category, `${p.id} deveria ser granted`).toBe("granted");
    }
  });

  it("não há id duplicado entre general e origin", () => {
    const ids = ALL_POWERS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/data/powers/catalog.test.ts`
Expected: FAIL — `membro-da-igreja`/`agua-no-feijao` indefinidos (origin.ts vazio).

- [ ] **Step 3: Popular `ORIGIN_POWERS` com as 19 entradas O da tabela**

Em `src/lib/data/powers/origin.ts`, preencher o array. Padrão de cada entrada:

```ts
  {
    id: "membro-da-igreja",
    name: "Membro da Igreja",
    description: "Você consegue hospedagem e informação em qualquer templo de sua divindade, para você e seus aliados.",
    category: "granted",
    prerequisites: [],
    grants: [],
  },
```

Regras ao transcrever:
- `id`, `name` da tabela; `category: "granted"` em todas; `prerequisites: []`, `grants: []`.
- `description`: **copiar o texto que já existe** no `benefitOptions` correspondente em `src/lib/constants/origins.ts`. Origens com texto: `membro-da-igreja` (acolito), `amigo-especial` (amigo-dos-animais), `lembrancas-graduais` (amnesico), `sangue-azul` (aristocrata), `frutos-do-trabalho` (artesao), `dom-artistico` (artista), `esse-cheiro` (assistente), `a-prova-de-tudo` (batedor), `confissao` (capanga), `truque-de-magica` (circense), `punguista` (criminoso), `medico-de-campo` (curandeiro), `busca-interior` (eremita), `palpite-fundamentado` (estudioso), `agua-no-feijao` (fazendeiro), `cultura-exotica` (forasteiro), `pao-e-circo` (gladiador), `detetive` (guarda), `desejo-de-liberdade` (escravo).
- Onde o texto em origins.ts estiver vazio, omitir `description`.

19 entradas: `membro-da-igreja`, `amigo-especial`, `lembrancas-graduais`, `sangue-azul`, `frutos-do-trabalho`, `dom-artistico`, `esse-cheiro`, `a-prova-de-tudo`, `confissao`, `truque-de-magica`, `punguista`, `medico-de-campo`, `busca-interior`, `palpite-fundamentado`, `agua-no-feijao`, `cultura-exotica`, `pao-e-circo`, `detetive`, `desejo-de-liberdade`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/data/powers/catalog.test.ts`
Expected: PASS.

- [ ] **Step 5: Verificar baseline**

Run: `npx tsc --noEmit && npx vitest run`
Expected: 0 erros, todos passam.

- [ ] **Step 6: Commit**

```bash
git add src/lib/data/powers/origin.ts src/lib/data/powers/catalog.test.ts
git commit -m "feat(catalogo): features exclusivas de origem (category granted)"
```

---

## Task 5: Migrar `origins.ts` para ids canônicos + teste de paridade

Migra `grants` e `benefitOptions` **juntos** para ids canônicos (mantendo-os sincronizados). Mantém `benefitOptions` funcionando como fonte da UI até a Task 6 — software permanece funcionando.

**Files:**
- Modify: `src/lib/constants/origins.ts` (todas as ~20 origens preenchidas)
- Test: `src/lib/data/powers/parity.test.ts` (criar)

- [ ] **Step 1: Escrever o teste de paridade que falha**

`src/lib/data/powers/parity.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { ORIGINS } from "../../constants/origins";
import { POWER_BY_ID } from "./index";

describe("paridade origem → catálogo de poderes", () => {
  for (const origin of ORIGINS) {
    it(`${origin.id}: todo abilityId referenciado existe no catálogo`, () => {
      for (const g of origin.grants ?? []) {
        if (g.type !== "choice") continue;
        for (const opt of g.options) {
          if (opt.type === "ability") {
            expect(POWER_BY_ID[opt.abilityId], `${origin.id} → ${opt.abilityId} órfão`).toBeDefined();
          }
        }
      }
    });
  }
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/data/powers/parity.test.ts`
Expected: FAIL — ids antigos (`acolito-vontade-de-ferro`, `artesao-sortudo`…) não existem em `POWER_BY_ID`.

- [ ] **Step 3: Substituir os ids nas `options` dos choices `:beneficios`**

Em `src/lib/constants/origins.ts`, em cada origem, trocar `{ type: "ability", abilityId: "<antigo>" }` pelo id canônico da tabela. Exemplo (artesão):

```ts
        options: [
          { type: "skill", skill: "Ofício" },
          { type: "skill", skill: "Vontade" },
          { type: "ability", abilityId: "frutos-do-trabalho" },
          { type: "ability", abilityId: "sortudo" },
        ],
```

Aplicar a TODAS as origens preenchidas conforme a coluna "Origens que referenciam" da tabela. As opções `skill` e os choices com `query` (`:item-inicial`, `:poder-combate`, `:poder-tormenta`, `:arma-marcial`, `:animal`) **não mudam**.

- [ ] **Step 4: Sincronizar os `id` em `benefitOptions` (shim até a Task 6)**

Na mesma origem, trocar o `id` de cada `benefitOptions` do tipo `power` para o id canônico (os do tipo `skill` não mudam — a store usa `name` para perícia). Exemplo (artesão):

```ts
    benefitOptions: [
      { id: "artesao-oficio", name: "Ofício", type: "skill", description: "" },
      { id: "artesao-vontade", name: "Vontade", type: "skill", description: "" },
      { id: "frutos-do-trabalho", name: "Frutos do Trabalho", type: "power", description: "Quando passa em um teste de Ofício para Sustento, você recebe o dobro do dinheiro." },
      { id: "sortudo", name: "Sortudo", type: "power", description: "" },
    ],
```

Isso mantém `toggleOriginBenefit` (que grava `{ ability: benefit.id }`) consistente com os `grants` (que agora usam o id canônico). Software continua funcionando.

- [ ] **Step 5: Rodar a paridade e ver passar**

Run: `npx vitest run src/lib/data/powers/parity.test.ts`
Expected: PASS — todas as origens cobertas.

- [ ] **Step 6: Verificar baseline + fluxo**

Run: `npx tsc --noEmit && npx vitest run`
Expected: 0 erros, todos passam.

- [ ] **Step 7: Commit**

```bash
git add src/lib/constants/origins.ts src/lib/data/powers/parity.test.ts
git commit -m "refactor(origens): referenciar poderes por id canônico + teste de paridade"
```

---

## Task 6: Convergir `OriginSelection`+store no `buildPickerOptions` e remover `benefitOptions`

**Files:**
- Modify: `src/lib/constants/origins.ts` (remover `benefitOptions` + tipo `OriginBenefit` + `BenefitType`)
- Modify: `src/lib/engine/sources.ts:104-134` (remover fallback)
- Modify: `src/store/character-store.ts:495-520` (`toggleOriginBenefit`)
- Modify: `src/components/character-sheet/OriginSelection.tsx` (render via `buildPickerOptions`)

- [ ] **Step 1: Remover fallback de `benefitOptions` em `sources.ts`**

Em `src/lib/engine/sources.ts`, simplificar `originGrants` (origens sem `grants` apenas não emitem choice de benefício):

```ts
export function originGrants(origin: OriginDef): Grant[] {
  const grants: Grant[] = [...(origin.grants ?? [])];
  for (const itemName of origin.grantedItems) {
    grants.push({ type: "item", itemId: itemName });
  }
  return grants;
}
```

- [ ] **Step 2: `toggleOriginBenefit` mapeia o grant das `options` do choice**

Em `src/store/character-store.ts`, trocar o corpo de `toggleOriginBenefit` (a `grantKey` local em `:131` continua válida):

```ts
    toggleOriginBenefit: (benefitId) =>
      set((state) => {
        if (!state.origin) return;
        const originDef = ORIGIN_BY_ID[state.origin];
        const choiceId = `${state.origin}:beneficios`;
        const choice = originDef?.grants?.find(
          (g) => g.type === "choice" && g.choiceId === choiceId
        );
        if (!choice || choice.type !== "choice") return;

        const grant = choice.options.find((o) => grantKey(o) === benefitId);
        if (!grant) return;

        const current = state.resolvedChoices[choiceId] ?? [];
        const key = grantKey(grant);
        const isSelected = current.some((g) => grantKey(g) === key);

        if (isSelected) {
          state.resolvedChoices[choiceId] = current.filter((g) => grantKey(g) !== key);
        } else {
          if (current.length >= choice.pick) return;
          state.resolvedChoices[choiceId] = [...current, grant];
        }
      }),
```

- [ ] **Step 3: `OriginSelection` renderiza via `buildPickerOptions`**

Em `src/components/character-sheet/OriginSelection.tsx`, substituir `benefitVm`/`benefitOptions.map` pelo caminho do picker. Imports no topo:

```ts
import { ORIGINS, ORIGIN_BY_ID } from "../../lib/constants/origins";
import { SKILL_BY_NAME } from "../../lib/constants/skills";
import { CREATION_ITEMS } from "../../lib/constants/items";
import { ALL_POWERS } from "../../lib/data/powers";
import { buildPickerOptions, type OptionVM } from "../../lib/ui/pickerOptions";
import type { QueryCatalogs } from "../../lib/engine/queryResolver";
import type { Grant, PendingChoice } from "../../types/grants";
import { OptionCard } from "../ui/OptionCard";
import { SelectionStepLayout } from "./SelectionStepLayout";
import { ChoiceList, type ChoiceListItem } from "../ui/ChoiceList";
import { useCharacterStore, useAllTrainedSkills } from "../../store/character-store";
```

Remover os imports de `OriginBenefit`, `SKILL_BY_NAME as ATTR…` antigos e o helper `benefitVm`. Dentro do componente, montar os VMs a partir do choice `:beneficios` da origem:

```ts
  const CATALOGS: QueryCatalogs = { items: CREATION_ITEMS as never, powers: ALL_POWERS, skills: SKILL_BY_NAME };

  const selectedIds = selectedGrants.map((g) =>
    g.type === "ability" ? g.abilityId : g.type === "skill" ? g.skill : ""
  );

  const beneficios = selectedOrigin?.grants?.find(
    (g): g is Extract<Grant, { type: "choice" }> =>
      g.type === "choice" && g.choiceId === `${origin}:beneficios`
  );

  const benefitVms: OptionVM[] = beneficios
    ? buildPickerOptions(
        {
          choiceId: beneficios.choiceId,
          pick: beneficios.pick,
          remaining: beneficios.pick - selectedGrants.length,
          options: beneficios.options.filter(
            (o) => !(o.type === "skill" && allTrainedSkills.includes(o.skill))
          ),
          collidingSkills: beneficios.options
            .filter((o) => o.type === "skill" && allTrainedSkills.includes(o.skill))
            .map((o) => (o as Extract<Grant, { type: "skill" }>).skill),
        } as PendingChoice,
        CATALOGS,
        selectedIds
      )
    : [];
```

E no JSX do `detail`, trocar o `.map` dos benefícios:

```tsx
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {benefitVms.map((vm) => (
                  <OptionCard key={vm.id} vm={vm} onClick={() => toggleOriginBenefit(vm.id)} />
                ))}
              </div>
```

(`vm.id` é o `abilityId`/nome-de-perícia — exatamente o que `toggleOriginBenefit` espera, pois `grantKey` produz o mesmo valor.)

- [ ] **Step 4: Remover `benefitOptions`, `OriginBenefit` e `BenefitType` de `origins.ts`**

Em `src/lib/constants/origins.ts`:
- Apagar a interface `OriginBenefit` e o tipo `BenefitType` (linhas 19-26).
- Em `OriginDef`, remover o campo `benefitOptions: OriginBenefit[]`.
- Apagar o array `benefitOptions: [...]` de cada origem (as 20 preenchidas e as 14 stub).

- [ ] **Step 5: Verificar baseline (TSX via tsc)**

Run: `npx tsc --noEmit && npx vitest run`
Expected: 0 erros (qualquer referência remanescente a `benefitOptions`/`OriginBenefit` aparece aqui), todos os testes passam.

- [ ] **Step 6: Commit**

```bash
git add src/lib/constants/origins.ts src/lib/engine/sources.ts src/store/character-store.ts src/components/character-sheet/OriginSelection.tsx
git commit -m "refactor(origens): OriginSelection deriva do catálogo; remove benefitOptions"
```

---

## Task 7: Verificação final

- [ ] **Step 1: Suite completa + tipos**

Run: `npx tsc --noEmit && npx vitest run`
Expected: 0 erros de tipo; todos os testes (incl. `parity`, `catalog`, `pickerOptions`) verdes.

- [ ] **Step 2: Conferir que `benefitOptions` sumiu do código-fonte**

Run: `git grep -n "benefitOptions\|OriginBenefit" -- src/`
Expected: nenhum resultado em `src/` (só docs/specs/plans podem citar).

- [ ] **Step 3: Fumaça no fluxo de Origem (manual, se rodando o app)**

Abrir a criação de personagem, escolher uma origem com poder compartilhado (ex.: Artesão → Sortudo), confirmar que o card mostra nome/descrição do catálogo e que selecionar 2 benefícios habilita o "Confirmar". Conferir que Capanga/Guarda mostram o pool de "poder de combate" sem vazar features `granted`.

---

## Self-Review (executado pelo autor do plano)

**1. Cobertura do spec:**
- §1 catálogo por id canônico → Tasks 2,3,4 (general+origin+index, ALL_POWERS nos consumidores). ✓
- §1 categoria `granted` mantém pools → Task 4 (entradas granted) + teste de forma; pools intactos pois resolver não muda. ✓
- §2 perícia com descrição 1× → Task 1. ✓
- §3 origem = uma declaração (remove benefitOptions, converge OriginSelection+store, remove fallback sources) → Tasks 5 (migração+shim) e 6 (convergência+remoção). ✓
- §4 testes (paridade id órfão, categoria granted, tsc+vitest) → Tasks 4,5,7. ✓

**2. Placeholder scan:** os `// TODO` em `description` são valores de DADOS intencionais (padrão já existente em `grantedPowers.ts`), não passos vagos do plano. Cada passo tem código/comando concreto. ✓

**3. Consistência de tipos:** `QueryCatalogs.skills` (Task 1) é consumido em Tasks 2 e 6; `ALL_POWERS`/`POWER_BY_ID` (Task 2) usados em 3,4,5,6; `grantKey` reusada da store existente; `OptionVM.id` == `grantKey(grant)` garante o casamento `toggleOriginBenefit(vm.id)`. ✓
