// src/lib/character/attributeEntry.test.ts
import { describe, it, expect } from "vitest";
import {
  MANUAL_MAX,
  MANUAL_MIN,
  clampManual,
  fromStoreValue,
  parseManual,
  toStoreValue,
} from "./attributeEntry";
import { getModifier } from "../utils/character-calculator";

describe("conversão T20 ↔ store", () => {
  it("casa com a tabela de compra por pontos do T20", () => {
    expect([-1, 0, 1, 2, 3, 4].map(toStoreValue)).toEqual([8, 10, 12, 14, 16, 18]);
  });

  it("fromStoreValue é a inversa — e é a MESMA conta que o motor usa", () => {
    for (let t20 = MANUAL_MIN; t20 <= MANUAL_MAX; t20++) {
      const score = toStoreValue(t20);
      expect(fromStoreValue(score)).toBe(t20);
      // Sem isto, um valor digitado aqui poderia virar outro atributo na ficha.
      expect(getModifier(score)).toBe(t20);
    }
  });

  it("os limites manuais cabem na coluna do banco (1..30)", () => {
    expect(toStoreValue(MANUAL_MIN)).toBeGreaterThanOrEqual(1);
    expect(toStoreValue(MANUAL_MAX)).toBeLessThanOrEqual(30);
  });
});

describe("clampManual", () => {
  it("prende nos limites e trunca fração", () => {
    expect(clampManual(99)).toBe(MANUAL_MAX);
    expect(clampManual(-99)).toBe(MANUAL_MIN);
    expect(clampManual(2.9)).toBe(2);
    expect(clampManual(3)).toBe(3);
  });
});

describe("parseManual", () => {
  it("lê número com e sem sinal", () => {
    expect(parseManual("3")).toBe(3);
    expect(parseManual("+2")).toBe(2);
    expect(parseManual("-1")).toBe(-1);
    expect(parseManual(" 4 ")).toBe(4);
  });

  it("devolve null enquanto o campo ainda não é um número — não zera o que estava", () => {
    expect(parseManual("")).toBeNull();
    expect(parseManual("-")).toBeNull();
    expect(parseManual("abc")).toBeNull();
  });

  it("aplica o clamp no que veio digitado", () => {
    expect(parseManual("40")).toBe(MANUAL_MAX);
  });
});
