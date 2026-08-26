// ============================================================
// TESTES — o poder escolhido chega mesmo na ficha
// ============================================================
// Cobre o caminho REAL: o poder entra por um nó `choice` (o "poder por nível"
// da classe, os benefícios de origem) e precisa aparecer nos números
// derivados. Vários poderes tinham `grants: []` — o jogador escolhia e nada
// acontecia. Um teste por efeito que hoje é numérico de verdade.

import { describe, it, expect } from "vitest";
import { deriveCharacter, type DerivedCharacter } from "./character";
import { ALL_POWERS, POWER_BY_ID } from "../data/powers";
import { ORIGIN_BY_ID } from "../constants/origins";
import type { Grant } from "../../types/grants";

const CHOICE_ID = "classe-poder-nivel-2";

// Deriva com o poder escolhido pela mesma via da UI: um `choice` de poder
// resolvido em resolvedChoices.
function comPoder(powerId: string, level = 5): DerivedCharacter {
  return derive([{ type: "ability", abilityId: powerId }], level);
}

function semPoder(level = 5): DerivedCharacter {
  return derive([], level);
}

function derive(escolhidos: Grant[], level: number): DerivedCharacter {
  return deriveCharacter({
    baseScores: { str: 14, dex: 12, con: 12, int: 14, wis: 12, cha: 10 },
    level,
    pmClasses: [{ pmPerLevel: 4, level }],
    pmAttr: "int",
    grants: [
      {
        type: "choice",
        choiceId: CHOICE_ID,
        pick: 1,
        options: [],
        query: { entity: "power", category: ["class", "combat", "destiny", "magic", "tormenta"] },
      },
    ],
    resolvedChoices: { [CHOICE_ID]: escolhidos },
    trainedSkills: new Set(),
    inventory: [],
    tibares: 0,
    hasMochila: false,
    powerCatalog: ALL_POWERS,
  });
}

describe("bônus de perícia de poderes que antes não faziam nada", () => {
  const casos: [string, string, number][] = [
    ["punguista", "Ladinagem", 2],
    ["detetive", "Investigação", 2],
    ["esse-cheiro", "Fortitude", 2],
    ["pescador-golpe-certeiro", "Iniciativa", 2],
    ["atletico", "Atletismo", 2],
  ];

  for (const [powerId, skill, esperado] of casos) {
    it(`${powerId} → +${esperado} em ${skill}`, () => {
      const delta = comPoder(powerId).skillModifiers[skill] - semPoder().skillModifiers[skill];
      expect(delta).toBe(esperado);
    });
  }

  it("Guarda Experiente dá as três perícias de uma vez", () => {
    const base = semPoder();
    const com = comPoder("carcereiro-guarda-experiente");
    for (const skill of ["Enganação", "Furtividade", "Intimidação"]) {
      expect(com.skillModifiers[skill] - base.skillModifiers[skill]).toBe(2);
    }
  });
});

describe("marca da gangue (Capanga)", () => {
  // O +2 em Intimidação é da ORIGEM, não do poder: tatuagem e adereço são só a
  // forma da marca. O teste fixa isso para ninguém "consertar" duplicando.
  it("Tatuagem de Gangue não carrega o bônus — quem carrega é a origem", () => {
    expect(POWER_BY_ID["tatuagem-de-gangue"].grants).toEqual([]);
    const capanga = ORIGIN_BY_ID["capanga"].grants ?? [];
    expect(capanga).toContainEqual({ type: "skillBonus", skill: "Intimidação", value: 2 });
  });
});

describe("limite de carga", () => {
  it("Mochileiro soma 5 espaços", () => {
    expect(comPoder("mochileiro").maxLoad - semPoder().maxLoad).toBe(5);
  });
  it("Costas Largas soma 5 espaços", () => {
    expect(comPoder("costas-largas").maxLoad - semPoder().maxLoad).toBe(5);
  });
  it("Inventário Organizado soma a Inteligência", () => {
    // int 14 → modificador 2 na escala T20 do projeto.
    const com = comPoder("inventario-organizado");
    expect(com.maxLoad - semPoder().maxLoad).toBe(com.modifiers.int);
  });
});

