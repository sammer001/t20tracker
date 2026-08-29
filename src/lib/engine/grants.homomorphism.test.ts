// ============================================================
// LEI DO MOTOR — resolveGrants é um homomorfismo de monoides
// ============================================================
//
// `ResolvedGrants` é um monoide: `emptyResolved()` é o elemento neutro e
// `mergeResolved` a operação associativa. `resolveGrants` deve ser um
// homomorfismo entre a lista de grants (monoide livre sob concatenação) e ele:
//
//     merge([resolve(a), resolve(b)])  ===  resolve([...a, ...b])
//
// Essa lei é a única coisa que amarra `apply` (que escreve cada campo ao
// resolver) e `mergeResolved` (que funde campos de fontes já resolvidas). As
// duas implementam a MESMA semântica em lugares distantes — "base pelo maior,
// bônus somados", "mesmo bonusType não acumula" —, e uma divergência entre
// elas é um bug silencioso: o bônus funciona ao resolver a raça isolada e some
// ao fundir raça + classe. É exatamente o caso que a memoização por fonte
// (raça/classe/toggles fundidos separadamente) exercita a cada clique.
//
// Testes por exemplo não pegam isso: teria que existir um exemplo por campo,
// escrito no mesmo dia em que o campo nasce. A lei pega a classe inteira do
// bug de uma vez, inclusive para campos que ainda não existem.
//
// O que a lei NÃO pega: uma regra ERRADA compartilhada pelos dois lados. Se
// `putTyped` passasse a somar em vez de guardar o maior, `apply` e `merge`
// concordariam — e a lei continuaria valendo. Essa metade é dos testes por
// exemplo em grants.test.ts ("mesmo bonusType não acumula"). As duas camadas se
// completam: a lei amarra os lados um ao outro, os exemplos amarram a regra.

import { describe, expect } from "vitest";
import { test, fc } from "@fast-check/vitest";
import {
  resolveGrants,
  mergeResolved,
  emptyResolved,
  type ResolveContext,
} from "./grants";
import type { AttrKey, Grant, Scaled, SkillKey } from "../../types/grants";
import { ALL_SKILLS } from "../../types/grants";

// ─── Geradores ──────────────────────────────────────────────────

const attrArb = fc.constantFrom<AttrKey>("str", "dex", "con", "int", "wis", "cha");
const skillArb = fc.constantFrom<SkillKey>(
  "Atletismo",
  "Percepção",
  "Furtividade",
  "Luta",
  "Pontaria",
  ALL_SKILLS
);
// `undefined` (untyped, soma livre) é tão importante quanto os tipados: é a
// outra metade da regra de stacking.
const bonusTypeArb = fc.constantFrom<string | undefined>(
  undefined,
  "parceiro",
  "magia",
  "armadura",
  "esquiva"
);
const smallInt = fc.integer({ min: -2, max: 6 });
const dieArb = fc.constantFrom("1d4", "1d6", "1d8", "2d6", "1d12");
const weaponGroupArb = fc.constantFrom<string | undefined>(undefined, "melee", "axes-and-hammers");
const weaponNamesArb = fc.constantFrom<string[] | undefined>(undefined, ["Espada Longa"], ["Machado", "Martelo"]);

// Cobre TODAS as formas de Scaled, inclusive as adiadas ({ attr }), que
// escrevem em attrScalings/skillAttrScalings em vez de somar um número.
const scaledArb: fc.Arbitrary<Scaled> = fc.oneof(
  smallInt,
  fc.record(
    { base: fc.integer({ min: 0, max: 4 }), porNivel: fc.integer({ min: 0, max: 2 }), porPatamar: fc.integer({ min: 0, max: 2 }) },
    { requiredKeys: [] }
  ),
  fc.record({ attr: attrArb }),
  fc.record({ attrCappedByLevel: attrArb }),
  fc.record({
    byLevel: fc.array(fc.record({ min: fc.integer({ min: 1, max: 20 }), value: smallInt }), {
      minLength: 1,
      maxLength: 4,
    }),
  }),
  fc.record({
    porOutroPoderDaCategoria: fc.record(
      {
        category: fc.constantFrom("tormenta", "destino"),
        per: fc.integer({ min: 1, max: 3 }),
        value: fc.integer({ min: 1, max: 3 }),
        base: fc.integer({ min: 0, max: 2 }),
      },
      { requiredKeys: ["category", "per", "value"] }
    ),
  })
);

