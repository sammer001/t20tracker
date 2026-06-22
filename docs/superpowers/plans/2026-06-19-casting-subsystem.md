# Subsistema de Conjuração — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar tarefa-a-tarefa. Os passos usam checkbox (`- [ ]`).

**Goal:** Tornar o atributo-chave de conjuração uma saída do engine de grants, override-able por fonte e por magia, e implementar a query de spell — destravando classes conjuradoras e as magias raciais (Suraggel/Qareen).

**Architecture:** Grants emitem overrides (`castingAttrOverride`) e magias carregam override próprio (`castingAttr`). O `resolveGrants` coleta; o `deriveCharacter` resolve a chave por tradição com precedência *magia > override de fonte > default de classe > default de tradição* e expõe `castingKeyAttr`/`castingCd`. A view passa a ler do engine. A query de spell filtra o catálogo `SPELLS`.

**Tech Stack:** TypeScript, Vitest, Next.js. Specs: [2026-06-19-casting-subsystem-design.md](../specs/2026-06-19-casting-subsystem-design.md).

**Ordem vs. spec:** as rodadas do spec foram reagrupadas para manter `tsc` verde após cada tarefa (membro de union + handler na mesma tarefa, evitando quebrar a exaustividade do `switch`).

**Comandos:** `npx tsc --noEmit` (type-check) · `npx vitest run <arquivo>` (teste).

---

### Task 1: Override de atributo por magia (`castingAttr`)

**Files:**
- Modify: `src/types/grants.ts` (variante `spell`)
- Modify: `src/lib/engine/grants.ts` (`ResolvedGrants`, `emptyResolved`, `apply` case "spell", `mergeResolved`)
- Test: `src/lib/engine/grants.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Em `src/lib/engine/grants.test.ts`, adicionar ao final (antes do último `});` de fechamento do arquivo, dentro do escopo de topo):

```ts
describe("castingAttr (override por magia)", () => {
  it("registra o atributo-chave da magia em spellCastingAttr", () => {
    const r = resolveGrants(
      [{ type: "spell", spellId: "luz", divine: true, castingAttr: "cha" }],
      ctx({})
    );
    expect(r.spellCastingAttr["luz"]).toBe("cha");
    expect(r.grantedSpells).toContain("luz");
    expect(r.divineSpells).toContain("luz"); // divine continua roteando a tradição
  });
});
```

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `npx vitest run src/lib/engine/grants.test.ts`
Expected: FAIL — `castingAttr` não existe no tipo / `spellCastingAttr` é `undefined`.

- [ ] **Step 3: Implementar**

Em `src/types/grants.ts`, trocar a variante `spell`:

```ts
  // divine: magia divina concedida (Devoção) — tradição divina (gating de símbolo
  // sagrado). castingAttr: sobrescreve o atributo-chave SÓ desta magia (ex.: Suraggel
  // Luz com Carisma), independente da tradição. Ausente → chave da tradição.
  | { type: "spell"; spellId?: string; bonusKnown?: number; divine?: boolean; castingAttr?: AttrKey }
```

Em `src/lib/engine/grants.ts`, no `ResolvedGrants` (após `bonusSpellsKnown: number;`):

```ts
  // Override de atributo-chave por magia: spellId → atributo. Vence override de tradição.
  spellCastingAttr: Record<string, AttrKey>;
```

Em `emptyResolved()` (após `bonusSpellsKnown: 0,`):

```ts
    spellCastingAttr: {},
```

No `case "spell"`, dentro do `if (g.spellId) { ... }`, após `out.grantedSpells.push(g.spellId);`:

```ts
          if (g.castingAttr) out.spellCastingAttr[g.spellId] = g.castingAttr;
```

Em `mergeResolved`, dentro do loop `for (const p of parts)`, após `out.bonusSpellsKnown += p.bonusSpellsKnown;`:

```ts
    Object.assign(out.spellCastingAttr, p.spellCastingAttr);
```

- [ ] **Step 4: Rodar e confirmar o verde**

Run: `npx vitest run src/lib/engine/grants.test.ts`
Expected: PASS. Depois `npx tsc --noEmit` → sem erros.

- [ ] **Step 5: Commit**

```bash
git add src/types/grants.ts src/lib/engine/grants.ts src/lib/engine/grants.test.ts
git commit -m "feat(grants): castingAttr por magia em spellCastingAttr"
```

---

### Task 2: Grant `castingAttrOverride`

**Files:**
- Modify: `src/types/grants.ts` (union `Grant`)
- Modify: `src/lib/engine/grants.ts` (`ResolvedGrants`, `emptyResolved`, `apply`, `mergeResolved`)
- Test: `src/lib/engine/grants.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Adicionar em `src/lib/engine/grants.test.ts`:

