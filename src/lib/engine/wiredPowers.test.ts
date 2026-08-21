// ============================================================
// TESTES — poderes/habilidades ligados à fiação de combate
// ============================================================
// A varredura achou 48 entradas prometendo número de combate com grants
// vazios. Estas são as que o vocabulário atual já expressa. O teste que mais
// importa é o primeiro: poder ATIVO não pode valer sem o toggle — sem o
// marcador `activation`, um poder de 2 PM aplicaria o bônus o tempo todo,
// que é pior que a lacuna que estávamos fechando.

import { describe, it, expect } from "vitest";
import { resolveGrants } from "./grants";
import { ABILITY_DEFS } from "../data/abilities";
import { ALL_POWERS } from "../data/powers";
import { attackModifiers, critProfile, damageDiceFor, damageModifiers } from "./weaponBonuses";
import { CREATION_ITEMS } from "../constants/items";

const abilityDefs = {
  ...Object.fromEntries(
    Object.entries(ABILITY_DEFS).map(([id, a]) => [id, { grants: a.grants, type: a.type }])
  ),
  ...Object.fromEntries(ALL_POWERS.map((p) => [p.id, { grants: p.grants, type: p.activation }])),
};

const MODS = { str: 2, dex: 3, con: 1, int: 0, wis: 1, cha: 3 };
const espada = CREATION_ITEMS["Espada Longa"];
const arco = CREATION_ITEMS["Arco Longo"];
const florete = CREATION_ITEMS["Florete"];

function resolver(id: string, ligado: boolean, level = 5) {
  return resolveGrants([{ type: "ability", abilityId: id }], {
    level,
    abilityDefs,
    activeToggles: ligado ? [id] : [],
  });
}

describe("poder ativo respeita o toggle", () => {
  const ativos = [
    "mira-apurada",
    "bucaneiro-en-garde",
    "cavaleiro-investida-destruidora",
    "paladino-julgamento-vindicacao",
    "thwor-furia-divina",
    "arsenal-sangue-de-ferro",
    "azgher-espada-solar",
    "presas-primordiais",
  ];

  for (const id of ativos) {
    it(`${id} não age desligado`, () => {
      const r = resolver(id, false);
      expect(r.attackBonuses).toEqual([]);
      expect(r.damageBonuses).toEqual([]);
      expect(r.damageDiceBonuses).toEqual([]);
      expect(r.critModifiers).toEqual([]);
      expect(r.naturalWeapons).toEqual([]);
    });
  }
});

describe("valores de cada poder ligado", () => {
  it("Fúria Divina: +2 ataque e +2 dano, só corpo a corpo", () => {
    const r = resolver("thwor-furia-divina", true);
    expect(attackModifiers(espada, MODS, r.attackBonuses)).toEqual([{ label: "poder", value: 2 }]);
    expect(attackModifiers(arco, MODS, r.attackBonuses)).toEqual([]);
    expect(damageModifiers(arco, MODS, r.damageBonuses)).toEqual([]);
  });

  it("Sangue de Ferro: +2 dano em qualquer arma, mais RD 5", () => {
    const r = resolver("arsenal-sangue-de-ferro", true);
    expect(damageModifiers(arco, MODS, r.damageBonuses)).toEqual([{ label: "poder", value: 2 }]);
    expect(r.resistances["geral"]).toBe(5);
  });

  it("Espada Solar: +1d6 corpo a corpo", () => {
    const r = resolver("azgher-espada-solar", true);
    expect(damageDiceFor(espada, r.damageDiceBonuses)).toEqual(["1d6"]);
    expect(damageDiceFor(arco, r.damageDiceBonuses)).toEqual([]);
  });

  it("Presas Primordiais: vira arma natural rolável", () => {
    const r = resolver("presas-primordiais", true);
    expect(r.naturalWeapons).toHaveLength(1);
    expect(r.naturalWeapons[0].name).toBe("Presas");
  });

  it("Mira Apurada: +2 ataque e margem, só à distância", () => {
    const r = resolver("mira-apurada", true);
    expect(attackModifiers(arco, MODS, r.attackBonuses)).toEqual([{ label: "poder", value: 2 }]);
    expect(attackModifiers(espada, MODS, r.attackBonuses)).toEqual([]);
    // Arco Longo é margem 19 de fábrica; com o poder vai a 17.
    expect(critProfile(arco, r.critModifiers).margin).toBe(18);
    expect(critProfile(espada, r.critModifiers).margin).toBe(espada.critMargin);
  });

  it("En Garde: margem +2 em arma leve/ágil e +2 de Defesa", () => {
    const r = resolver("bucaneiro-en-garde", true);
    expect(critProfile(florete, r.critModifiers).margin).toBe(16); // 18 de fábrica
    expect(critProfile(espada, r.critModifiers).margin).toBe(19);  // fora do grupo
    expect(r.defenseBonus).toBe(2);
  });

  it("Investida Destruidora: +2d8", () => {
    const r = resolver("cavaleiro-investida-destruidora", true);
    expect(damageDiceFor(espada, r.damageDiceBonuses)).toEqual(["2d8"]);
  });

  it("Vindicação: +1 ataque e +1d8 dano", () => {
    const r = resolver("paladino-julgamento-vindicacao", true);
    expect(attackModifiers(espada, MODS, r.attackBonuses)).toEqual([{ label: "poder", value: 1 }]);
    expect(damageDiceFor(espada, r.damageDiceBonuses)).toEqual(["1d8"]);
  });
});

describe("poder passivo não precisa de toggle", () => {
  it("Lutador de Chão dá +2 em derrubar sem estar ligado", () => {
    const r = resolver("lutador-lutador-de-chao", false);
    expect(r.maneuverBonuses).toEqual([{ maneuver: "derrubar", value: 2 }]);
  });
});