const bonusSourceArb = fc.oneof(fc.record({ flat: smallInt }), fc.record({ attr: attrArb }));

const byLevelDiceArb = fc.array(fc.record({ min: fc.integer({ min: 1, max: 20 }), dice: dieArb }), {
  minLength: 1,
  maxLength: 3,
});

// IDs de choice vindos de um pool pequeno de propósito: assim os mesmos
// choiceIds caem em fontes DIFERENTES, que é justamente o caso em que resolver
// separado e fundir poderia divergir de resolver junto.
const choiceIdArb = fc.constantFrom("c1", "c2", "c3");

// Grants folha — um por família de campo de ResolvedGrants.
const leafGrantArb: fc.Arbitrary<Grant> = fc.oneof(
  fc.record({ type: fc.constant("attribute" as const), attr: attrArb, value: smallInt, bonusType: bonusTypeArb }),
  fc.record({ type: fc.constant("skill" as const), skill: skillArb }),
  fc.record({ type: fc.constant("proficiency" as const), proficiencyId: fc.constantFrom("armas-simples", "armaduras-pesadas", "escudos") }),
  fc.record({ type: fc.constant("sense" as const), sense: fc.constantFrom("lowlight" as const, "darkvision" as const), range: fc.constantFrom(undefined, 9, 18) }),
  fc.record({
    type: fc.constant("movement" as const),
    mode: fc.constantFrom("walk" as const, "fly" as const, "swim" as const, "climb" as const),
    value: fc.integer({ min: 0, max: 18 }),
    kind: fc.constantFrom(undefined, "base" as const, "bonus" as const),
    ignoreLoadPenalty: fc.constantFrom(undefined, true, false),
    bonusType: bonusTypeArb,
  }),
  fc.record({ type: fc.constant("pv" as const), base: fc.integer({ min: 0, max: 5 }), perLevel: fc.integer({ min: 0, max: 2 }) }),
  fc.record({ type: fc.constant("pv" as const), value: scaledArb }),
  fc.record({ type: fc.constant("pm" as const), base: fc.integer({ min: 0, max: 5 }), perLevel: fc.integer({ min: 0, max: 2 }), perPatamar: fc.integer({ min: 0, max: 2 }) }),
  fc.record({ type: fc.constant("pm" as const), value: scaledArb }),
  fc.record({ type: fc.constant("resistance" as const), damageType: fc.constantFrom("fogo", "frio", "corte"), value: scaledArb }),
  fc.record({ type: fc.constant("defense" as const), value: scaledArb, bonusType: bonusTypeArb }),
  fc.record({ type: fc.constant("item" as const), itemId: fc.constantFrom("grimorio", "corda", "tocha"), qty: fc.constantFrom(undefined, 1, 3) }),
  fc.record({
    type: fc.constant("spell" as const),
    spellId: fc.constantFrom(undefined, "luz", "curar-ferimentos"),
    bonusKnown: fc.constantFrom(undefined, 1, 2),
    divine: fc.constantFrom(undefined, true, false),
    castingAttr: fc.constantFrom(undefined, "cha" as const, "wis" as const),
  }),
  fc.record({ type: fc.constant("spellAccess" as const), traditions: fc.constantFrom(["arcana" as const], ["divina" as const], ["arcana" as const, "divina" as const]), schools: fc.constantFrom(undefined, ["evocacao"], ["abjuracao", "ilusao"]) }),
  fc.record({ type: fc.constant("pmCostReduction" as const), scope: fc.constantFrom("evocacao", "cura"), value: fc.integer({ min: 1, max: 3 }) }),
  fc.record({ type: fc.constant("weaponCategory" as const), weapons: fc.constantFrom(["Machado"], ["Martelo", "Picareta"]), treatAs: fc.constantFrom("simples" as const, "marcial" as const) }),
  fc.record({ type: fc.constant("castingAttrOverride" as const), scope: fc.constantFrom("arcana" as const, "divina" as const, "all" as const), attr: attrArb }),
  fc.record({ type: fc.constant("skillBonus" as const), skill: skillArb, value: scaledArb, bonusType: bonusTypeArb, onlyUntrained: fc.constantFrom(undefined, true, false) }),
  fc.record({ type: fc.constant("attackBonus" as const), source: bonusSourceArb, weaponGroup: weaponGroupArb, weaponNames: weaponNamesArb }),
  fc.record({ type: fc.constant("damageBonus" as const), source: bonusSourceArb, weaponGroup: weaponGroupArb, weaponNames: weaponNamesArb }),
  fc.record({ type: fc.constant("damageDice" as const), byLevel: byLevelDiceArb, weaponGroup: weaponGroupArb, weaponNames: weaponNamesArb }),
  fc.record({ type: fc.constant("damageDiceUpgrade" as const), abilityId: fc.constantFrom("golpe-divino", "vindicacao"), die: dieArb, weaponGroup: weaponGroupArb, weaponNames: weaponNamesArb }),
  fc.record({ type: fc.constant("damageStep" as const), value: scaledArb, weaponGroup: weaponGroupArb, weaponNames: weaponNamesArb }),
  fc.record({ type: fc.constant("healBonus" as const), source: bonusSourceArb, magicalOnly: fc.constantFrom(undefined, true, false) }),
  fc.record({ type: fc.constant("healPerDie" as const), value: fc.integer({ min: 1, max: 3 }) }),
  fc.record({ type: fc.constant("healing" as const), name: fc.constantFrom("Cura pelas Mãos"), byLevel: byLevelDiceArb, pmCost: fc.constantFrom(undefined, 1, 2) }),
  fc.record({ type: fc.constant("critModifier" as const), rangeBonus: fc.constantFrom(undefined, 1, 2), multiplierBonus: fc.constantFrom(undefined, 1), weaponGroup: weaponGroupArb, weaponNames: weaponNamesArb }),
  fc.record({ type: fc.constant("maneuverBonus" as const), maneuver: fc.constantFrom("derrubar" as const, "desarmar" as const, "quebrar" as const, "agarrar" as const), value: fc.integer({ min: 1, max: 5 }) }),
  fc.record({ type: fc.constant("carryCapacity" as const), value: scaledArb }),
  fc.record({ type: fc.constant("unarmedDamage" as const), byLevel: byLevelDiceArb }),
  fc.record({ type: fc.constant("naturalWeapon" as const), name: fc.constantFrom("Mordida", "Garras"), damage: dieArb, critMargin: fc.constantFrom(undefined, 19), critMultiplier: fc.constantFrom(undefined, 3) }),
  fc.record({ type: fc.constant("attributeSwap" as const), scope: fc.oneof(fc.record({ kind: fc.constant("skill" as const), skill: skillArb }), fc.record({ kind: fc.constant("pv" as const) })), from: attrArb, to: attrArb }),
  fc.record({ type: fc.constant("attributeChoice" as const), choiceId: choiceIdArb, value: fc.integer({ min: 1, max: 2 }), count: fc.integer({ min: 1, max: 3 }), exclude: fc.constantFrom(undefined, ["con" as const]) }),
  fc.record({ type: fc.constant("skillChoice" as const), choiceId: choiceIdArb, pick: fc.integer({ min: 1, max: 2 }), options: fc.constantFrom(["Luta", "Pontaria"], ["Diplomacia", "Intimidação"]) }),
  // Habilidade: exercita a expansão recursiva ability → AbilityDef.grants e a
  // guarda de ciclo (ver ABILITY_DEFS abaixo).
  fc.record({ type: fc.constant("ability" as const), abilityId: fc.constantFrom("passiva", "ativa", "ciclo-a", "ciclo-b", "desconhecida") })
);