```ts
describe("castingAttrOverride", () => {
  it("coleta overrides de tradição", () => {
    const r = resolveGrants(
      [{ type: "castingAttrOverride", scope: "arcana", attr: "cha" }],
      ctx({})
    );
    expect(r.castingAttrOverrides).toEqual([{ scope: "arcana", attr: "cha" }]);
  });
});
```

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `npx vitest run src/lib/engine/grants.test.ts`
Expected: FAIL — tipo `castingAttrOverride` inexistente; `castingAttrOverrides` `undefined`.

- [ ] **Step 3: Implementar**

Em `src/types/grants.ts`, adicionar ao union `Grant` (antes de `grantBundle`):

```ts
  // Sobrescreve o atributo-chave de uma tradição (ou ambas) para o personagem.
  // Emitido por caminho de classe (Arcanista→Bruxo: arcana/Cha) ou raça/poder.
  | { type: "castingAttrOverride"; scope: "arcana" | "divina" | "all"; attr: AttrKey }
```

Em `src/lib/engine/grants.ts`, no `ResolvedGrants` (após `spellCastingAttr`):

```ts
  // Overrides de chave por tradição (a precedência é resolvida no pipeline).
  castingAttrOverrides: { scope: "arcana" | "divina" | "all"; attr: AttrKey }[];
```

Em `emptyResolved()` (após `spellCastingAttr: {},`):

```ts
    castingAttrOverrides: [],
```

No `apply()`, adicionar o case antes do `case "grantBundle":`:

```ts
      case "castingAttrOverride":
        out.castingAttrOverrides.push({ scope: g.scope, attr: g.attr });
        break;
```

Em `mergeResolved`, após `Object.assign(out.spellCastingAttr, p.spellCastingAttr);`:

```ts
    out.castingAttrOverrides.push(...p.castingAttrOverrides);
```

- [ ] **Step 4: Rodar e confirmar o verde**

Run: `npx vitest run src/lib/engine/grants.test.ts`
Expected: PASS. Depois `npx tsc --noEmit` → sem erros (exaustividade do `switch` satisfeita).

- [ ] **Step 5: Commit**

```bash
git add src/types/grants.ts src/lib/engine/grants.ts src/lib/engine/grants.test.ts
git commit -m "feat(grants): grant castingAttrOverride por tradição"
```

---

### Task 3: Query de spell

**Files:**
- Modify: `src/types/grants.ts` (`EntityQuery` spell + `tradition`)
- Modify: `src/lib/engine/queryResolver.ts` (`QueryCatalogs`, case "spell")
- Modify: `src/lib/engine/grants.ts` (`ResolveContext.spells`, passagem na choice)
- Test: `src/lib/engine/queryResolver.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Em `src/lib/engine/queryResolver.test.ts`, adicionar import no topo (se ausente) e o teste:

```ts
import { SPELLS } from "../constants/spells";

describe("query de spell", () => {
  it("filtra por círculo e tradição (inclui 'ambas')", () => {
    const out = resolveEntityQuery(
      { entity: "spell", circle: 1, tradition: "arcana" },
      { items: {}, spells: SPELLS }
    );
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((g) => g.type === "spell")).toBe(true);
    // nenhuma magia exclusivamente divina entra
    const ids = out.map((g) => (g as { spellId: string }).spellId);
    const divinaPura = SPELLS.find((s) => s.tradition === "divina" && s.circle === 1);
    if (divinaPura) expect(ids).not.toContain(divinaPura.id);
  });
});
```

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `npx vitest run src/lib/engine/queryResolver.test.ts`
Expected: FAIL — `case "spell"` retorna `[]` (out.length === 0).

- [ ] **Step 3: Implementar**

Em `src/types/grants.ts`, na `EntityQuery`, trocar a linha do spell:

```ts
  | { entity: "spell"; circle?: number; school?: string[]; tradition?: SpellTradition };
```

Em `src/lib/engine/queryResolver.ts`, adicionar import:

```ts
import type { SpellDef } from "../constants/spells";
```

Adicionar a `QueryCatalogs`:

```ts
  spells?: SpellDef[];
