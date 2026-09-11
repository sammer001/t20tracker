// src/lib/dice.test.ts
import { describe, it, expect } from "vitest";
import { DICE_MAX_COUNT, DICE_MOD_LIMIT, diceNotation, rollD20, rollDice, rollFormula } from "./dice";

describe("diceNotation", () => {
  it("escreve a notação com o sinal certo — e some quando o modificador é 0", () => {
    expect(diceNotation(1, 20, 0)).toBe("1d20");
    expect(diceNotation(3, 6, 2)).toBe("3d6+2");
    expect(diceNotation(2, 8, -1)).toBe("2d8-1");
  });

  it("a notação que ela escreve é a que rollFormula entende", () => {
    // Se as duas divergirem, a rolagem livre devolve 0 calada.
    const r = rollFormula(diceNotation(2, 6, 3));
    expect(r.rolls).toHaveLength(2);
    expect(r.flat).toBe(3);
  });
});

describe("rollDice", () => {
  it("rola a quantidade pedida, cada dado dentro da faixa", () => {
    for (let i = 0; i < 50; i++) {
      const { rolls, total, flat } = rollDice(3, 6, 2);
      expect(rolls).toHaveLength(3);
      for (const d of rolls) expect(d).toBeGreaterThanOrEqual(1);
      for (const d of rolls) expect(d).toBeLessThanOrEqual(6);
      expect(flat).toBe(2);
      expect(total).toBe(rolls.reduce((s, d) => s + d, 0) + 2);
    }
  });

  it("modificador negativo entra na conta", () => {
    const { rolls, total } = rollDice(1, 4, -2);
    expect(total).toBe(rolls[0] - 2);
  });

  it("prende quantidade e modificador nos limites, sem quebrar a notação", () => {
    expect(rollDice(999, 20, 0).rolls).toHaveLength(DICE_MAX_COUNT);
    expect(rollDice(0, 20, 0).rolls).toHaveLength(1);
    expect(rollDice(1, 20, 999).flat).toBe(DICE_MOD_LIMIT);
    expect(rollDice(1, 20, -999).flat).toBe(-DICE_MOD_LIMIT);
  });

  it("quantidade fracionária (input digitado) é truncada em vez de virar NaN", () => {
    const r = rollDice(2.7, 6, 1.9);
    expect(r.rolls).toHaveLength(2);
    expect(r.flat).toBe(1);
    expect(r.notation).toBe("2d6+1");
  });

  it("d100 rola de 1 a 100", () => {
    for (let i = 0; i < 50; i++) {
      const { total } = rollDice(1, 100, 0);
      expect(total).toBeGreaterThanOrEqual(1);
      expect(total).toBeLessThanOrEqual(100);
    }
  });
});

describe("rollD20", () => {
  it("devolve inteiro de 1 a 20, e alcança as duas pontas", () => {
    const vistos = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const d = rollD20();
      expect(Number.isInteger(d)).toBe(true);
      expect(d).toBeGreaterThanOrEqual(1);
      expect(d).toBeLessThanOrEqual(20);
      vistos.add(d);
    }
    // Crítico e falha crítica dependem de 20 e 1 saírem de verdade — um RNG
    // com off-by-one numa das pontas passaria no teste de faixa acima.
    expect(vistos.has(1)).toBe(true);
    expect(vistos.has(20)).toBe(true);
    expect(vistos.size).toBe(20);
  });
});
