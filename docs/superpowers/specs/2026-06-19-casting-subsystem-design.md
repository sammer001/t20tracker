# Subsistema de Conjuração — Design Spec

**Data:** 2026-06-19
**Escopo:** Tornar o atributo-chave de conjuração uma saída de primeira classe do engine de grants (substituindo a lógica hardcoded na view), desacoplar tradição de atributo, permitir override por fonte e por magia, e implementar a query de spell.
**Fora de escopo:** Conjuração multiclasse (chave por classe); desconto recorrente "-1 PM ao aprender de novo"; cálculo de dano de arma; aposentadoria do `computeCharacterStats` legado.

---

## Contexto

O atributo-chave de conjuração **não existe no engine**. É calculado na view, em [CharacterSheetView.tsx:686](../../../src/components/character-sheet/CharacterSheetView.tsx):

```ts
const keyAttr = isDivine ? "wis" : primaryClass.primaryAttribute;
```

Problemas:
- **Divino = sempre WIS** hardcoded (`DIVINE_KEY_ATTR = "wis"` em [devotion.ts:22](../../../src/lib/engine/devotion.ts)). Conflui tradição com atributo.
- **Arcano = `primaryAttribute` da classe**, estático. Ignora o caminho do Arcanista (Mago=Int vs Bruxo/Feiticeiro=Cha).
- `SpellProgression.atributoChave` ([grants.ts:166](../../../src/lib/engine/grants.ts)) e `ClassDef.atributoChave` ([classes/types.ts:41](../../../src/lib/data/classes/types.ts)) **existem e não são lidos** para CD. Dado morto.
- Sem mecanismo de **override** por fonte (raça/poder/caminho).
- Query de spell é stub: `case "spell": return []` ([queryResolver.ts:52](../../../src/lib/engine/queryResolver.ts)).

Casos reais que o modelo precisa cobrir:

| Fonte | Tradição | Atributo | Mecanismo |
|-------|----------|----------|-----------|
| Mago | arcana | Int | default de classe |
| Bruxo / Feiticeiro | arcana | Cha | override de caminho |
| Clérigo / Druida | divina | Wis | default de tradição |
| Suraggel Aggelus (Luz) | divina | **Cha** | override por magia |
| Suraggel Sulfure (Escuridão) | divina | **Int** | override por magia |
| Qareen (Tatuagem Mística) | arcana | Cha | override por magia |

---

## Decisões arquiteturais

| Questão | Decisão | Razão |
|---------|---------|-------|
| Tradição × atributo | **Desacoplar** | "divino ⇒ WIS" é *default*, não lei. É a causa-raiz do bug do Suraggel. |
| Onde vive a chave | Saída do `deriveCharacter` | Hoje na view; mover pro engine é parte da unificação legado/engine. |
| Override por fonte | Novo grant `castingAttrOverride` | Caminho do Arcanista e raças emitem como qualquer grant. |
| Override por magia | Campo `castingAttr?` no grant `spell` | Magias raciais com chave própria (Luz/Cha, Escuridão/Int). |
| Precedência | magia > override de fonte > default de classe > default de tradição | Específico vence genérico. |
| Query de spell | Implementar `{entity:"spell"}` no queryResolver | Classes escolhem magias; destrava Tatuagem Mística. |

---

## 1. Tipos — `src/types/grants.ts`

### 1a. Campo `castingAttr` no grant `spell`

```ts
// divine: tradição divina (gating de símbolo sagrado, dispel). castingAttr:
// sobrescreve o atributo-chave SÓ desta magia (ex.: Suraggel Luz com Carisma),
// independente da tradição. Ausente → usa a chave da tradição (ver §3).
| { type: "spell"; spellId?: string; bonusKnown?: number; divine?: boolean; castingAttr?: AttrKey }
```

### 1b. Novo grant `castingAttrOverride`