```

Trocar o `case "spell"`:

```ts
    case "spell": {
      const spells = catalogs.spells ?? [];
      return spells
        .filter((s) => query.circle === undefined || s.circle === query.circle)
        .filter((s) => !query.school || query.school.includes(s.school))
        .filter((s) => !query.tradition || s.tradition === query.tradition || s.tradition === "ambas")
        .map((s) => ({ type: "spell", spellId: s.id }));
    }
```

Em `src/lib/engine/grants.ts`, adicionar import:

```ts
import type { SpellDef } from "../constants/spells";
```

Em `ResolveContext`, adicionar:

```ts
  spells?: SpellDef[];
```

No `case "choice"`, na chamada `resolveEntityQuery`, adicionar `spells`:

```ts
            queryOptions = resolveEntityQuery(g.query, {
              items: ctx.itemCatalog ?? {},
              powers: ctx.powerCatalog,
              spells: ctx.spells,
            });
```

- [ ] **Step 4: Rodar e confirmar o verde**

Run: `npx vitest run src/lib/engine/queryResolver.test.ts`
Expected: PASS. Depois `npx tsc --noEmit` → sem erros.

- [ ] **Step 5: Commit**

```bash
git add src/types/grants.ts src/lib/engine/queryResolver.ts src/lib/engine/grants.ts src/lib/engine/queryResolver.test.ts
git commit -m "feat(engine): implementa query de spell (círculo/escola/tradição)"
```

---

### Task 4: Resolução da chave no pipeline

**Files:**
- Modify: `src/lib/engine/character.ts` (`DeriveInput`, `DerivedCharacter`, `resolveCastingKey`, `deriveCharacter`, `useDerivedCharacter`)
- Test: `src/lib/engine/character.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Em `src/lib/engine/character.test.ts`, adicionar:

```ts
describe("atributo-chave de conjuração", () => {
  it("default: arcana=Int, divina=Wis sem override nem classe", () => {
    const d = deriveCharacter(input());
    expect(d.castingKeyAttr.arcana).toBe("int");
    expect(d.castingKeyAttr.divina).toBe("wis");
  });

  it("default de classe define a chave da tradição arcana", () => {
    const d = deriveCharacter(input({
      spellProgression: { atributoChave: "cha", conhecidasPorNivel: {}, circuloMaxPorNivel: {} },
      classSpellTradition: "arcana",
    }));
    expect(d.castingKeyAttr.arcana).toBe("cha");
  });

  it("castingAttrOverride arcana/Cha vence o default (simula Bruxo)", () => {
    const d = deriveCharacter(input({
      grants: [{ type: "castingAttrOverride", scope: "arcana", attr: "cha" }],
    }));
    expect(d.castingKeyAttr.arcana).toBe("cha");
  });

  it("castingCd usa o modificador do atributo resolvido", () => {
    // base CHA 18 → mod +4; nível 1 → cd = 10 + 0 + 4 = 14
    const d = deriveCharacter(input({
      baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 18 },
      grants: [{ type: "castingAttrOverride", scope: "arcana", attr: "cha" }],
    }));
    expect(d.castingCd.arcana).toBe(14);
  });
});
```

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `npx vitest run src/lib/engine/character.test.ts`
Expected: FAIL — `castingKeyAttr`/`castingCd`/`classSpellTradition` não existem.

- [ ] **Step 3: Implementar**

Em `src/lib/engine/character.ts`, adicionar imports (junto aos de `../constants/spells` e tipos de grants):

```ts
import { ALL_SCHOOLS, SPELLS } from "../constants/spells";
import type { Grant, AttrKey, ResolvedChoices, PendingChoice, SpellTradition } from "../../types/grants";
```

(substitui as duas linhas de import existentes correspondentes — `ALL_SCHOOLS` e a de tipos de grants — mantendo os demais símbolos.)

Adicionar `classSpellTradition` ao `DeriveInput` (após `spellProgression?`):

```ts
  // Tradição de conjuração da classe primária (para a chave default por tradição).
  classSpellTradition?: SpellTradition;
```

No `DerivedCharacter`, substituir as linhas `divineKeyAttr`/`divineCd` por:

```ts
  // Chave de conjuração resolvida por tradição (precedência no resolveCastingKey).
  castingKeyAttr: { arcana: AttrKey; divina: AttrKey };
  castingCd: { arcana: number; divina: number };
  spellCastingAttr: Record<string, AttrKey>;   // override por magia (UI da lista)
  // Aliases de compatibilidade (consumidores legados de Devoção).
  divineKeyAttr: AttrKey;
  divineCd: number;
```

