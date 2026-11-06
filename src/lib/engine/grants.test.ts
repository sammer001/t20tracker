// ============================================================
// TESTES — Motor de Grants (resolvedor puro + seletores de nível)
// ============================================================
//
// Cobre os gaps marcados como **High** em .planning/codebase/CONCERNS.md:
//   - stacking do mesmo tipo de grant (ex.: dois +1 DEX → +2)
//   - resolução de choices (aplicação + pendência + colisão de perícia)
//   - adiamento de condicionais (Parte B)
//   - expansão recursiva de habilidades com guarda de ciclo (Parte A)

import { describe, it, expect } from "vitest";
import {
  maxPV,
  scalePerLevel,
  tierOf,
  evalScaled,
  attrScaleValue,
  scaledDisplayValue,
  pickByLevel,
  lookupByLevel,
  classMaxCircle,
  classSpellsKnown,
  maxCircle,
  trainingBonus,
  skillBonus,
  maxPM,
  totalLevel,
  resolveGrants,
  mergeResolved,
  swapOption,
  resolveChoiceGrants,
  type ResolveContext,
  type SpellProgression,
} from "./grants";
import type { Grant } from "../../types/grants";
import { T, groupTotals, totalFor } from "./modifiers";
import { ABILITY_DEFS } from "../data/abilities";
import { SPELLS } from "../constants/spells";

const ctx = (over: Partial<ResolveContext> = {}): ResolveContext => ({
  level: 1,
  ...over,
});

// ─── Funções escaláveis ─────────────────────────────────────────
describe("scalePerLevel", () => {
  it("aplica perLevel a partir do 2º nível (escala level-1)", () => {
    // Anão "Duro como Pedra": +3 PV no 1º e +1 por nível seguinte.
    expect(scalePerLevel(3, 1, 1)).toBe(3);
    expect(scalePerLevel(3, 1, 5)).toBe(7);
  });
  it("nunca aplica perLevel negativo abaixo do nível 1", () => {
    expect(scalePerLevel(3, 1, 0)).toBe(3);
  });
});

describe("tierOf", () => {
  it("mapeia os patamares T20 (1/5/11/17)", () => {
    expect(tierOf(1)).toBe(1);
    expect(tierOf(4)).toBe(1);
    expect(tierOf(5)).toBe(2);
    expect(tierOf(10)).toBe(2);
    expect(tierOf(11)).toBe(3);
    expect(tierOf(16)).toBe(3);
    expect(tierOf(17)).toBe(4);
    expect(tierOf(20)).toBe(4);
  });
});

describe("evalScaled", () => {
  it("trata number como constante", () => {
    expect(evalScaled(5, 10)).toEqual({ kind: "value", n: 5 });
  });
  it("calcula base + porNivel×nível + porPatamar×patamar", () => {
    // base 2 + 1/nível + 2/patamar, no nível 5 (patamar 2): 2 + 5 + 4 = 11
    expect(evalScaled({ base: 2, porNivel: 1, porPatamar: 2 }, 5)).toEqual({ kind: "value", n: 11 });
  });
  it("usa 0 para campos ausentes", () => {
    expect(evalScaled({ porNivel: 2 }, 3)).toEqual({ kind: "value", n: 6 });
  });
  it("resolve degraus por nível pela maior faixa alcançada", () => {
    const v = { byLevel: [{ min: 1, value: 1 }, { min: 7, value: 2 }, { min: 15, value: 3 }] };
    expect(evalScaled(v, 6)).toEqual({ kind: "value", n: 1 });
    expect(evalScaled(v, 15)).toEqual({ kind: "value", n: 3 });
  });
  it("escala por outros poderes da categoria", () => {
    // 3 poderes Tormenta → 2 outros → base 1 + floor(2/2)×1 = 2
    const v = { porOutroPoderDaCategoria: { category: "tormenta", per: 2, value: 1, base: 1 } };
    expect(evalScaled(v, 5, { tormenta: 3 })).toEqual({ kind: "value", n: 2 });
  });

  // O ponto da união etiquetada: o caso adiado deixa de se disfarçar de 0.
  it("marca a escala por atributo como ADIADA em vez de devolver 0", () => {
    expect(evalScaled({ attr: "wis" }, 10)).toEqual({ kind: "deferred", attr: "wis", capByLevel: false });
    expect(evalScaled({ attrCappedByLevel: "cha" }, 10)).toEqual({
      kind: "deferred",
      attr: "cha",
      capByLevel: true,
    });
  });
});