```ts
// Sobrescreve o atributo-chave de uma tradição (ou ambas) para o personagem.
// Emitido por caminho de classe (Arcanista→Bruxo: arcana/Cha) ou raça/poder.
// scope "all" cobre as duas tradições.
| { type: "castingAttrOverride"; scope: "arcana" | "divina" | "all"; attr: AttrKey }
```

### 1c. Query de spell (já existe o tipo — adicionar `tradition`)

```ts
| { entity: "spell"; circle?: number; school?: string[]; tradition?: SpellTradition }
```

---

## 2. Engine de grants — `src/lib/engine/grants.ts`

### 2a. `ResolvedGrants` ganha dois campos

```ts
// Overrides de chave de conjuração por tradição (coletados; o pipeline resolve
// a precedência). Múltiplos: o ÚLTIMO vence (fonte mais específica por último).
castingAttrOverrides: { scope: "arcana" | "divina" | "all"; attr: AttrKey }[];
// Override por magia: spellId → atributo-chave. Vence qualquer override de tradição.
spellCastingAttr: Record<string, AttrKey>;
```

Inicializar ambos em `emptyResolved()` (`[]` e `{}`) e fundir em `mergeResolved` (concat de overrides, merge do mapa).

### 2b. Casos no `apply()`

```ts
case "castingAttrOverride":
  out.castingAttrOverrides.push({ scope: g.scope, attr: g.attr });
  break;
```

No `case "spell"` existente, após `out.grantedSpells.push(g.spellId)`:

```ts
if (g.castingAttr) out.spellCastingAttr[g.spellId] = g.castingAttr;
```

(`divine` continua roteando para `divineSpells`/`hasDivineSpellcasting` como hoje — a tradição não muda; só o atributo deixa de ser fixo.)

---

## 3. Pipeline — `src/lib/engine/character.ts`

### 3a. Resolver a chave por tradição (precedência)

```ts
// Default de tradição → default de classe → override de fonte (último vence).
// arcana: default Int; classe arcana usa spellProgression.atributoChave.
// divina: default Wis.
function resolveCastingKey(
  resolved: ResolvedGrants,
  classKey: AttrKey | undefined,
  classTradition: "arcana" | "divina" | undefined
): { arcana: AttrKey; divina: AttrKey } {
  const key = { arcana: "int" as AttrKey, divina: "wis" as AttrKey };
  if (classTradition && classKey) key[classTradition] = classKey;
  for (const ov of resolved.castingAttrOverrides) {
    if (ov.scope === "all") { key.arcana = ov.attr; key.divina = ov.attr; }
    else key[ov.scope] = ov.attr;
  }
  return key;
}
```

`classKey` vem de `input.spellProgression?.atributoChave`; `classTradition` da classe (deriva de `CLASS_SPELL_TRADITIONS` ou do `ClassDef`). Ambos entram em `DeriveInput` (ou são derivados onde `spellProgression` já é injetado em `useDerivedCharacter`).

### 3b. `DerivedCharacter` — substituir `divineKeyAttr`/`divineCd`

```ts
// Chave de conjuração resolvida por tradição. CD por magia usa override de
// magia (spellCastingAttr) quando presente; senão a chave da tradição da magia.
castingKeyAttr: { arcana: AttrKey; divina: AttrKey };
castingCd: { arcana: number; divina: number };
spellCastingAttr: Record<string, AttrKey>;   // repassado para a UI da lista de magias
```

`divineKeyAttr`/`divineCd` viram `castingKeyAttr.divina`/`castingCd.divina` (manter aliases temporários se quebrar muitos consumidores — preferir refatorar de uma vez).

CD por magia (consumido pela lista de magias):
```ts
cdDaMagia(spellId, tradicaoDaMagia) =
  cd( spellCastingAttr[spellId] ?? castingKeyAttr[tradicaoDaMagia] )
```

---

## 4. Query de spell — `src/lib/engine/queryResolver.ts`

`QueryCatalogs` ganha `spells?: SpellDef[]`. Implementar o case:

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