// Grants compostos: choice/conditional/grantBundle recursam sobre folhas.
const grantArb: fc.Arbitrary<Grant> = fc.letrec<{ grant: Grant }>((tie) => ({
  grant: fc.oneof(
    { maxDepth: 2, depthSize: "small" },
    leafGrantArb,
    fc.record({
      type: fc.constant("choice" as const),
      choiceId: choiceIdArb,
      pick: fc.integer({ min: 1, max: 3 }),
      options: fc.array(tie("grant"), { maxLength: 3 }),
      label: fc.constantFrom(undefined, "Escolha um benefício"),
    }),
    fc.record({
      type: fc.constant("conditional" as const),
      when: fc.constantFrom("com-escudo", "subterraneo"),
      grants: fc.array(tie("grant"), { maxLength: 2 }),
    }),
    fc.record({
      type: fc.constant("grantBundle" as const),
      label: fc.constantFrom("Aggelus", "Sulfure"),
      grants: fc.array(tie("grant"), { maxLength: 3 }),
    })
  ),
})).grant;

const grantsArb = fc.array(grantArb, { maxLength: 8 });

// ─── Contexto ───────────────────────────────────────────────────

// "ativa" só expande com o toggle ligado; "ciclo-a"/"ciclo-b" se referenciam
// mutuamente para exercitar a guarda de recursão.
const ABILITY_DEFS: NonNullable<ResolveContext["abilityDefs"]> = {
  passiva: { grants: [{ type: "defense", value: 1, bonusType: "esquiva" }, { type: "skill", skill: "Percepção" }] },
  ativa: { type: "active", grants: [{ type: "damageDice", byLevel: [{ min: 1, dice: "1d8" }] }] },
  "ciclo-a": { grants: [{ type: "ability", abilityId: "ciclo-b" }, { type: "pv", base: 2 }] },
  "ciclo-b": { grants: [{ type: "ability", abilityId: "ciclo-a" }, { type: "pm", base: 1 }] },
};

