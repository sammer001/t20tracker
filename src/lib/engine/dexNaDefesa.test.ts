// Armadura pesada não aplica Destreza na Defesa (Tormenta20, cap. Equipamento).
// Exceções: melhoria Delicada (1 ponto) e armadura pesada de mitral (até 2).
import { describe, it, expect } from "vitest";
import { deriveCharacter, dexNaDefesa, type ArmorPiece, type DeriveInput } from "./character";

const leve: ArmorPiece = { defenseBonus: 2, armorPenalty: 0, armorCategory: "leve" };
const pesada: ArmorPiece = { defenseBonus: 6, armorPenalty: 2, armorCategory: "pesada" };

function defesa(dex: number, armor: ArmorPiece | null) {
  const input: DeriveInput = {
    baseScores: { str: 10, dex, con: 10, int: 10, wis: 10, cha: 10 },
    level: 1, pmClasses: [], pmAttr: "int", grants: [], resolvedChoices: {},
    trainedSkills: new Set(), inventory: [], tibares: 0, hasMochila: false,
    equippedArmor: armor, equippedShield: null, size: "Médio",
  };
  return deriveCharacter(input).defense;
}

describe("Destreza na Defesa com armadura", () => {
  it("sem armadura e com leve: Destreza inteira", () => {
    expect(defesa(16, null)).toBe(13);
    expect(defesa(16, leve)).toBe(15);
  });

  it("pesada: Destreza não soma", () => {
    expect(defesa(16, pesada)).toBe(16); // 10 + 6
  });

  it("pesada com dexCap (Delicada = 1, mitral = 2) limita o bônus", () => {
    expect(defesa(16, { ...pesada, dexCap: 1 })).toBe(17);
    expect(defesa(16, { ...pesada, dexCap: 2 })).toBe(18);
    expect(defesa(12, { ...pesada, dexCap: 2 })).toBe(17); // Des +1 < teto
  });

  it("pesada: Destreza negativa não é aplicada", () => {
    expect(defesa(8, pesada)).toBe(16);
    expect(dexNaDefesa(-1, pesada)).toBe(0);
  });
});