describe("attrScaleValue e scaledDisplayValue", () => {
  const mods = { str: 2, dex: 3, con: 1, int: 4, wis: 0, cha: 5 };

  it("fecha o adiado com os modificadores finais", () => {
    expect(attrScaleValue({ attr: "cha", capByLevel: false }, mods, 3)).toBe(5);
  });

  it("capByLevel limita pelo nível — min(mod, nível)", () => {
    // Insolência no 3º nível: Carisma +5, mas limitado pelo nível → +3.
    expect(attrScaleValue({ attr: "cha", capByLevel: true }, mods, 3)).toBe(3);
    expect(attrScaleValue({ attr: "cha", capByLevel: true }, mods, 9)).toBe(5);
  });

  it("scaledDisplayValue deixa a ficha mostrar o valor real, não 0", () => {
    // Era esta a lacuna: a ficha imprimia "+0 Defesa" para a Insolência,
    // porque quem exibia chamava só o resolvedor e engolia o marcador.
    expect(scaledDisplayValue({ attrCappedByLevel: "cha" }, 9, {}, mods)).toBe(5);
    expect(scaledDisplayValue({ attr: "wis" }, 9, {}, mods)).toBe(0); // Sab 0 é 0 de verdade
    expect(scaledDisplayValue(4, 9, {}, mods)).toBe(4);
  });
});

describe("lookupByLevel", () => {
  const map = { 1: 1, 5: 2, 9: 3 };
  it("escolhe a maior chave <= nível (step function)", () => {
    expect(lookupByLevel(map, 1)).toBe(1);
    expect(lookupByLevel(map, 4)).toBe(1);
    expect(lookupByLevel(map, 5)).toBe(2);
    expect(lookupByLevel(map, 100)).toBe(3);
  });
  it("retorna 0 quando nenhum nível atinge a primeira chave", () => {
    expect(lookupByLevel({ 5: 2 }, 1)).toBe(0);
  });
});

describe("progressão de magias por classe", () => {
  const prog: SpellProgression = {
    atributoChave: "int",
    conhecidasPorNivel: { 1: 3, 5: 6 },
    circuloMaxPorNivel: { 1: 1, 5: 2, 17: 5 },
  };
  it("classMaxCircle lê a tabela e mantém faixa 0..5", () => {
    expect(classMaxCircle(prog, 1)).toBe(1);
    expect(classMaxCircle(prog, 17)).toBe(5);
  });
  it("classSpellsKnown lê a tabela de conhecidas", () => {
    expect(classSpellsKnown(prog, 1)).toBe(3);
    expect(classSpellsKnown(prog, 6)).toBe(6);
  });
});

describe("maxCircle (seletor genérico por nível)", () => {
  it("abre círculos em 1/5/9/13/17", () => {
    expect(maxCircle(1)).toBe(1);
    expect(maxCircle(5)).toBe(2);
    expect(maxCircle(9)).toBe(3);
    expect(maxCircle(13)).toBe(4);
    expect(maxCircle(17)).toBe(5);
    expect(maxCircle(20)).toBe(5); // teto
  });
});

describe("trainingBonus / skillBonus", () => {
  it("não-treinado é sempre 0", () => {
    expect(trainingBonus(20, false)).toBe(0);
  });
  it("treinado escala 2 / 4 / 6 nos níveis 1 / 7 / 15", () => {
    expect(trainingBonus(1, true)).toBe(2);
    expect(trainingBonus(7, true)).toBe(4);
    expect(trainingBonus(15, true)).toBe(6);
  });
  it("skillBonus = floor(nível/2) + mod + treino", () => {
    // nível 7, mod +3, treinado(+4): 3 + 3 + 4 = 10
    expect(skillBonus({ level: 7, attrMod: 3, trained: true })).toBe(10);
    // nível 4, mod +1, não-treinado: 2 + 1 + 0 = 3
    expect(skillBonus({ level: 4, attrMod: 1, trained: false })).toBe(3);
  });
});

// Estes três testes fixavam a regra ANTIGA — "o modificador do atributo é
// somado UMA ÚNICA VEZ no total". Os valores esperados mudaram porque a regra
// mudou, não porque o cálculo quebrou: o livro diz que o atributo-chave entra
// a cada nível ("Subindo de Nível: PM aumentam conforme classe +
// atributo-chave"). Ver o comentário de maxPM em grants.ts.
describe("maxPM", () => {
  it("o atributo-chave entra a cada nível, não uma vez no total", () => {
    // Arcanista 6 PM/nível, nível 3, mod INT +4 → 3 × (6+4) = 30.
    // Valia 22 (18 + 4) sob a regra antiga.
    expect(maxPM([{ pmPerLevel: 6, level: 3 }], 4)).toBe(30);
  });
  it("multiclasse: cada nível de cada classe leva o atributo junto", () => {
    // 2×(6+2) + 2×(3+2) = 16 + 10 = 26. Valia 20 sob a regra antiga.
    expect(maxPM([{ pmPerLevel: 6, level: 2 }, { pmPerLevel: 3, level: 2 }], 2)).toBe(26);
  });
  it("nunca retorna negativo (mod muito baixo)", () => {
    // Aqui o resultado não muda: 1 × (0 − 3) = −3, aparado em 0. O livro só
    // proíbe PM negativo; não há piso por nível como no PV.
    expect(maxPM([{ pmPerLevel: 0, level: 1 }], -3)).toBe(0);
  });
});

