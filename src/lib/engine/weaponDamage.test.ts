// ============================================================
// TESTES — modificadores de dano de arma
// ============================================================
// A rolagem de dano somava só a notação da arma: um Bárbaro FOR +4 com Machado
// Grande rolava 1d12 cru. Estes testes fixam a regra de T20 (corpo a corpo e
// arremesso somam Força; arco e besta não somam nada) e o escopo dos
// damageBonus de poder por weaponGroup.

import { describe, it, expect } from "vitest";
import { addsStrengthToDamage, damageModifiers, sumDamageModifiers } from "./weaponDamage";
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