// Escolhas já feitas pelo jogador: parte dos choiceIds resolve (aplicando os
// grants) e o resto fica pendente (enfileirando em pendingChoices) — as duas
// metades do `case "choice"` entram na lei.
const RESOLVED_CHOICES: Record<string, Grant[]> = {
  c1: [{ type: "attribute", attr: "str", value: 1 }],
  c2: [{ type: "skill", skill: "Furtividade" }, { type: "defense", value: 1 }],
};

const ctxArb = fc
  .record({ level: fc.integer({ min: 1, max: 20 }), toggles: fc.constantFrom<string[]>([], ["ativa"]) })
  .map(
    ({ level, toggles }): ResolveContext => ({
      level,
      resolvedChoices: RESOLVED_CHOICES,
      abilityDefs: ABILITY_DEFS,
      activeToggles: toggles,
      trainedSkills: new Set(["Atletismo"]),
      categoryCounts: { tormenta: 3, destino: 1 },
    })
  );

// ─── As leis ────────────────────────────────────────────────────

describe("resolveGrants é um homomorfismo de monoides", () => {
  test.prop([grantsArb, grantsArb, ctxArb])(
    "merge de duas fontes resolvidas = resolução da concatenação",
    (a, b, c) => {
      expect(mergeResolved([resolveGrants(a, c), resolveGrants(b, c)])).toEqual(
        resolveGrants([...a, ...b], c)
      );
    }
  );

  test.prop([grantsArb, grantsArb, grantsArb, ctxArb])(
    "vale para três fontes (raça + classe + toggles)",
    (a, b, c, cx) => {
      expect(
        mergeResolved([resolveGrants(a, cx), resolveGrants(b, cx), resolveGrants(c, cx)])
      ).toEqual(resolveGrants([...a, ...b, ...c], cx));
    }
  );

  test.prop([grantsArb, ctxArb])("emptyResolved é o elemento neutro do merge", (a, c) => {
    const r = resolveGrants(a, c);
    expect(mergeResolved([emptyResolved(), r])).toEqual(r);
    expect(mergeResolved([r, emptyResolved()])).toEqual(r);
  });

  test.prop([grantsArb, grantsArb, grantsArb, ctxArb])("merge é associativo", (a, b, c, cx) => {
    const [ra, rb, rc] = [resolveGrants(a, cx), resolveGrants(b, cx), resolveGrants(c, cx)];
    expect(mergeResolved([mergeResolved([ra, rb]), rc])).toEqual(
      mergeResolved([ra, mergeResolved([rb, rc])])
    );
  });

  test.prop([grantsArb, ctxArb])("resolver a lista vazia dá o elemento neutro", (a, c) => {
    expect(resolveGrants([], c)).toEqual(emptyResolved());
    expect(mergeResolved([resolveGrants(a, c)])).toEqual(resolveGrants(a, c));
  });
});