// maxPV não tinha NENHUM teste direto — em 1504 casos, a fórmula de PV só era
// exercitada por asserções DIFERENCIAIS ("este poder soma +4 PV"), que medem o
// delta de um grant e passam igual com a base errada. Foi esse ponto cego que
// deixou a Constituição sendo somada uma vez só sem ninguém notar.
describe("maxPV", () => {
  it("a Constituição entra a cada nível", () => {
    // Arcanista nível 5, Con +2: (8+2) + 4×(2+2) = 26. Valia 18 na regra antiga.
    expect(maxPV([{ pvBase: 8, pvPerLevel: 2, level: 5 }], 2)).toBe(26);
  });
  it("no 1º nível é PV inicial + Constituição (onde as duas regras concordam)", () => {
    expect(maxPV([{ pvBase: 8, pvPerLevel: 2, level: 1 }], 0)).toBe(8);
    expect(maxPV([{ pvBase: 8, pvPerLevel: 2, level: 1 }], 3)).toBe(11);
  });
  it("Constituição negativa não tira PV: cada nível rende no mínimo 1", () => {
    // pvPerLevel 2 com Con −5 daria −3 por nível; o livro põe piso de 1 PV.
    expect(maxPV([{ pvBase: 8, pvPerLevel: 2, level: 3 }], -5)).toBe(3 + 1 + 1);
  });
  it("Bárbaro de 10º com Con +4 — a diferença cresce com o nível", () => {
    // (24+4) + 9×(6+4) = 118. Valia 82 na regra antiga.
    expect(maxPV([{ pvBase: 24, pvPerLevel: 6, level: 10 }], 4)).toBe(118);
  });
});

describe("totalLevel", () => {
  it("soma os níveis das classes", () => {
    expect(totalLevel([{ level: 3 }, { level: 2 }])).toBe(5);
  });
});

// ─── resolveGrants: o núcleo ────────────────────────────────────
describe("resolveGrants — atributos", () => {
  it("EMPILHA o mesmo atributo (gap High: dois +1 DEX → +2)", () => {
    const grants: Grant[] = [
      { type: "attribute", attr: "dex", value: 1 },
      { type: "attribute", attr: "dex", value: 1 },
    ];
    const r = resolveGrants(grants, ctx());
    expect(totalFor(r.modifiers, T.attribute("dex"))).toBe(2);
  });
  it("soma valores negativos e positivos do mesmo atributo", () => {
    const grants: Grant[] = [
      { type: "attribute", attr: "str", value: 2 },
      { type: "attribute", attr: "str", value: -1 },
    ];
    expect(totalFor(resolveGrants(grants, ctx()).modifiers, T.attribute("str"))).toBe(1);
  });
});

describe("resolveGrants — perícias e proficiências", () => {
  it("deduplica perícias repetidas (Set)", () => {
    const grants: Grant[] = [
      { type: "skill", skill: "Religião" },
      { type: "skill", skill: "Religião" },
      { type: "skill", skill: "Luta" },
    ];
    const r = resolveGrants(grants, ctx());
    expect(r.skills.size).toBe(2);
    expect(r.skills.has("Religião")).toBe(true);
  });
  it("coleta proficiências em Set", () => {
    const r = resolveGrants(
      [{ type: "proficiency", proficiencyId: "martial-weapons" }],
      ctx()
    );
    expect(r.proficiencies.has("martial-weapons")).toBe(true);
  });
});

describe("resolveGrants — PV/PM escaláveis", () => {
  it("PV legado base/perLevel escala com o nível", () => {
    const r = resolveGrants([{ type: "pv", base: 3, perLevel: 1 }], ctx({ level: 5 }));
    expect(totalFor(r.modifiers, T.pv)).toBe(7); // 3 + 1×4
  });
  it("PM com perPatamar (ex.: Paladino do Bem: +2 PM/patamar)", () => {
    const r = resolveGrants([{ type: "pm", perPatamar: 2 }], ctx({ level: 11 }));
    expect(totalFor(r.modifiers, T.pm)).toBe(6); // patamar 3 × 2
  });
  it("value:Scaled tem precedência sobre base/perLevel no PV", () => {
    const r = resolveGrants(
      [{ type: "pv", base: 99, perLevel: 99, value: 10 }],
      ctx({ level: 5 })
    );
    expect(totalFor(r.modifiers, T.pv)).toBe(10);
  });
});