Adicionar a função pura no nível do módulo (após `sumUniqueAttrMods`):

```ts
// Resolve a chave de conjuração por tradição.
// Precedência: override de fonte > default de classe > default de tradição.
function resolveCastingKey(
  resolved: ResolvedGrants,
  classKey: AttrKey | undefined,
  classTradition: SpellTradition | undefined
): { arcana: AttrKey; divina: AttrKey } {
  const key = { arcana: "int" as AttrKey, divina: DIVINE_KEY_ATTR as AttrKey };
  if (classTradition && classKey) key[classTradition] = classKey;
  for (const ov of resolved.castingAttrOverrides) {
    if (ov.scope === "all") { key.arcana = ov.attr; key.divina = ov.attr; }
    else key[ov.scope] = ov.attr;
  }
  return key;
}
```

No `deriveCharacter`, no bloco que funde `condResolved` em `resolved` (após `resolved.bonusSpellsKnown += condResolved.bonusSpellsKnown;`):

```ts
  resolved.castingAttrOverrides.push(...condResolved.castingAttrOverrides);
  Object.assign(resolved.spellCastingAttr, condResolved.spellCastingAttr);
```

Logo após a definição de `const cd = (attr: AttrKey) => ...`:

```ts
  const castingKeyAttr = resolveCastingKey(
    resolved,
    input.spellProgression?.atributoChave,
    input.classSpellTradition
  );
  const castingCd = { arcana: cd(castingKeyAttr.arcana), divina: cd(castingKeyAttr.divina) };
```

No `return { ... }`, substituir as linhas antigas `divineKeyAttr: DIVINE_KEY_ATTR,` e `divineCd: cd(DIVINE_KEY_ATTR),` por:

```ts
    castingKeyAttr,
    castingCd,
    spellCastingAttr: resolved.spellCastingAttr,
    divineKeyAttr: castingKeyAttr.divina,
    divineCd: castingCd.divina,
```

No `resolveCtx` (dentro de `deriveCharacter`), adicionar `spells`:

```ts
    spells: SPELLS,
```

Em `useDerivedCharacter`, na chamada de `deriveCharacter`, adicionar (após `spellProgression: ...`):

```ts
      classSpellTradition: primaryClass
        ? CLASS_SPELL_TRADITIONS[classSlug(primaryClass.name)]?.[0]
        : undefined,
```

- [ ] **Step 4: Rodar e confirmar o verde**

Run: `npx vitest run src/lib/engine/character.test.ts`
Expected: PASS. Depois `npx tsc --noEmit` → sem erros.

- [ ] **Step 5: Commit**

```bash
git add src/lib/engine/character.ts src/lib/engine/character.test.ts
git commit -m "feat(engine): resolveCastingKey + castingKeyAttr/castingCd no pipeline"
```

---

### Task 5: View lê a chave do engine

**Files:**
- Modify: `src/components/character-sheet/CharacterSheetView.tsx` (~linha 684-687)

- [ ] **Step 1: Implementar**

Substituir:

```ts
  const isDivine = !!derived?.hasDivineSpellcasting;
  // Magia divina força chave = Sabedoria; senão a chave da classe.
  const keyAttr: AttrKey = isDivine ? "wis" : primaryClass.primaryAttribute;
  const cd = derived ? derived.cd(keyAttr) : 10 + Math.floor(level / 2);
```

por:

```ts
  const isDivine = !!derived?.hasDivineSpellcasting;
  const tradicao = isDivine ? "divina" : "arcana";
  // Chave vem do engine (override de fonte/magia já aplicado); fallback antes da derivação.
  const keyAttr: AttrKey = derived
    ? derived.castingKeyAttr[tradicao]
    : (isDivine ? "wis" : primaryClass.primaryAttribute);
  const cd = derived ? derived.castingCd[tradicao] : 10 + Math.floor(level / 2);
```

- [ ] **Step 2: Verificar tipos e build**

Run: `npx tsc --noEmit`
Expected: sem erros.
Run: `npx vitest run`
Expected: toda a suíte verde.

- [ ] **Step 3: Commit**

```bash
git add src/components/character-sheet/CharacterSheetView.tsx
git commit -m "feat(sheet): chave/CD de conjuração lidos do engine"
```

---

### Task 6: Dados — magias raciais e caminho do Arcanista

