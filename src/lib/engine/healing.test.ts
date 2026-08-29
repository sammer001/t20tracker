// ============================================================
// TESTES — vocabulário de cura
// ============================================================
// Trinta magias tinham `type: "cura"` e rolavam o dado cru. O ponto central
// aqui é a diferença entre os dois bônus: Cura Gentil soma UMA VEZ (Carisma),
// Aura Restauradora soma POR DADO. Curar 1d8 ou 5d8 muda a segunda, não a
// primeira — trocar uma pela outra passa despercebido no dado pequeno.

import { describe, it, expect } from "vitest";
import { T, totalFor } from "./modifiers";
import { diceCount, healModifiers, sumHealModifiers } from "./healing";
import { resolveGrants } from "./grants";
import { ABILITY_DEFS } from "../data/abilities";

const abilityDefs = Object.fromEntries(
  Object.entries(ABILITY_DEFS).map(([id, a]) => [id, { grants: a.grants, type: a.type }])
);
const MODS = { str: 0, dex: 1, con: 1, int: 0, wis: 2, cha: 4 };

function resolver(ids: string[], level = 10) {
  return resolveGrants(
    ids.map((id) => ({ type: "ability" as const, abilityId: id })),
    { level, abilityDefs, activeToggles: ids }
  );
}

describe("diceCount", () => {
  it("conta os dados da notação", () => {
    expect(diceCount("1d8")).toBe(1);
    expect(diceCount("1d8+1")).toBe(1);
    expect(diceCount("5d8+5")).toBe(5);
    expect(diceCount("d6")).toBe(1);
  });
});

describe("Cura Gentil — soma uma vez", () => {
  const r = () => resolver(["lena-cura-gentil"]);

  it("soma o Carisma, independente de quantos dados", () => {
    const um = healModifiers("1d8", MODS, r().healBonuses, r().healPerDie);
    const cinco = healModifiers("5d8+5", MODS, r().healBonuses, r().healPerDie);
    expect(sumHealModifiers(um)).toBe(4);
    expect(sumHealModifiers(cinco)).toBe(4);
  });

  it("não vale para cura mundana (o livro diz habilidades MÁGICAS)", () => {
    const mods = healModifiers("1d8", MODS, r().healBonuses, 0, false);
    expect(mods).toEqual([]);
  });
});

describe("Aura Restauradora — soma por dado", () => {
  const r = () => resolver(["lena-aura-restauradora"]);

  it("escala com a quantidade de dados", () => {
    expect(sumHealModifiers(healModifiers("1d8", MODS, [], r().healPerDie))).toBe(1);
    expect(sumHealModifiers(healModifiers("5d8+5", MODS, [], r().healPerDie))).toBe(5);
  });

  it("vale também para cura mundana (não é restrita a mágica)", () => {
    const mods = healModifiers("3d8", MODS, [], r().healPerDie, false);
    expect(sumHealModifiers(mods)).toBe(3);
  });
});

describe("as duas juntas", () => {
  it("Carisma uma vez + 1 por dado", () => {
    const r = resolver(["lena-cura-gentil", "lena-aura-restauradora"]);
    const mods = healModifiers("3d8+3", MODS, r.healBonuses, r.healPerDie);
    // 4 (Car) + 3 (1 por dado × 3) = 7 por fora do dado.
    expect(sumHealModifiers(mods)).toBe(7);
    expect(mods.map((m) => m.label)).toEqual(["Car", "+1/dado"]);
  });
});

describe("Cura pelas Mãos — progressão do livro", () => {
  const dado = (level: number) =>
    resolver(["cura-pelas-maos"], level).healingAbilities[0]?.dice;

  it("só existe a partir do 2º nível", () => {
    expect(resolver(["cura-pelas-maos"], 1).healingAbilities).toEqual([]);
  });

  const esperado: [number, string][] = [
    [2, "1d8+1"], [5, "1d8+1"],
    [6, "2d8+2"], [9, "2d8+2"],
    [10, "3d8+3"], [13, "3d8+3"],
    [14, "4d8+4"], [17, "4d8+4"],
    [18, "5d8+5"], [20, "5d8+5"],
  ];
  for (const [nivel, d] of esperado) {
    it(`nível ${nivel} → ${d}`, () => expect(dado(nivel)).toBe(d));
  }

  it("é ativa: sem o toggle, não aparece", () => {
    const r = resolveGrants([{ type: "ability", abilityId: "cura-pelas-maos" }], {
      level: 10,
      abilityDefs,
      activeToggles: [],
    });
    expect(r.healingAbilities).toEqual([]);
  });
});

describe("Curandeira Perfeita", () => {
  it("entra como bônus de perícia em Cura", () => {
    const r = resolver(["lena-curandeira-perfeita"]);
    expect(totalFor(r.modifiers, T.skill("Cura"))).toBe(2);
  });
});