describe("resolveGrants — choice", () => {
  it("aplica os grants já escolhidos via resolvedChoices", () => {
    const choice: Grant = {
      type: "choice",
      choiceId: "race:humano:flex",
      pick: 1,
      options: [
        { type: "attribute", attr: "str", value: 1 },
        { type: "attribute", attr: "dex", value: 1 },
      ],
    };
    const r = resolveGrants([choice], ctx({
      resolvedChoices: { "race:humano:flex": [{ type: "attribute", attr: "str", value: 1 }] },
    }));
    expect(totalFor(r.modifiers, T.attribute("str"))).toBe(1);
    expect(r.pendingChoices).toHaveLength(0); // pick satisfeito
  });

  it("enfileira pendingChoice quando faltam escolhas", () => {
    const choice: Grant = {
      type: "choice",
      choiceId: "c1",
      pick: 2,
      options: [
        { type: "skill", skill: "Luta" },
        { type: "skill", skill: "Pontaria" },
      ],
    };
    const r = resolveGrants([choice], ctx());
    expect(r.pendingChoices).toHaveLength(1);
    expect(r.pendingChoices[0].remaining).toBe(2);
  });

  it("remove perícias já treinadas das opções e registra collidingSkills", () => {
    const choice: Grant = {
      type: "choice",
      choiceId: "c1",
      pick: 1,
      options: [
        { type: "skill", skill: "Luta" },
        { type: "skill", skill: "Furtividade" },
      ],
    };
    const r = resolveGrants([choice], ctx({ trainedSkills: new Set(["Luta"]) }));
    const pc = r.pendingChoices[0];
    expect(pc.options).toHaveLength(1);
    expect(pc.collidingSkills).toContain("Luta");
  });

  it("swappable escolhido (via choice aninhado salvo em resolvedChoices) enfileira o pendingChoice do poder sozinho — sem mudança no motor (Parte D end-to-end)", () => {
    // Reproduz o picker: uma das opções escolhidas do choice "humano-versatil"
    // é o próprio choice aninhado `swappable.to` ("escolha 1 poder"), em vez
    // de uma perícia. apply() já recursa em resolvedChoices — não deveria
    // precisar de nada além de armazenar o grant certo.
    const choice: Grant = {
      type: "choice",
      choiceId: "humano-versatil",
      pick: 2,
      options: [],
      query: { entity: "skill" },
      swappable: {
        match: "skill",
        to: { type: "choice", choiceId: "humano-versatil-poder", pick: 1, options: [], query: { entity: "power" } },
      },
    };
    const r = resolveGrants([choice], ctx({
      resolvedChoices: {
        "humano-versatil": [
          { type: "skill", skill: "Acrobacia" },
          { type: "choice", choiceId: "humano-versatil-poder", pick: 1, options: [], query: { entity: "power" } },
        ],
      },
      skills: { Acrobacia: { name: "Acrobacia", attr: "dex", untrained: true } },
    }));
    expect(r.pendingChoices).toHaveLength(1);
    expect(r.pendingChoices[0].choiceId).toBe("humano-versatil-poder");
    expect(r.pendingChoices[0].remaining).toBe(1);
  });
});

describe("resolveGrants — attributeChoice (açúcar sintático)", () => {
  it("desugar para choice: exclui atributos e gera pick=count", () => {
    // Osteon: +2 em três atributos, exceto CON.
    const r = resolveGrants(
      [{ type: "attributeChoice", choiceId: "osteon", value: 2, count: 3, exclude: ["con"] }],
      ctx()
    );
    const pc = r.pendingChoices[0];
    expect(pc.pick).toBe(3);
    expect(pc.options).toHaveLength(5); // 6 atributos - CON
    // nenhuma opção deve mexer em CON
    expect(pc.options.some((o) => o.type === "attribute" && o.attr === "con")).toBe(false);
  });
});

describe("resolveGrants — conditional (Parte B: adiado)", () => {
  it("NÃO avalia o condicional; apenas guarda em conditionals", () => {
    const grants: Grant[] = [
      { type: "conditional", when: "empunhando-escudo", grants: [{ type: "defense", value: 2 }] },
    ];
    const r = resolveGrants(grants, ctx());
    expect(r.conditionals).toHaveLength(1);
    expect(r.conditionals[0].when).toBe("empunhando-escudo");
    expect(totalFor(r.modifiers, T.defense)).toBe(0); // não somado ainda
  });
});