`deriveCharacter` passa `SPELLS` no `resolveCtx` (hoje passa `itemCatalog: CREATION_ITEMS`; adicionar `spells: SPELLS`). `ResolveContext` ganha `spells?: SpellDef[]` e `resolveEntityQuery` recebe `spells` no objeto de catálogos.

---

## 5. View — `src/components/character-sheet/CharacterSheetView.tsx`

Substituir [linha 686](../../../src/components/character-sheet/CharacterSheetView.tsx):

```ts
// ANTES
const keyAttr = isDivine ? "wis" : primaryClass.primaryAttribute;
const cd = derived ? derived.cd(keyAttr) : 10 + Math.floor(level / 2);

// DEPOIS
const tradicao = isDivine ? "divina" : "arcana";
const keyAttr = derived ? derived.castingKeyAttr[tradicao] : (isDivine ? "wis" : primaryClass.primaryAttribute);
const cd = derived ? derived.castingCd[tradicao] : 10 + Math.floor(level / 2);
```

(A exibição de CD **por magia** com override fica para quando a lista de magias for renderizada item a item — o dado `spellCastingAttr` já estará disponível.)

---

## 6. Dados — `src/lib/data/abilities.ts`

Com `castingAttr` suportado, fechar os TODOs das raças:

```ts
// luz-sagrada:aggelus
{ type:"spell", spellId:"luz", divine:true, castingAttr:"cha" },
// sombras-profanas:sulfure
{ type:"spell", spellId:"escuridao", divine:true, castingAttr:"int" },
```

E o caminho do Arcanista (em `arcanePathGrants`, [character.ts:126](../../../src/lib/engine/character.ts)) passa a emitir o override:

```ts
if (path === "mago")  grants.push({ type:"castingAttrOverride", scope:"arcana", attr:"int" });
if (path === "bruxo" || path === "feiticeiro")
  grants.push({ type:"castingAttrOverride", scope:"arcana", attr:"cha" });
```

---

## 7. Ordem de implementação

```
Rodada 1 — types/grants.ts: castingAttr em spell, grant castingAttrOverride, tradition na query
Rodada 2 — engine/grants.ts: campos em ResolvedGrants + casos no apply + merge
Rodada 3 — engine/queryResolver.ts: case "spell" + spells no catálogo
Rodada 4 — engine/character.ts: resolveCastingKey + saída castingKeyAttr/castingCd + passar SPELLS
Rodada 5 — view: ler castingKeyAttr/castingCd do derived
Rodada 6 — dados: castingAttr nas magias raciais + override no caminho do Arcanista
```

Rodada 1 é base. 2–3 independentes entre si após 1. 4 depende de 2. 5 depende de 4. 6 depende de 1 (dados) e 4 (Arcanista).

---

## Critério de conclusão

- `npx tsc --noEmit` limpo após cada rodada.
- `vitest run` verde; novos testes:
  - override por magia vence override de tradição;
  - override de fonte (`scope:"all"`) cobre as duas tradições;
  - `castingAttrOverride` arcana/Cha simula Bruxo;
  - query de spell filtra por círculo/escola/tradição;
  - default sem override: arcana=Int classe, divina=Wis.
- Suraggel Aggelus mostra CD de Luz com Carisma; Sulfure com Inteligência.
- Tatuagem Mística (Qareen) resolve via query de spell de 1º círculo.
- `divine:true` continua roteando para tradição divina (símbolo sagrado intacto).

---

## Pendências relacionadas (fora deste spec)

- **Multiclasse:** chave por classe (hoje só a classe primária alimenta o CD). O modelo de override já é multiclasse-ready; falta a resolução por classe.
- **-1 PM ao reaprender:** gatilho "magia conhecida duas vezes" — recorrente nas magias raciais (Luz, Escuridão, Canção dos Mares, Magia das Fadas).
- **Dano de arma:** `damageBonus`/`damageStep` + cálculo (spec separado).
- **Unificação legado/engine:** mover a chave pro engine é um pedaço; o resto do `computeCharacterStats` continua pendente.
