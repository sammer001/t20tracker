// Tamanho (Tormenta20, "Toques Finais"): afeta Furtividade e manobras, NUNCA a
// Defesa, o ataque ou a carga.
import { describe, it, expect } from "vitest";
import { deriveCharacter, type DeriveInput } from "./character";
import { SIZE_MODIFIER } from "../constants/sizes";
import type { Size } from "../../types/index";

function derive(size: Size) {
  const input: DeriveInput = {
    baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    level: 1, pmClasses: [], pmAttr: "int", grants: [], resolvedChoices: {},
    trainedSkills: new Set(), inventory: [], tibares: 0, hasMochila: false,
    equippedArmor: null, equippedShield: null, size,
  };
  return deriveCharacter(input);
}

describe("tamanho", () => {
  it("tabela do livro: Furtividade / manobras", () => {
    expect(SIZE_MODIFIER).toEqual({
      "Minúsculo": { stealth: 5, maneuver: -5 },
      "Pequeno": { stealth: 2, maneuver: -2 },
      "Médio": { stealth: 0, maneuver: 0 },
      "Grande": { stealth: -2, maneuver: 2 },
      "Enorme": { stealth: -5, maneuver: 5 },
      "Colossal": { stealth: -10, maneuver: 10 },
    });
  });

  it("não altera a Defesa nem a carga", () => {
    const medio = derive("Médio");
    for (const s of ["Minúsculo", "Pequeno", "Grande", "Enorme", "Colossal"] as Size[]) {
      expect(derive(s).defense).toBe(medio.defense);
      expect(derive(s).maxLoad).toBe(medio.maxLoad);
    }
  });

  it("altera a Furtividade", () => {
    const base = derive("Médio").skillModifiers["Furtividade"];
    expect(derive("Pequeno").skillModifiers["Furtividade"] - base).toBe(2);
    expect(derive("Minúsculo").skillModifiers["Furtividade"] - base).toBe(5);
    expect(derive("Grande").skillModifiers["Furtividade"] - base).toBe(-2);
    expect(derive("Colossal").skillModifiers["Furtividade"] - base).toBe(-10);
  });

  it("expõe o modificador de manobras", () => {
    expect(derive("Pequeno").sizeModifier.maneuver).toBe(-2);
  });
});
