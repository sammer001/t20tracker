# Cutover do Catálogo de Classes — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tornar o catálogo de classes (`src/lib/data/classes/*.ts` → `getClassGrants`) a fonte VIVA de derivação na criação de personagem, no lugar da fonte legada (`CLASS_ABILITIES` → `classGrants`), sem nenhuma regressão.

**Architecture:** O motor de derivação (`collectGrants` em `character.ts`) hoje monta os grants da classe via `classGrants(cls)`, que itera `CLASS_ABILITIES` + lê `cls.proficiencies` do banco + injeta `CLASS_SPELL_TRADITIONS`. O cutover troca essa única chamada por `getClassGrants(name, level)`, que deriva tudo do `ClassDef.grantsByLevel` do catálogo. A UI de escolhas (`ClassAbilitiesManager`) **não muda**: ela continua dirigida por `CLASS_ABILITIES` + `classAbilitiesChoices.isFinalized`, e a ponte com o motor continua sendo o `resolvedChoices[choiceId]` (mesmos `choiceId` nas duas fontes). Antes do swap, o catálogo precisa virar um SUPERSET da fonte legada (portar 3 habilidades que só existem no legado) e ganhar uma rede de teste de paridade.

**Tech Stack:** TypeScript, Vitest (testes colocados `*.test.ts`, descrições em PT, estilo fábrica), Next.js App Router, Zustand+Immer (store). Sem novas dependências.

---

## Contexto crítico (ler antes de executar)

**Por que NÃO é um swap de 1 linha:** o catálogo `grantsByLevel` ainda NÃO emite tudo que `classGrants` emite. Comparação fonte-a-fonte (nível 1):

| Classe | Legado (`CLASS_ABILITIES`/`classGrants`) | Catálogo (`grantsByLevel`) | Situação |
|---|---|---|---|
| guerreiro | `guerreiro-ataque-especial`, `guerreiro-aparar` | idem **+ skillChoice** (Luta/Pontaria) | catálogo já é superset |
| barbaro | `furia` | `{}` | **REGRESSÃO — portar Fúria** |
| ladino | `ladino-ataque-furtivo`, `ladino-especialista` | `{}` | **REGRESSÃO — portar as 2** |
| bardo | choice `bardo-escolas` | choice `bardo-escolas` (idêntico) | paridade ✓ |
| druida | choice `druida-escolas` | choice `druida-escolas` (idêntico) | paridade ✓ |
| clerigo | spellAccess `divina` (via `CLASS_SPELL_TRADITIONS`) | spellAccess `divina` + 2 abilities | catálogo é superset ✓ |
| arcanista | spellAccess `arcana` + choice `arcanista-caminho` | idem | paridade ✓ |
| bucaneiro/cacador/nobre | (vazio) | skillChoice | catálogo adiciona ✓ |
| cavaleiro/inventor/lutador/paladino | (vazio) | `{}` | paridade ✓ |

**A ressalva que o usuário precisa saber (escopo):** depois do swap, os `skillChoice` de guerreiro/bucaneiro/caçador/nobre passam a gerar um `pendingChoice` (Luta-ou-Pontaria etc.). **Hoje NÃO existe widget que resolva um `skillChoice` genérico** — a UI de escolhas é dirigida por `CLASS_ABILITIES` (que não tem entrada pra eles) e o gate do wizard (`canContinue`) ignora `pendingChoices`. Resultado: o `pendingChoice` é **inerte** — não trava o salvar, não aparece em lugar nenhum, e a perícia simplesmente não é escolhida. **Este plano entrega o cutover de derivação (sem regressão) e deixa o widget de `skillChoice` como follow-up documentado.** Quem quiser o seletor Luta/Pontaria visível na criação precisa da fatia seguinte (ver "Follow-up" no fim).

**O que o cutover NÃO toca (decisão de blast-radius mínimo):**
- `pmAttr`/PV/PM por nível continuam vindo do banco (`primaryClass.primaryAttribute`, `c.class.manaPerLevel`), como hoje. O catálogo só assume a emissão de **grants** (proficiências + habilidades + spellAccess).
- `classGrants` (legado) e `sources.test.ts` PERMANECEM — `classGrants` vira a referência da rede de paridade.
- A UI (`ClassAbilitiesManager`, `SpellbookSelection`, `DevotionSelection`) não muda.

