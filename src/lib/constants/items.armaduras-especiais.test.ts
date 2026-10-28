// Armaduras da expansão cujo efeito depende do tipo de ataque ou de magia:
// o número precisa chegar à ficha como bônus SITUACIONAL (a ficha não sabe com
// que arma o inimigo ataca), sem alterar a Defesa fixa.
import { describe, it, expect } from "vitest";
import { CREATION_ITEMS } from "./items";
import { deriveCharacter, collectGrants, type DeriveInput } from "../engine/character";

function derivaCom(nome: string) {
  const base: DeriveInput = {
    baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    level: 1,
    pmClasses: [],
    pmAttr: "int",
    grants: collectGrants({ equippedCreationItems: [CREATION_ITEMS[nome]] }),
    resolvedChoices: {},
    trainedSkills: new Set(),
    inventory: [],
    tibares: 0,
    hasMochila: false,
    equippedArmor: null,
    equippedShield: null,
    size: "Médio",
  };
  return deriveCharacter(base);
}

function situacional(d: ReturnType<typeof derivaCom>, when: string) {
  return d.situationalBonuses.filter((s) => s.when === when).flatMap((s) => s.grants);
}

describe("armaduras com bônus situacional por tipo de ataque", () => {
  it.each([
    ["Brigantina", "vs-ataque-perfuracao", -2],
    ["Armadura de Justa", "vs-ataque-perfuracao", 2],
    ["Colete Fora da Lei", "vs-ataque-disparo", 2],
  ])("%s: %s %i na Defesa, fora da soma fixa", (nome, when, valor) => {
    const d = derivaCom(nome);
    expect(situacional(d, when as string)).toEqual([{ type: "defense", value: valor }]);
  });

  it("Armadura de Chumbo: +2 nos testes de resistência contra magia", () => {
    const g = situacional(derivaCom("Armadura de Chumbo"), "vs-magia");
    expect(g.map((x) => (x.type === "skillBonus" ? x.skill : null)).sort())
      .toEqual(["Fortitude", "Reflexos", "Vontade"]);
  });

  it("Armadura de Pedra: redução de dano 2 geral", () => {
    expect(derivaCom("Armadura de Pedra").resistances.geral).toBe(2);
  });
});