**Files:**
- Modify: `src/lib/data/abilities.ts` (`luz-sagrada:aggelus`, `sombras-profanas:sulfure`)
- Modify: `src/lib/engine/character.ts` (`arcanePathGrants`)
- Test: `src/lib/engine/character.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Em `src/lib/engine/character.test.ts`, adicionar import e teste:

```ts
import { arcanePathGrants } from "./character";

describe("caminho do Arcanista — override de chave", () => {
  it("Bruxo emite castingAttrOverride arcana/Cha", () => {
    expect(arcanePathGrants("bruxo")).toContainEqual({
      type: "castingAttrOverride", scope: "arcana", attr: "cha",
    });
  });
  it("Mago emite castingAttrOverride arcana/Int", () => {
    expect(arcanePathGrants("mago")).toContainEqual({
      type: "castingAttrOverride", scope: "arcana", attr: "int",
    });
  });
});
```

(`arcanePathGrants` já é exportada; se o import duplicar, reutilizar o existente.)

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `npx vitest run src/lib/engine/character.test.ts`
Expected: FAIL — `arcanePathGrants` não emite `castingAttrOverride`.

- [ ] **Step 3: Implementar**

Em `src/lib/engine/character.ts`, substituir `arcanePathGrants`:

```ts
export function arcanePathGrants(path: ArcanePath, focus?: string): Grant[] {
  const grants: Grant[] = [];
  if (path === "mago") {
    grants.push(
      { type: "item", itemId: "arcana-grimorio" },
      { type: "spell", bonusKnown: 1 },
      { type: "castingAttrOverride", scope: "arcana", attr: "int" },
    );
  } else if (path === "bruxo") {
    if (focus) grants.push({ type: "item", itemId: `arcana-foco:${focus}` });
    grants.push({ type: "castingAttrOverride", scope: "arcana", attr: "cha" });
  } else if (path === "feiticeiro") {
    grants.push({ type: "castingAttrOverride", scope: "arcana", attr: "cha" });
  }
  return grants;
}
```

Em `src/lib/data/abilities.ts`, no `luz-sagrada:aggelus`, trocar a linha da magia:

```ts
          { type:"spell", spellId:"luz", divine:true, castingAttr:"cha" },
```

No `sombras-profanas:sulfure`, trocar a linha da magia:

```ts
          { type:"spell", spellId:"escuridao", divine:true, castingAttr:"int" },
```

Atualizar os comentários `// ATENÇÃO ...` dessas duas habilidades para refletir que a chave agora É modelada (remover o aviso de "não modelado").

- [ ] **Step 4: Rodar e confirmar o verde**

Run: `npx vitest run src/lib/engine/character.test.ts`
Expected: PASS. Depois `npx vitest run` (suíte completa) e `npx tsc --noEmit` → tudo verde.

- [ ] **Step 5: Commit**

```bash
git add src/lib/engine/character.ts src/lib/data/abilities.ts src/lib/engine/character.test.ts
git commit -m "feat(data): magias raciais com castingAttr + caminho do Arcanista override"
```

---

## Self-Review

**Cobertura do spec:**
- §1 (tipos) → Tasks 1, 2, 3. §2 (engine grants) → Tasks 1, 2. §3 (pipeline) → Task 4. §4 (query) → Task 3. §5 (view) → Task 5. §6 (dados) → Task 6. ✔
- Critérios de conclusão do spec ↔ testes: precedência (Task 4), query (Task 3), Suraggel/Sulfure (Task 6), `divine` mantém tradição (Task 1). ✔

**Consistência de tipos:** `castingKeyAttr`/`castingCd` (objeto `{arcana,divina}`) usados igual em character.ts e view. `SpellTradition` ("arcana"|"divina") vs `SpellDef.tradition` ("arcana"|"divina"|"ambas") — tratado no filtro da query (`=== "ambas"`). `castingAttrOverride.scope` inclui `"all"`. ✔

**Sem placeholders:** todo passo de código tem o bloco real; comandos exatos; helpers de teste (`ctx`, `input`) confirmados existentes. ✔

**Risco conhecido:** `divineKeyAttr`/`divineCd` mantidos como aliases (Task 4) para não quebrar consumidores de Devoção não auditados — limpeza futura junto da unificação legado/engine.

---

## Execution Handoff

Plano salvo. Duas opções de execução:

1. **Subagent-Driven (recomendado)** — um subagente por tarefa + review em dois estágios.
2. **Inline (executing-plans)** — execução em lote nesta sessão com checkpoints.

Qual abordagem?
