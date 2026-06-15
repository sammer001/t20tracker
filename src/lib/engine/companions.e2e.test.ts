import { describe, it, expect } from "vitest";
import { COMPANIONS } from "../constants/companions";
import { collectGrants, deriveCharacter, type DeriveInput } from "./character";

function baseInput(grants: ReturnType<typeof collectGrants> = []): DeriveInput {
  return {
    baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    level: 1, pmClasses: [], pmAttr: "int",
    grants,
    resolvedChoices: {}, trainedSkills: new Set(),
    inventory: [], tibares: 0, hasMochila: false,
    equippedArmor: null, equippedShield: null, size: "Médio",
  };
}

describe("e2e: companion equipado concede bônus reativo", () => {
  it("Cão de Caça → +2 Percepção e +2 Sobrevivência via collectGrants", () => {
    const grants = collectGrants({ equippedCreationItems: [COMPANIONS["Cão de Caça"]] });
    const sem = deriveCharacter(baseInput());
    const com = deriveCharacter(baseInput(grants));
    expect(com.skillModifiers["Percepção"] - sem.skillModifiers["Percepção"]).toBe(2);
    expect(com.skillModifiers["Sobrevivência"] - sem.skillModifiers["Sobrevivência"]).toBe(2);
  });

  it("dois Cães de Caça (mesmo bonusType 'parceiro') NÃO somam — vale o maior", () => {
    const grants = collectGrants({
      equippedCreationItems: [COMPANIONS["Cão de Caça"], COMPANIONS["Cão de Caça"]],
    });
    const sem = deriveCharacter(baseInput());
    const com = deriveCharacter(baseInput(grants));
    expect(com.skillModifiers["Percepção"] - sem.skillModifiers["Percepção"]).toBe(2); // não 4
    expect(com.skillModifiers["Sobrevivência"] - sem.skillModifiers["Sobrevivência"]).toBe(2); // não 4
  });
});
