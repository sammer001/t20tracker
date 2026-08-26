// ============================================================
// TESTES — carteira de tibares (dinheiro do personagem)
// ============================================================
// Duas regras do livro moram aqui e são lidas por criação e ficha ao mesmo
// tempo: o dinheiro inicial de 1º nível (T$ 4d6) e o custo de carga (1.000 T$
// = 1 espaço). Um piso em zero errado ou um arredondamento pra cima viram
// sobrecarga fantasma na ficha.

import { describe, it, expect } from "vitest";
import {
  STARTING_TIBARES_FORMULA,
  TIBARES_POR_ESPACO,
  formatTibares,
  normalizeTibares,
  rollStartingTibares,
  tibaresSpaces,
} from "./tibares";

describe("rollStartingTibares", () => {
  it("rola quatro d6 (o dinheiro inicial do livro é T$ 4d6)", () => {
    expect(STARTING_TIBARES_FORMULA).toBe("4d6");
    for (let i = 0; i < 200; i++) {
      const { rolls, total } = rollStartingTibares();
      expect(rolls).toHaveLength(4);
      expect(rolls.every((r) => r >= 1 && r <= 6)).toBe(true);
      expect(total).toBe(rolls.reduce((a, b) => a + b, 0));
      expect(total).toBeGreaterThanOrEqual(4);
      expect(total).toBeLessThanOrEqual(24);
    }
  });
});

describe("tibaresSpaces", () => {
  it("só a cada 1.000 tibares completos um espaço é ocupado", () => {
    expect(TIBARES_POR_ESPACO).toBe(1000);
    expect(tibaresSpaces(0)).toBe(0);
    expect(tibaresSpaces(999)).toBe(0);
    expect(tibaresSpaces(1000)).toBe(1);
    expect(tibaresSpaces(2999)).toBe(2);
  });

  it("saldo negativo não devolve espaço", () => {
    expect(tibaresSpaces(-5000)).toBe(0);
  });
});

describe("normalizeTibares", () => {
  it("mantém inteiro e nunca deixa negativo", () => {
    expect(normalizeTibares(12.7)).toBe(12);
    expect(normalizeTibares(-3)).toBe(0);
    expect(normalizeTibares(NaN)).toBe(0);
  });
});

describe("formatTibares", () => {
  it("usa separador de milhar pt-BR", () => {
    expect(formatTibares(1234)).toBe("1.234");
    expect(formatTibares(12)).toBe("12");
  });
});