## File Structure

- **Create:** `src/lib/data/classes/catalog-parity.test.ts` — rede de paridade: para todas as 14 classes, o agregado resolvido do catálogo (`abilities` + `spellAccessRules`) é superset do legado.
- **Modify:** `src/lib/data/classes/barbaro.ts` — portar `furia` para `grantsByLevel[1]`.
- **Modify:** `src/lib/data/classes/ladino.ts` — portar `ladino-ataque-furtivo` + `ladino-especialista` para `grantsByLevel[1]`.
- **Modify:** `src/lib/engine/character.ts` — `collectGrants`: aceitar `primaryClassLevel`, trocar `classGrants(args.primaryClass)` por `getClassGrants(args.primaryClass.name, level)`; atualizar o chamador em `useDerivedCharacter`.
- **Modify:** `src/lib/engine/character.test.ts` — testes do swap vivo (Guerreiro ganha skillChoice; Bárbaro mantém Fúria; Clérigo/Arcanista sem regressão).

---

### Task 1: Rede de paridade + portar as 3 habilidades faltantes

**Files:**
- Create: `src/lib/data/classes/catalog-parity.test.ts`
- Modify: `src/lib/data/classes/barbaro.ts:17`
- Modify: `src/lib/data/classes/ladino.ts:35`

- [ ] **Step 1: Escrever o teste de paridade (falhando)**

Create `src/lib/data/classes/catalog-parity.test.ts`:

```ts
// ============================================================
// REDE DE PARIDADE — catálogo ⊇ fonte legada (pré-cutover)
// ============================================================
//
// O cutover só é seguro se getClassGrants (catálogo) emitir, no mínimo,
// TODAS as habilidades e regras de spellAccess que classGrants (legado,
// CLASS_ABILITIES) emite. O catálogo pode emitir MAIS (skillChoice,
// fixedSkills) — isso é aditivo. Este teste falha se algo do legado sumir.

import { describe, it, expect } from "vitest";
import type { Class } from "../../../types/index";
import { classGrants } from "../../engine/sources";
import { resolveGrants } from "../../engine/grants";
import { getClassGrants, CLASS_DEFS } from "./index";

// Mock mínimo: classGrants legado só lê name + proficiencies. Passamos
// proficiencies vazio porque comparamos abilities/spellAccess, não proficiências
// (estas o catálogo assume como fonte da verdade — ver audit-inputs.ts).
function mockClass(name: string): Class {
  return { name, proficiencies: [] } as unknown as Class;
}

const ctx = { level: 1 };

// Chave estável de uma regra de spellAccess (tradições + escolas, ordenadas).
function spellAccessKey(r: { traditions: string[]; schools?: string[] }): string {
  return `${[...r.traditions].sort().join("+")}|${(r.schools ?? []).slice().sort().join(",")}`;
}

describe("catálogo de classes ⊇ fonte legada (abilities + spellAccess)", () => {
  for (const slug of Object.keys(CLASS_DEFS)) {
    const def = CLASS_DEFS[slug];

    it(`${def.name}: catálogo cobre todas as habilidades do legado`, () => {
      const legacy = resolveGrants(classGrants(mockClass(def.name)), ctx);
      const catalog = resolveGrants(getClassGrants(def.name, 1), ctx);
      for (const ability of legacy.abilities) {
        expect(catalog.abilities.has(ability)).toBe(true);
      }
    });

    it(`${def.name}: catálogo cobre todas as regras de spellAccess do legado`, () => {
      const legacy = resolveGrants(classGrants(mockClass(def.name)), ctx);
      const catalog = resolveGrants(getClassGrants(def.name, 1), ctx);
      const catalogKeys = new Set(catalog.spellAccessRules.map(spellAccessKey));
      for (const rule of legacy.spellAccessRules) {
        expect(catalogKeys.has(spellAccessKey(rule))).toBe(true);
      }
    });
  }
});
```

- [ ] **Step 2: Rodar o teste e confirmar que FALHA**