describe("resolveGrants — ability (Parte A: expansão recursiva)", () => {
  it("expande AbilityDef.grants do catálogo", () => {
    const r = resolveGrants([{ type: "ability", abilityId: "fortao" }], ctx({
      abilityDefs: { fortao: { grants: [{ type: "pv", base: 5 }] } },
    }));
    expect(r.abilities.has("fortao")).toBe(true);
    expect(totalFor(r.modifiers, T.pv)).toBe(5);
  });
  it("a mesma habilidade em dois ramos IRMÃOS expande nos dois", () => {
    // A guarda é "não reentrar na MESMA cadeia", não "expandir uma vez só".
    // O `visiting` marca na entrada e desmarca na saída em vez de ser copiado
    // a cada expansão; este teste prende que a troca preservou a distinção.
    const r = resolveGrants(
      [
        { type: "ability", abilityId: "ramo-a" },
        { type: "ability", abilityId: "ramo-b" },
      ],
      ctx({
        abilityDefs: {
          "ramo-a": { grants: [{ type: "ability", abilityId: "folha" }] },
          "ramo-b": { grants: [{ type: "ability", abilityId: "folha" }] },
          folha: { grants: [{ type: "pv", base: 1 }] },
        },
      })
    );
    expect(totalFor(r.modifiers, T.pv)).toBe(2); // uma vez por ramo
  });

  it("diamante: A→B, A→C, C→B — B expande nos dois caminhos", () => {
    const r = resolveGrants([{ type: "ability", abilityId: "a" }], ctx({
      abilityDefs: {
        a: { grants: [{ type: "ability", abilityId: "b" }, { type: "ability", abilityId: "c" }] },
        c: { grants: [{ type: "ability", abilityId: "b" }] },
        b: { grants: [{ type: "pv", base: 1 }] },
      },
    }));
    expect(totalFor(r.modifiers, T.pv)).toBe(2);
  });

  it("guarda de ciclo: habilidade que referencia a si mesma não recursa infinito", () => {
    const r = resolveGrants([{ type: "ability", abilityId: "loop" }], ctx({
      abilityDefs: { loop: { grants: [{ type: "ability", abilityId: "loop" }] } },
    }));
    expect(r.abilities.has("loop")).toBe(true); // não estoura a pilha
  });
});

describe("resolveGrants — movement mantém o maior valor", () => {
  it("dois deslocamentos walk: fica o maior", () => {
    const r = resolveGrants(
      [
        { type: "movement", mode: "walk", value: 9 },
        { type: "movement", mode: "walk", value: 12 },
      ],
      ctx()
    );
    // `absolute` é o grupo dos deslocamentos BASE, entre os quais vale o maior.
    expect(groupTotals(r.modifiers, T.movement("walk")).absolute).toBe(12);
  });
});

describe("resolveGrants — spell e magia divina", () => {
  it("magia divina marca hasDivineSpellcasting e entra em divineSpells", () => {
    const r = resolveGrants(
      [{ type: "spell", spellId: "curar-ferimentos", divine: true }],
      ctx()
    );
    expect(r.divineSpells).toContain("curar-ferimentos");
    expect(r.hasDivineSpellcasting).toBe(true);
    expect(r.grantedSpells).toContain("curar-ferimentos");
  });
  it("acumula bonusKnown", () => {
    const r = resolveGrants(
      [{ type: "spell", bonusKnown: 1 }, { type: "spell", bonusKnown: 2 }],
      ctx()
    );
    expect(r.bonusSpellsKnown).toBe(3);
  });
});

// ─── mergeResolved ──────────────────────────────────────────────
describe("mergeResolved", () => {
  it("soma atributos de múltiplas fontes aditivamente", () => {
    const a = resolveGrants([{ type: "attribute", attr: "str", value: 2 }], ctx());
    const b = resolveGrants([{ type: "attribute", attr: "str", value: 1 }], ctx());
    expect(totalFor(mergeResolved([a, b]).modifiers, T.attribute("str"))).toBe(3);
  });
  it("propaga hasDivineSpellcasting via OR", () => {
    const a = resolveGrants([], ctx());
    const b = resolveGrants([{ type: "spell", spellId: "x", divine: true }], ctx());
    expect(mergeResolved([a, b]).hasDivineSpellcasting).toBe(true);
  });
  it("movement mantém o maior valor entre fontes", () => {
    const a = resolveGrants([{ type: "movement", mode: "fly", value: 6 }], ctx());
    const b = resolveGrants([{ type: "movement", mode: "fly", value: 12 }], ctx());
    expect(groupTotals(mergeResolved([a, b]).modifiers, T.movement("fly")).absolute).toBe(12);
  });
});

// ─── swapOption / resolveChoiceGrants (Parte D) ─────────────────
describe("swapOption", () => {
  const swappable = { match: "skill" as const, to: { type: "ability", abilityId: "poder-geral" } as Grant };
  it("retorna a própria opção quando swap=false", () => {
    const chosen: Grant = { type: "skill", skill: "Luta" };
    expect(swapOption(chosen, swappable, false)).toBe(chosen);
  });
  it("troca perícia por `to` quando swap=true e match casa", () => {
    const chosen: Grant = { type: "skill", skill: "Luta" };
    expect(swapOption(chosen, swappable, true)).toEqual({ type: "ability", abilityId: "poder-geral" });
  });
  it("não troca quando não há swappable", () => {
    const chosen: Grant = { type: "skill", skill: "Luta" };
    expect(swapOption(chosen, undefined, true)).toBe(chosen);
  });
});