describe("resistências", () => {
  it("Mestre Carpinteiro dá redução de corte 2", () => {
    expect(comPoder("carpinteiro-guilda-mestre-carpinteiro").resistances["corte"]).toBe(2);
  });
  it("Profanador Experiente dá redução de trevas 5", () => {
    expect(comPoder("ladrao-de-tumulos-profanador-experiente").resistances["trevas"]).toBe(5);
  });
});

describe("bônus situacionais viram linha marcável na ficha", () => {
  const casos: [string, string][] = [
    ["insciente-desprezo-a-magia", "vs-magia"],
    ["barbaro-superstição", "vs-magia"],
    ["lutador-convencido", "vs-encantamento"],
    ["ladino-saqueador-de-tumbas", "vs-armadilhas"],
    ["ladino-escapista", "escapando-ou-fugindo"],
    ["esforcado", "teste-estendido"],
    ["cocheiro-maos-firmes-nas-redeas", "pilotando-veiculo"],
  ];

  for (const [powerId, when] of casos) {
    it(`${powerId} → situacional "${when}"`, () => {
      const situacionais = comPoder(powerId).situationalBonuses.map((s) => s.when);
      expect(situacionais).toContain(when);
    });
  }
});

describe("condição intrínseca resolve sozinha", () => {
  it("Especialização em Armadura só dá RD 5 com armadura pesada", () => {
    const base = {
      baseScores: { str: 14, dex: 12, con: 12, int: 12, wis: 12, cha: 10 },
      level: 12,
      pmClasses: [{ pmPerLevel: 4, level: 12 }],
      pmAttr: "int" as const,
      grants: [{ type: "ability" as const, abilityId: "guerreiro-especializacao-em-armadura" }],
      resolvedChoices: {},
      trainedSkills: new Set<string>(),
      inventory: [],
      tibares: 0,
      hasMochila: false,
      powerCatalog: ALL_POWERS,
    };
    const semArmadura = deriveCharacter(base);
    const comPesada = deriveCharacter({
      ...base,
      equippedArmor: { defenseBonus: 5, armorPenalty: 5, armorCategory: "pesada" },
    });
    expect(semArmadura.resistances["geral"]).toBeUndefined();
    expect(comPesada.resistances["geral"]).toBe(5);
  });
});

describe("manobras", () => {
  it("Mão na Boca dá +2 em agarrar", () => {
    expect(comPoder("ladino-mao-na-boca").resolved.maneuverBonuses).toEqual([
      { maneuver: "agarrar", value: 2 },
    ]);
  });
});

describe("poder com escolha interna cobra a escolha", () => {
  it("Etiqueta enfileira a escolha entre Diplomacia e Nobreza", () => {
    const pendentes = comPoder("cavaleiro-etiqueta").pendingChoices.map((c) => c.choiceId);
    expect(pendentes).toContain("cavaleiro-etiqueta:pericia");
  });
});

describe("catálogo", () => {
  it("todo poder citado nos testes existe no catálogo", () => {
    const ids = [
      "punguista", "detetive", "esse-cheiro", "tatuagem-de-gangue", "pescador-golpe-certeiro",
      "atletico", "carcereiro-guarda-experiente", "mochileiro", "costas-largas",
      "inventario-organizado", "carpinteiro-guilda-mestre-carpinteiro",
      "ladrao-de-tumulos-profanador-experiente", "insciente-desprezo-a-magia",
      "barbaro-superstição", "lutador-convencido", "ladino-saqueador-de-tumbas",
      "ladino-escapista", "esforcado", "cocheiro-maos-firmes-nas-redeas",
      "guerreiro-especializacao-em-armadura", "ladino-mao-na-boca", "cavaleiro-etiqueta",
    ];
    for (const id of ids) expect(POWER_BY_ID[id], id).toBeDefined();
  });
});