// ─── Segunda bateria: geradores ESTREITOS ───────────────────────
//
// O gerador amplo acima cobre variedade, mas dilui o caso que mais importa: o
// bug de merge só aparece quando as DUAS fontes tocam a MESMA chave (mesmo modo
// de deslocamento, mesma perícia, mesmo bonusType). Com ~36 famílias de grant e
// pools largas, essa colisão quase nunca é sorteada — uma divergência real
// ("base somada em vez de maior") passou batida aqui.
//
// Esta bateria usa pools de UM ou DOIS valores: praticamente todo par de fontes
// colide, e a regra de stacking fica sob pressão em cada execução.

const modoUnico = fc.constant<"walk">("walk");
const pericaUnica = fc.constant<SkillKey>("Percepção");
const tipoEstreito = fc.constantFrom<string | undefined>(undefined, "parceiro");
const attrEstreito = fc.constantFrom<AttrKey>("str", "dex");

const colisaoGrantArb: fc.Arbitrary<Grant> = fc.oneof(
  fc.record({
    type: fc.constant("movement" as const),
    mode: modoUnico,
    value: fc.integer({ min: 0, max: 12 }),
    kind: fc.constantFrom(undefined, "base" as const, "bonus" as const),
    ignoreLoadPenalty: fc.constantFrom(undefined, true),
    bonusType: tipoEstreito,
  }),
  fc.record({ type: fc.constant("skillBonus" as const), skill: pericaUnica, value: smallInt, bonusType: tipoEstreito, onlyUntrained: fc.constantFrom(undefined, true) }),
  fc.record({ type: fc.constant("attribute" as const), attr: attrEstreito, value: smallInt, bonusType: tipoEstreito }),
  fc.record({ type: fc.constant("defense" as const), value: smallInt, bonusType: tipoEstreito }),
  fc.record({ type: fc.constant("resistance" as const), damageType: fc.constant("fogo"), value: smallInt }),
  fc.record({ type: fc.constant("spell" as const), spellId: fc.constant("luz"), castingAttr: fc.constantFrom(undefined, "cha" as const, "wis" as const), divine: fc.constantFrom(undefined, true) }),
  fc.record({ type: fc.constant("skill" as const), skill: pericaUnica }),
  fc.record({ type: fc.constant("pv" as const), value: smallInt }),
  fc.record({ type: fc.constant("carryCapacity" as const), value: smallInt })
);

const colisaoGrantsArb = fc.array(colisaoGrantArb, { minLength: 1, maxLength: 6 });

describe("homomorfismo sob colisão de chave", () => {
  test.prop([colisaoGrantsArb, colisaoGrantsArb, ctxArb], { numRuns: 500 })(
    "duas fontes disputando a MESMA chave fundem como se fossem uma só",
    (a, b, c) => {
      expect(mergeResolved([resolveGrants(a, c), resolveGrants(b, c)])).toEqual(
        resolveGrants([...a, ...b], c)
      );
    }
  );

  test.prop([colisaoGrantsArb, colisaoGrantsArb, colisaoGrantsArb, ctxArb], { numRuns: 500 })(
    "e a associatividade sobrevive à disputa",
    (a, b, c, cx) => {
      expect(
        mergeResolved([resolveGrants(a, cx), resolveGrants(b, cx), resolveGrants(c, cx)])
      ).toEqual(resolveGrants([...a, ...b, ...c], cx));
    }
  );
});