describe("resolveChoiceGrants", () => {
  it("mapeia picks aplicando troca por pick", () => {
    const choice = { swappable: { match: "skill" as const, to: { type: "ability", abilityId: "p" } as Grant } };
    const out = resolveChoiceGrants(choice, [
      { option: { type: "skill", skill: "Luta" }, swap: true },
      { option: { type: "skill", skill: "Pontaria" }, swap: false },
    ]);
    expect(out[0]).toEqual({ type: "ability", abilityId: "p" });
    expect(out[1]).toEqual({ type: "skill", skill: "Pontaria" });
  });
});

describe("resolveGrants — choice com query dinâmica", () => {
  const mockPowers = [
    { id: "esquiva", name: "Esquiva", category: "combat" as const, prerequisites: [], description: "", grants: [{ type: "defense" as const, value: 2 }] },
    { id: "magia-discreta", name: "Magia Discreta", category: "magic" as const, prerequisites: [], description: "", grants: [] },
  ];

  it("popula options a partir do powerCatalog filtrado por category", () => {
    const choice: Grant = {
      type: "choice",
      choiceId: "origem:combate",
      pick: 1,
      options: [],
      query: { entity: "power", category: ["combat"] },
    };
    const r = resolveGrants([choice], ctx({ powerCatalog: mockPowers }));
    const pc = r.pendingChoices[0];
    expect(pc.options).toHaveLength(1);
    expect(pc.options[0]).toEqual({ type: "ability", abilityId: "esquiva" });
    expect(pc.query).toEqual({ entity: "power", category: ["combat"] });
  });

  it("query é aditiva: combina options estáticos com query-resolved", () => {
    const choice: Grant = {
      type: "choice",
      choiceId: "origem:misto",
      pick: 2,
      options: [{ type: "skill", skill: "Luta" }],
      query: { entity: "power", category: ["combat"] },
    };
    const r = resolveGrants([choice], ctx({ powerCatalog: mockPowers }));
    const pc = r.pendingChoices[0];
    // 1 static + 1 combat power = 2 options
    expect(pc.options).toHaveLength(2);
    expect(pc.options.some(o => o.type === "skill" && o.skill === "Luta")).toBe(true);
    expect(pc.options.some(o => o.type === "ability" && o.abilityId === "esquiva")).toBe(true);
  });

  it("sem powerCatalog, query é ignorada (usa só options estáticos)", () => {
    const choice: Grant = {
      type: "choice",
      choiceId: "origem:semcatalog",
      pick: 1,
      options: [{ type: "skill", skill: "Luta" }],
      query: { entity: "power", category: ["combat"] },
    };
    const r = resolveGrants([choice], ctx());
    const pc = r.pendingChoices[0];
    expect(pc.options).toHaveLength(1);
  });

  it("choice com query resolvido não enfileira pendingChoice", () => {
    const choice: Grant = {
      type: "choice",
      choiceId: "origem:combate",
      pick: 1,
      options: [],
      query: { entity: "power", category: ["combat"] },
    };
    const r = resolveGrants([choice], ctx({
      powerCatalog: mockPowers,
      resolvedChoices: { "origem:combate": [{ type: "ability", abilityId: "esquiva" }] },
    }));
    expect(r.pendingChoices).toHaveLength(0);
  });
});

describe("spellAccess (acesso a listas de magia)", () => {
  it("coleta regras diretas de spellAccess", () => {
    const r = resolveGrants(
      [{ type: "spellAccess", traditions: ["divina"] }],
      ctx()
    );
    expect(r.spellAccessRules).toEqual([{ traditions: ["divina"], schools: undefined }]);
  });

  it("coleta regras vindas de um choice resolvido (escolas do Bardo)", () => {
    const choice: Grant = {
      type: "choice",
      choiceId: "bardo-escolas",
      pick: 3,
      options: [
        { type: "spellAccess", traditions: ["arcana"], schools: ["Abjuração"] },
        { type: "spellAccess", traditions: ["arcana"], schools: ["Evocação"] },
        { type: "spellAccess", traditions: ["arcana"], schools: ["Ilusão"] },
        { type: "spellAccess", traditions: ["arcana"], schools: ["Necromancia"] },
      ],
    };
    const r = resolveGrants([choice], ctx({
      resolvedChoices: {
        "bardo-escolas": [
          { type: "spellAccess", traditions: ["arcana"], schools: ["Evocação"] },
          { type: "spellAccess", traditions: ["arcana"], schools: ["Ilusão"] },
          { type: "spellAccess", traditions: ["arcana"], schools: ["Necromancia"] },
        ],
      },
    }));
    expect(r.spellAccessRules).toHaveLength(3);
    expect(r.spellAccessRules.map((x) => x.schools?.[0])).toEqual(
      ["Evocação", "Ilusão", "Necromancia"]
    );
    expect(r.pendingChoices).toHaveLength(0); // 3 de 3 escolhidas
  });

  it("mergeResolved concatena spellAccessRules de várias fontes", () => {
    const a = resolveGrants([{ type: "spellAccess", traditions: ["arcana"] }], ctx());
    const b = resolveGrants([{ type: "spellAccess", traditions: ["divina"], schools: ["Evocação"] }], ctx());
    const m = mergeResolved([a, b]);
    expect(m.spellAccessRules).toHaveLength(2);
  });
});

