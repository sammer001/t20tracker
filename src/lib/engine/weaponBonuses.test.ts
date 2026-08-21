// ============================================================
// TESTES — bônus de arma (ataque, dano e crítico)
// ============================================================
// A rolagem de dano somava só a notação da arma: um Bárbaro FOR +4 com Machado
// Grande rolava 1d12 cru. Estes testes fixam a regra de T20 (corpo a corpo e
// arremesso somam Força; arco e besta não somam nada), o escopo dos grants por
// weaponGroup, e o perfil de crítico com os critModifier aplicados.

import { describe, it, expect } from "vitest";
import {
  addsStrengthToDamage,
  attackModifiers,
  critProfile,
  damageModifiers,
  maneuverModifier,
  sumDamageModifiers,
} from "./weaponBonuses";
import { CREATION_ITEMS } from "../constants/items";

const arma = (nome: string) => {
  const def = CREATION_ITEMS[nome];
  if (!def) throw new Error(`item ausente no catálogo: ${nome}`);
  return def;
};

const MODS = { str: 4, dex: 2, con: 1, int: 0, wis: 3, cha: -1 };

describe("addsStrengthToDamage", () => {
  it("soma em arma corpo a corpo", () => {
    expect(addsStrengthToDamage(arma("Machado Grande"))).toBe(true);
    expect(addsStrengthToDamage(arma("Adaga"))).toBe(true);
  });

  it("soma em arma de arremesso, mesmo classificada como à distância", () => {
    const azagaia = arma("Azagaia");
    expect(azagaia.traits).toContain("arremesso");
    expect(addsStrengthToDamage(azagaia)).toBe(true);
  });

  it("NÃO soma em arco nem besta", () => {
    expect(addsStrengthToDamage(arma("Arco Longo"))).toBe(false);
    expect(addsStrengthToDamage(arma("Besta Pesada"))).toBe(false);
  });

  it("NÃO soma em item que não é arma", () => {
    expect(addsStrengthToDamage(arma("Mochila"))).toBe(false);
  });
});

describe("damageModifiers", () => {
  it("devolve a Força como parcela rotulada no corpo a corpo", () => {
    const mods = damageModifiers(arma("Machado Grande"), MODS);
    expect(mods).toEqual([{ label: "For", value: 4 }]);
    expect(sumDamageModifiers(mods)).toBe(4);
  });

  it("não devolve parcela quando a Força é 0", () => {
    expect(damageModifiers(arma("Machado Grande"), { ...MODS, str: 0 })).toEqual([]);
  });

  it("devolve a Força negativa (penalidade conta)", () => {
    expect(damageModifiers(arma("Adaga"), { ...MODS, str: -1 })).toEqual([
      { label: "For", value: -1 },
    ]);
  });

  it("soma damageBonus de poder sem weaponGroup em qualquer arma", () => {
    const mods = damageModifiers(arma("Arco Longo"), MODS, [{ source: { flat: 2 } }]);
    expect(mods).toEqual([{ label: "poder", value: 2 }]);
  });

  it("resolve damageBonus por atributo", () => {
    const mods = damageModifiers(arma("Arco Longo"), MODS, [
      { source: { attr: "wis" }, weaponGroup: "ranged" },
    ]);
    expect(mods).toEqual([{ label: "Sab", value: 3 }]);
  });

  it("ignora damageBonus cujo weaponGroup a arma não declara", () => {
    // Arco Longo é "ranged"; o bônus mira corpo a corpo.
    const mods = damageModifiers(arma("Arco Longo"), MODS, [
      { source: { attr: "wis" }, weaponGroup: "melee" },
    ]);
    expect(mods).toEqual([]);
  });

  it("acumula Força e bônus de poder na mesma arma", () => {
    const mods = damageModifiers(arma("Machado Grande"), MODS, [
      { source: { flat: 2 }, weaponGroup: "axes-and-hammers" },
    ]);
    expect(sumDamageModifiers(mods)).toBe(6);
    expect(mods.map((m) => m.label)).toEqual(["For", "poder"]);
  });
});