Run: `npx vitest run src/lib/data/classes/catalog-parity.test.ts`
Expected: FAIL — `Bárbaro: catálogo cobre todas as habilidades do legado` (espera `furia`) e `Ladino: ...` (espera `ladino-ataque-furtivo`, `ladino-especialista`). As demais 12 classes PASSAM.

- [ ] **Step 3: Portar Fúria para o Bárbaro**

Em `src/lib/data/classes/barbaro.ts`, trocar a linha do `grantsByLevel` vazio:

```ts
    grantsByLevel: {
      // Fúria: definição (texto/PM) permanece em CLASS_ABILITIES; aqui o catálogo
      // só EMITE o grant da habilidade (mesmo abilityId que a fonte legada).
      1: [{ type: "ability", abilityId: "furia" }],
    }, // TODO: habilidades de níveis 2+ conforme o livro
```

(Substitui exatamente `    grantsByLevel: {}, // TODO: Fúria e demais habilidades de nível`.)

- [ ] **Step 4: Portar Ataque Furtivo + Especialista para o Ladino**

Em `src/lib/data/classes/ladino.ts`, trocar a linha do `grantsByLevel` vazio:

```ts
    grantsByLevel: {
      // Definições (texto, choiceType "skills" do Especialista) ficam em
      // CLASS_ABILITIES; aqui o catálogo EMITE os grants. A sub-escolha das 2
      // perícias do Especialista continua na UI (SkillsChoice), via mesmo id.
      1: [
        { type: "ability", abilityId: "ladino-ataque-furtivo" },
        { type: "ability", abilityId: "ladino-especialista" },
      ],
    }, // TODO: habilidades de níveis 2+ conforme o livro
```

(Substitui exatamente `    grantsByLevel: {}, // TODO: Ataque Furtivo/Especialista (hoje em CLASS_ABILITIES) na virada do catálogo`.)

- [ ] **Step 5: Rodar o teste e confirmar que PASSA**

Run: `npx vitest run src/lib/data/classes/catalog-parity.test.ts`
Expected: PASS — 28 testes (14 classes × 2).

- [ ] **Step 6: Commit**

```bash
git add src/lib/data/classes/catalog-parity.test.ts src/lib/data/classes/barbaro.ts src/lib/data/classes/ladino.ts
git commit -m "test(catalog): rede de paridade catálogo⊇legado + porta Fúria/Ataque Furtivo/Especialista"
```

---

### Task 2: Trocar a fonte viva de derivação (collectGrants → catálogo)

**Files:**
- Modify: `src/lib/engine/character.ts:315-345` (assinatura + corpo de `collectGrants`)
- Modify: `src/lib/engine/character.ts:368-375` (chamador em `useDerivedCharacter`)
- Test: `src/lib/engine/character.test.ts`

- [ ] **Step 1: Escrever os testes do swap (falhando)**

Adicionar ao fim de `src/lib/engine/character.test.ts` (ajustar o import de `collectGrants` se o arquivo ainda não o importa):

```ts
import { collectGrants } from "./character";
import { resolveGrants } from "./grants";
import type { Class } from "../../types/index";

function mockClass(name: string): Class {
  return { name, proficiencies: [] } as unknown as Class;
}

describe("collectGrants — cutover para o catálogo de classes", () => {
  it("Guerreiro: skillChoice Luta/Pontaria vira pendingChoice (vinda do catálogo)", () => {
    const grants = collectGrants({ primaryClass: mockClass("Guerreiro"), primaryClassLevel: 1 });
    const resolved = resolveGrants(grants, { level: 1 });
    const ids = resolved.pendingChoices.map((p) => p.choiceId);
    expect(ids).toContain("guerreiro-pericia-combate");
  });

  it("Guerreiro: mantém as habilidades de combate (sem regressão)", () => {
    const grants = collectGrants({ primaryClass: mockClass("Guerreiro"), primaryClassLevel: 1 });
    const resolved = resolveGrants(grants, { level: 1 });
    expect(resolved.abilities.has("guerreiro-ataque-especial")).toBe(true);
    expect(resolved.abilities.has("guerreiro-aparar")).toBe(true);
  });

  it("Bárbaro: mantém Fúria via catálogo", () => {
    const grants = collectGrants({ primaryClass: mockClass("Bárbaro"), primaryClassLevel: 1 });
    const resolved = resolveGrants(grants, { level: 1 });
    expect(resolved.abilities.has("furia")).toBe(true);
  });

  it("Clérigo: mantém acesso à lista divina (sem regressão)", () => {
    const grants = collectGrants({ primaryClass: mockClass("Clérigo"), primaryClassLevel: 1 });
    const resolved = resolveGrants(grants, { level: 1 });
    const hasDivina = resolved.spellAccessRules.some((r) => r.traditions.includes("divina"));
    expect(hasDivina).toBe(true);
  });

  it("Arcanista: mantém o Caminho do Arcanista como escolha (sem regressão)", () => {
    const grants = collectGrants({ primaryClass: mockClass("Arcanista"), primaryClassLevel: 1 });
    const resolved = resolveGrants(grants, { level: 1 });
    const ids = resolved.pendingChoices.map((p) => p.choiceId);
    expect(ids).toContain("arcanista-caminho");
  });
});
```