describe("choice com query de item", () => {
  it("resolve opções de item via itemCatalog para pendingChoices", () => {
    const itemCatalog = {
      "Espada Longa": { name: "Espada Longa", category: "weapon" as const, weaponCategory: "marcial" as const, weight: 1, price: "50 TO", equipSlot: "mainHand" as const, description: "" },
      "Adaga":        { name: "Adaga", category: "weapon" as const, weaponCategory: "simples" as const, weight: 0.5, price: "5 TO", equipSlot: "mainHand" as const, description: "" },
    };
    const grants: Grant[] = [{
      type: "choice", choiceId: "soldado:arma", pick: 1, options: [],
      query: { entity: "item", category: ["weapon"], weaponCategory: "marcial" },
    }];
    const out = resolveGrants(grants, ctx({ itemCatalog }));
    const pending = out.pendingChoices.find((p) => p.choiceId === "soldado:arma");
    expect(pending).toBeDefined();
    expect(pending!.options.map((o) => (o as { itemId: string }).itemId)).toEqual(["Espada Longa"]);
  });
});

describe("grantBundle", () => {
  it("expande grants internos quando bundle está em resolvedChoices", () => {
    const result = resolveGrants(
      [
        {
          type: "choice",
          choiceId: "test:linhagem",
          pick: 1,
          options: [],
        },
      ],
      ctx({
        resolvedChoices: {
          "test:linhagem": [
            {
              type: "grantBundle",
              label: "Aggelus",
              grants: [
                { type: "attribute", attr: "int", value: 2 },
                { type: "attribute", attr: "cha", value: 1 },
              ],
            },
          ],
        },
      })
    );
    expect(totalFor(result.modifiers, T.attribute("int"))).toBe(2);
    expect(totalFor(result.modifiers, T.attribute("cha"))).toBe(1);
  });

  it("bundle aninhado não gera pendingChoice quando escolha satisfeita", () => {
    const result = resolveGrants(
      [
        {
          type: "choice",
          choiceId: "test:linhagem",
          pick: 1,
          options: [],
        },
      ],
      ctx({
        resolvedChoices: {
          "test:linhagem": [
            {
              type: "grantBundle",
              label: "Aggelus",
              grants: [{ type: "attribute", attr: "int", value: 2 }],
            },
          ],
        },
      })
    );
    expect(result.pendingChoices).toHaveLength(0);
  });
});

describe("castingAttrOverride", () => {
  it("coleta overrides de tradição", () => {
    const r = resolveGrants(
      [{ type: "castingAttrOverride", scope: "arcana", attr: "cha" }],
      ctx({})
    );
    expect(r.castingAttrOverrides).toEqual([{ scope: "arcana", attr: "cha" }]);
  });
});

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

describe("tatuagem-mistica (Qareen)", () => {
  it("concede choice de magia 1º círculo arcana, com castingAttr cha em cada opção", () => {
    const r = resolveGrants(
      [{ type: "ability", abilityId: "tatuagem-mistica" }],
      ctx({ abilityDefs: ABILITY_DEFS, spells: SPELLS })
    );
    const pc = r.pendingChoices.find((p) => p.choiceId === "qareen-tatuagem-mistica");
    expect(pc).toBeDefined();
    expect(pc!.options.length).toBeGreaterThan(0);
    expect(
      pc!.options.every(
        (o) => o.type === "spell" && (o as { castingAttr?: string }).castingAttr === "cha"
      )
    ).toBe(true);
  });
});

describe("resistencia-elemental (Qareen)", () => {
  it("oferece escolha de 1 entre 6 resistências elementais de valor 10", () => {
    const r = resolveGrants(
      [{ type: "ability", abilityId: "resistencia-elemental" }],
      ctx({ abilityDefs: ABILITY_DEFS })
    );
    const pc = r.pendingChoices.find((p) => p.choiceId === "qareen-resistencia-elemental");
    expect(pc).toBeDefined();
    expect(pc!.options).toHaveLength(6);
    expect(pc!.options.every((o) => o.type === "resistance" && o.value === 10)).toBe(true);
    const types = pc!.options.map((o) => (o as { damageType: string }).damageType);
    expect(types).toEqual(["fogo", "frio", "acido", "eletricidade", "luz", "trevas"]);
  });
});

