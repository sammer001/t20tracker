import { describe, it, expect } from "vitest";
import { MORTE_MINIMA, clampPv, estaCaido, estaMorto, limiarDeMorte } from "./morte";

describe("limiarDeMorte", () => {
  it("segue os dois exemplos do livro", () => {
    // Arcanista com 12 PV morre em -10 (a metade, -6, é menos negativa).
    expect(limiarDeMorte(12)).toBe(-10);
    // O mesmo personagem com 30 PV passa a morrer em -15.
    expect(limiarDeMorte(30)).toBe(-15);
  });

  it("abaixo de 20 PV o piso de -10 é quem manda", () => {
    expect(limiarDeMorte(1)).toBe(-MORTE_MINIMA);
    expect(limiarDeMorte(19)).toBe(-10);
    expect(limiarDeMorte(20)).toBe(-10); // metade = 10, empata com o piso
    expect(limiarDeMorte(21)).toBe(-10); // metade = 10 (arredonda pra baixo)
    expect(limiarDeMorte(22)).toBe(-11);
  });

  it("PV alto joga o limiar junto", () => {
    expect(limiarDeMorte(100)).toBe(-50);
  });

  it("não explode com valor absurdo", () => {
    expect(limiarDeMorte(0)).toBe(-10);
    expect(limiarDeMorte(-5)).toBe(-10);
  });
});

describe("estaCaido / estaMorto", () => {
  it("cai em 0 ou menos, muito antes de morrer", () => {
    expect(estaCaido(0)).toBe(true);
    expect(estaCaido(-1)).toBe(true);
    expect(estaCaido(1)).toBe(false);
    expect(estaMorto(0, 30)).toBe(false);
    expect(estaMorto(-14, 30)).toBe(false);
  });

  it("morre ao chegar no limiar", () => {
    expect(estaMorto(-15, 30)).toBe(true);
    expect(estaMorto(-16, 30)).toBe(true);
    expect(estaMorto(-10, 12)).toBe(true);
    expect(estaMorto(-9, 12)).toBe(false);
  });
});

describe("clampPv", () => {
  it("não deixa passar do teto nem do limiar de morte", () => {
    expect(clampPv(999, 30)).toBe(30);
    expect(clampPv(-999, 30)).toBe(-15);
    expect(clampPv(-999, 12)).toBe(-10);
  });

  it("valores válidos passam intactos, inclusive negativos", () => {
    expect(clampPv(7, 30)).toBe(7);
    expect(clampPv(-12, 30)).toBe(-12);
    expect(clampPv(0, 30)).toBe(0);
  });
});