- [ ] **Step 2: Rodar e confirmar que FALHA no teste do Guerreiro**

Run: `npx vitest run src/lib/engine/character.test.ts`
Expected: FAIL em "Guerreiro: skillChoice Luta/Pontaria vira pendingChoice" — o código atual usa `classGrants` (legado), que não tem o `skillChoice`, então `guerreiro-pericia-combate` não aparece. Os demais 4 passam (são guardas de não-regressão que já valem com o legado).

- [ ] **Step 3: Trocar a assinatura e o corpo de `collectGrants`**

Em `src/lib/engine/character.ts`, o import de `getClassDef` já existe (linha 49). Atualizar para incluir `getClassGrants`:

```ts
import { getClassDef, getClassGrants } from "../data/classes";
```

Na assinatura de `collectGrants` (após `primaryClass?: Class;`), adicionar o nível:

```ts
export function collectGrants(args: {
  race?: Race;
  primaryClass?: Class;
  primaryClassLevel?: number;
  originId?: string | null;
  equippedItems?: Item[];
  devotion?: DevotionState | null;
  hasHolySymbol?: boolean;
}): Grant[] {
```

Trocar a linha da classe (atual `if (args.primaryClass) grants.push(...classGrants(args.primaryClass));`):

```ts
  // Cutover (Parte A): a classe agora deriva do catálogo (ClassDef.grantsByLevel)
  // em vez de iterar CLASS_ABILITIES. classGrants (legado) permanece como
  // referência da rede de paridade (catalog-parity.test.ts).
  if (args.primaryClass) {
    grants.push(...getClassGrants(args.primaryClass.name, args.primaryClassLevel ?? 1));
  }
```

- [ ] **Step 4: Atualizar o chamador em `useDerivedCharacter`**

Em `src/lib/engine/character.ts`, no bloco `const grants = collectGrants({ ... })` (linha ~368), adicionar o nível da classe primária a partir do `character`:

```ts
    const primaryClassLevel = character.classes[0]?.classLevel ?? character.level;

    const grants = collectGrants({
      race: character.race,
      primaryClass,
      primaryClassLevel,
      originId: origin,
      equippedItems: equippedDomain,
      devotion,
      hasHolySymbol: holySymbol,
    });
```

- [ ] **Step 5: Limpar o import legado, se virou não-usado**

`classGrants` ainda é importado em `character.ts` (linha 26). Após o swap, ele NÃO é mais chamado em `character.ts`. Remover `classGrants` da lista de imports vindos de `./sources` em `character.ts` (mantê-lo em `sources.ts` e em `sources.test.ts`/`catalog-parity.test.ts`). Rodar `npx tsc --noEmit` para confirmar que nenhum outro uso quebrou.

Run: `npx tsc --noEmit`
Expected: 0 erros.

- [ ] **Step 6: Rodar os testes do swap e confirmar que PASSAM**

Run: `npx vitest run src/lib/engine/character.test.ts`
Expected: PASS — os 5 testes novos verdes (Guerreiro agora tem o `skillChoice`; Bárbaro/Clérigo/Arcanista sem regressão).