describe("stacking por bonusType (Fase 4)", () => {
  it("mesmo bonusType de perícia → vale o maior", () => {
    const out = resolveGrants([
      { type: "skillBonus", skill: "Percepção", value: 2, bonusType: "parceiro" },
      { type: "skillBonus", skill: "Percepção", value: 1, bonusType: "parceiro" },
    ], ctx());
    expect(totalFor(out.modifiers, T.skill("Percepção"))).toBe(2);
  });
  it("tipos distintos de perícia → somam", () => {
    const out = resolveGrants([
      { type: "skillBonus", skill: "Percepção", value: 2, bonusType: "parceiro" },
      { type: "skillBonus", skill: "Percepção", value: 1, bonusType: "magia" },
    ], ctx());
    expect(totalFor(out.modifiers, T.skill("Percepção"))).toBe(3);
  });
  it("skillBonus SEM bonusType soma em skillBonusFlat (e não entra em typed)", () => {
    const out = resolveGrants([
      { type: "skillBonus", skill: "Furtividade", value: 2 },
      { type: "skillBonus", skill: "Furtividade", value: 1 },
    ], ctx());
    expect(totalFor(out.modifiers, T.skill("Furtividade"))).toBe(3);
    // Sem bonusType, e é por isso que somam: nada os agrupa num balde de tipo.
    expect(out.modifiers.every((m) => m.bonusType === undefined)).toBe(true);
  });
  it("defense com bonusType → typedBonuses.defense; sem bonusType → defenseBonus (não-regressão)", () => {
    const typed = resolveGrants([{ type: "defense", value: 2, bonusType: "armadura-natural" }], ctx());
    expect(totalFor(typed.modifiers, T.defense)).toBe(2);
    expect(typed.modifiers[0].bonusType).toBe("armadura-natural");
    const untyped = resolveGrants([{ type: "defense", value: 2 }], ctx());
    expect(totalFor(untyped.modifiers, T.defense)).toBe(2);
    expect(untyped.modifiers[0].bonusType).toBeUndefined();
  });
  it("mergeResolved: mesmo bonusType entre fontes → max; untyped flat → soma", () => {
    const a = resolveGrants([{ type: "skillBonus", skill: "Percepção", value: 2, bonusType: "parceiro" }, { type: "skillBonus", skill: "Reflexos", value: 1 }], ctx());
    const b = resolveGrants([{ type: "skillBonus", skill: "Percepção", value: 3, bonusType: "parceiro" }, { type: "skillBonus", skill: "Reflexos", value: 1 }], ctx());
    const m = mergeResolved([a, b]);
    expect(totalFor(m.modifiers, T.skill("Percepção"))).toBe(3); // mesmo tipo: max
    expect(totalFor(m.modifiers, T.skill("Reflexos"))).toBe(2); // sem tipo: soma
  });
});

// ─── pickByLevel ────────────────────────────────────────────────
describe("pickByLevel", () => {
  const faixas = [
    { min: 1, dice: "1d6" },
    { min: 7, dice: "1d8" },
    { min: 15, dice: "2d6" },
  ];

  it("vale a maior faixa já alcançada", () => {
    expect(pickByLevel(faixas, 1)?.dice).toBe("1d6");
    expect(pickByLevel(faixas, 6)?.dice).toBe("1d6");
    expect(pickByLevel(faixas, 7)?.dice).toBe("1d8");
    expect(pickByLevel(faixas, 14)?.dice).toBe("1d8");
    expect(pickByLevel(faixas, 20)?.dice).toBe("2d6");
  });

  it("devolve undefined quando nenhuma faixa foi alcançada", () => {
    expect(pickByLevel([{ min: 5, dice: "1d8" }], 1)).toBeUndefined();
    expect(pickByLevel([], 20)).toBeUndefined();
  });

  it("independe da ordem em que as faixas foram declaradas", () => {
    const bagunçada = [{ min: 15, dice: "2d6" }, { min: 1, dice: "1d6" }, { min: 7, dice: "1d8" }];
    expect(pickByLevel(bagunçada, 8)?.dice).toBe("1d8");
  });

  it("entre faixas de mesmo `min`, vence a primeira declarada", () => {
    // Contrato herdado do `[...arr].filter().sort()[0]` que isto substitui:
    // o sort da engine é estável, então o empate ficava com a primeira. Dado
    // malformado não deveria mudar de resultado por causa da refatoração.
    expect(pickByLevel([{ min: 3, dice: "1d6" }, { min: 3, dice: "1d10" }], 5)?.dice).toBe("1d6");
  });

  it("não muta nem reordena a lista recebida", () => {
    const original = [{ min: 15, dice: "2d6" }, { min: 1, dice: "1d6" }];
    pickByLevel(original, 20);
    expect(original.map((f) => f.min)).toEqual([15, 1]);
  });
});
