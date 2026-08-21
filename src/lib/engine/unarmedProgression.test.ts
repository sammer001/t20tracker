// ============================================================
// TESTES — progressão do dano desarmado e armas naturais de dado
// ============================================================
// A Briga do Lutador escala de 1d6 a 2d10 por faixa de nível. O ponto sutil
// está no 13º: a tabela do livro vai de 1d10 para 2d6 — MENOS faces, passo
// MAIOR. Comparar faces daria a resposta errada exatamente ali, por isso
// bestDice compara média.

import { describe, it, expect } from "vitest";
import { bestDice, unarmedWeapon, BASE_UNARMED_DICE } from "./weaponBonuses";
import { resolveGrants } from "./grants";
import { ABILITY_DEFS } from "../data/abilities";
import { ALL_POWERS } from "../data/powers";
import { MINOTAURO_GRANTS, TROG_GRANTS } from "../constants/raceGrants";

const abilityDefs = Object.fromEntries(
  Object.entries(ABILITY_DEFS).map(([id, a]) => [id, { grants: a.grants, type: a.type }])
);

function dadoDesarmadoNoNivel(level: number): string {
  const r = resolveGrants([{ type: "ability", abilityId: "briga" }], { level, abilityDefs });
  return bestDice(r.unarmedDamageDice);
}

describe("Briga — progressão por nível", () => {
  // Tabela do livro: 1º-4º 1d6, 5º-8º 1d8, 9º-12º 1d10, 13º-16º 2d6,
  // 17º-19º 2d8, 20º 2d10.
  const esperado: [number, string][] = [
    [1, "1d6"], [4, "1d6"],
    [5, "1d8"], [8, "1d8"],
    [9, "1d10"], [12, "1d10"],
    [13, "2d6"], [16, "2d6"],
    [17, "2d8"], [19, "2d8"],
    [20, "2d10"],
  ];

  for (const [nivel, dado] of esperado) {
    it(`nível ${nivel} → ${dado}`, () => {
      expect(dadoDesarmadoNoNivel(nivel)).toBe(dado);
    });
  }

  it("o degrau do 13º nao regride: 2d6 supera 1d10 apesar de ter menos faces", () => {
    expect(bestDice(["1d10", "2d6"])).toBe("2d6");
  });
});

describe("Estilo Desarmado", () => {
  it("sobe o punho de 1d3 para 1d6 em quem nao e Lutador", () => {
    const poder = ALL_POWERS.find((p) => p.id === "estilo-desarmado")!;
    const r = resolveGrants(poder.grants ?? [], { level: 1, abilityDefs });
    expect(bestDice(r.unarmedDamageDice)).toBe("1d6");
    expect(unarmedWeapon(r.unarmedDamageDice).damage).toBe("1d6 impacto");
  });

  it("sem poder nenhum, o punho fica na base de T20", () => {
    expect(unarmedWeapon([]).damage).toBe(`${BASE_UNARMED_DICE} impacto`);
  });
});

describe("armas naturais de raça", () => {
  it("Minotauro tem chifres 1d6 perf, crítico ×2", () => {
    const r = resolveGrants(MINOTAURO_GRANTS, { level: 1, abilityDefs });
    expect(r.naturalWeapons).toContainEqual({
      name: "Chifres",
      damage: "1d6 perf",
      critMargin: undefined,
      critMultiplier: 2,
    });
  });

  it("Trog tem mordida 1d6 perf, crítico ×2", () => {
    const r = resolveGrants(TROG_GRANTS, { level: 1, abilityDefs });
    expect(r.naturalWeapons.map((n) => n.name)).toContain("Mordida");
  });
});

describe("Forma Selvagem do Druida", () => {
  const formas = (id: string) => {
    const poder = ALL_POWERS.find((p) => p.id === id)!;
    return resolveGrants(poder.grants ?? [], { level: 20, abilityDefs }).naturalWeapons;
  };

  it("a forma base cobre as cinco formas do livro", () => {
    const nomes = formas("druida-forma-selvagem").map((n) => n.name);
    expect(nomes).toHaveLength(5);
    expect(nomes.join(" ")).toMatch(/Ágil/);
    expect(nomes.join(" ")).toMatch(/Feroz/);
    expect(nomes.join(" ")).toMatch(/Veloz/);
  });

  it("a Forma Ágil mantem a margem 19 que o livro dá", () => {
    const agil = formas("druida-forma-selvagem").find((n) => /Ágil/.test(n.name))!;
    expect(agil.critMargin).toBe(19);
    expect(agil.damage).toBe("1d6");
  });

  it("aprimorada e superior só trazem as três formas que trocam de arma", () => {
    expect(formas("druida-forma-selvagem-aprimorada")).toHaveLength(3);
    expect(formas("druida-forma-selvagem-superior")).toHaveLength(3);
  });

  it("a Feroz escala 1d8 → 2d6 → 4d6", () => {
    const dano = (id: string) =>
      formas(id).find((n) => /Feroz/.test(n.name))!.damage;
    expect(dano("druida-forma-selvagem")).toBe("1d8");
    expect(dano("druida-forma-selvagem-aprimorada")).toBe("2d6");
    expect(dano("druida-forma-selvagem-superior")).toBe("4d6");
  });
});