- [ ] **Step 7: Commit**

```bash
git add src/lib/engine/character.ts src/lib/engine/character.test.ts
git commit -m "feat(engine): cutover — collectGrants deriva a classe do catálogo (getClassGrants)"
```

---

### Task 3: Verificação completa (suíte + harness de auditoria + tsc/build)

**Files:** nenhum (só verificação).

- [ ] **Step 1: Suíte completa de testes**

Run: `npx vitest run src`
Expected: PASS — 122 testes anteriores + 28 (paridade) + 5 (swap) = 155, todos verdes. Se algum teste antigo quebrar, é regressão real do cutover — investigar antes de prosseguir.

- [ ] **Step 2: Harness de auditoria de inputs (caminho do catálogo end-to-end)**

Run: `npx tsx scripts/audit-inputs.ts`
Expected: `✅ Modelo de inputs COMPLETO` — exit 0. (Já roda `getClassGrants`; confirma que o caminho vivo + catálogo deriva Guerreiro/Clérigo/Arcanista/Goblin corretamente: Defesa, proficiências, magia divina, Grimório.)

- [ ] **Step 3: Type-check + build de produção**

Run: `npx tsc --noEmit`
Expected: 0 erros.

Run: `npm run build`
Expected: build conclui sem erros (baseline de `MEMORY.md`: build passa limpo).

- [ ] **Step 4: Walkthrough manual (gate humano, fora do TDD)**

No app local (`npm run dev`), criar uma ficha de cada arquétipo e conferir que o cutover não regrediu nada visível:
- **Guerreiro Anão** — proficiências (armadura pesada+escudo), Ataque Especial/Aparar nos cards. (O seletor Luta/Pontaria NÃO aparece ainda — esperado, ver Follow-up.)
- **Bárbaro** — Fúria presente.
- **Ladino** — Ataque Furtivo + Especialista (escolha de 2 perícias treinadas) funcionando.
- **Clérigo** — exige Devoção; grimório divino filtrado.
- **Arcanista (Mago)** — Caminho do Arcanista sela; Grimório no inventário; +1 magia.
- **Bardo/Druida** — escolha travada de 3 escolas; grimório filtrado por escola/tradição.

- [ ] **Step 5: Commit do plano (se ainda não versionado)**

```bash
git add docs/superpowers/plans/2026-06-10-cutover-catalogo-classe.md
git commit -m "docs(plan): plano do cutover do catálogo de classes"
```

---

## Follow-up (FORA deste plano — fatia seguinte)

**Widget de `skillChoice` genérico.** Para o seletor "Luta ou Pontaria" (guerreiro), "perícia de combate" (bucaneiro/caçador) e "perícia social" (nobre) aparecerem na criação, a `ClassAbilitiesManager` precisa passar a renderizar escolhas a partir de `resolved.pendingChoices` (motor) — não só de `CLASS_ABILITIES`. Hoje, pós-cutover, esses `pendingChoice` são inertes (não travam, não aparecem). É a próxima fatia natural: um renderizador de `pendingChoice` do tipo perícia + ponte para `resolvedChoices`, reusando o padrão do `SpellSchoolsChoice`.

## Self-Review

- **Cobertura do escopo:** o objetivo (catálogo vira fonte viva de grants da classe) é entregue pela Task 2; as regressões identificadas (Fúria, Ataque Furtivo, Especialista) são fechadas pela Task 1 e protegidas pela rede de paridade; a Task 3 valida suíte + harness + build. ✓
- **Sem placeholders:** todos os passos têm código/comando exatos e saída esperada. ✓
- **Consistência de tipos/nomes:** `getClassGrants(name, level)`, `collectGrants({ primaryClassLevel })`, `guerreiro-pericia-combate`, `furia`, `ladino-ataque-furtivo`, `ladino-especialista` batem com os arquivos lidos (`index.ts`, `guerreiro.ts`, `CLASS_ABILITIES`). ✓
- **Ressalva de escopo declarada:** o widget de `skillChoice` é explicitamente follow-up, e o `pendingChoice` inerte é documentado como comportamento esperado (não bug). ✓