describe("attackModifiers", () => {
  // Ataque nao tem regra base: o atributo ja vem pela pericia (Luta/Pontaria).
  // Forca NAO pode vazar para ca, senao o teste de acerto conta duas vezes.
  it("nao soma Forca sozinho — so os grants", () => {
    expect(attackModifiers(arma("Machado Grande"), MODS)).toEqual([]);
  });

  it("soma o attackBonus escopado no grupo da arma", () => {
    const mods = attackModifiers(arma("Machado Grande"), MODS, [
      { source: { flat: 2 }, weaponGroup: "axes-and-hammers" },
    ]);
    expect(mods).toEqual([{ label: "poder", value: 2 }]);
  });

  it("ignora attackBonus de grupo que a arma nao tem", () => {
    const mods = attackModifiers(arma("Espada Longa"), MODS, [
      { source: { flat: 2 }, weaponGroup: "axes-and-hammers" },
    ]);
    expect(mods).toEqual([]);
  });
});

describe("critProfile", () => {
  it("sem grants, devolve o perfil do proprio item", () => {
    expect(critProfile(arma("Katana"))).toEqual({ margin: 19, multiplier: 2 });
    expect(critProfile(arma("Maça"))).toEqual({ margin: 20, multiplier: 2 });
    // Perfil de fogo: margem 19 E multiplicador 3, os dois vindos do item.
    expect(critProfile(arma("Pistola"))).toEqual({ margin: 19, multiplier: 3 });
  });

  // "margem de ameaca aumenta em +1" ALARGA a faixa: o numero cai.
  it("rangeBonus alarga a margem (19 -> 18), nao aumenta o numero", () => {
    const p = critProfile(arma("Katana"), [{ rangeBonus: 1, weaponGroup: "katana" }]);
    expect(p.margin).toBe(18);
    expect(p.multiplier).toBe(2);
  });

  it("multiplierBonus soma no multiplicador", () => {
    const p = critProfile(arma("Azagaia"), [
      { multiplierBonus: 1, weaponGroup: "azagaias-lancas-tridentes" },
    ]);
    expect(p.multiplier).toBe(3);
  });

  it("ignora critModifier de outro grupo", () => {
    const p = critProfile(arma("Maça"), [{ rangeBonus: 1, weaponGroup: "katana" }]);
    expect(p).toEqual({ margin: 20, multiplier: 2 });
  });

  it("acumula varios grants na mesma arma", () => {
    const p = critProfile(arma("Machadinha"), [
      { rangeBonus: 1 },
      { rangeBonus: 1, weaponGroup: "axes-and-hammers" },
      { multiplierBonus: 1 },
    ]);
    expect(p).toEqual({ margin: 18, multiplier: 4 });
  });

  it("a margem nunca desce de 2 — um 1 natural sempre falha", () => {
    expect(critProfile(arma("Katana"), [{ rangeBonus: 30 }]).margin).toBe(2);
  });
});

describe("maneuverModifier", () => {
  const BONUSES = [
    { maneuver: "derrubar" as const, value: 2 },
    { maneuver: "desarmar" as const, value: 2 },
  ];

  it("soma so o bonus da manobra pedida", () => {
    expect(maneuverModifier("derrubar", BONUSES)).toBe(2);
    expect(maneuverModifier("desarmar", BONUSES)).toBe(2);
  });

  it("manobra sem bonus devolve 0", () => {
    expect(maneuverModifier("quebrar", BONUSES)).toBe(0);
    expect(maneuverModifier("derrubar")).toBe(0);
  });

  it("acumula bonus repetidos da mesma manobra", () => {
    expect(
      maneuverModifier("quebrar", [
        { maneuver: "quebrar", value: 2 },
        { maneuver: "quebrar", value: 1 },
        { maneuver: "derrubar", value: 5 },
      ])
    ).toBe(3);
  });

  // Nobre "Imponente" registra a manobra com value 0 (a troca For->Car nao tem
  // grant proprio). Somar zero nao pode virar NaN nem quebrar a conta.
  it("tolera o marcador de value 0", () => {
    expect(maneuverModifier("derrubar", [{ maneuver: "derrubar", value: 0 }])).toBe(0);
  });
});
