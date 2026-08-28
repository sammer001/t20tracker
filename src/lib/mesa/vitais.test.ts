import { describe, it, expect } from "vitest";
import {
  aplicarDelta,
  pisoDePv,
  estadoDeVida,
  percentual,
  pmAtual,
  textoDeVitais,
} from "./vitais";

describe("percentual", () => {
  it("calcula a fração da barra", () => {
    expect(percentual(15, 30)).toBe(50);
    expect(percentual(30, 30)).toBe(100);
  });

  it("valor ausente conta como cheio — é o que a ficha mostra", () => {
    expect(percentual(null, 30)).toBe(100);
  });

  it("não estoura nem fica negativo (PV negativo existe em T20)", () => {
    expect(percentual(-10, 30)).toBe(0);
    expect(percentual(50, 30)).toBe(100);
  });

  it("sem teto gravado não há barra", () => {
    expect(percentual(10, null)).toBeNull();
    expect(percentual(10, 0)).toBeNull();
  });
});

describe("pmAtual", () => {
  it("PM em branco significa cheio", () => {
    expect(pmAtual({ current_hp: null, max_hp: null, current_pm: null, max_pm: 12 })).toBe(12);
  });

  it("PM gasto vale o que está gravado, inclusive zero", () => {
    expect(pmAtual({ current_hp: null, max_hp: null, current_pm: 5, max_pm: 12 })).toBe(5);
    expect(pmAtual({ current_hp: null, max_hp: null, current_pm: 0, max_pm: 12 })).toBe(0);
  });

  it("personagem sem PM nenhum não tem barra", () => {
    expect(pmAtual({ current_hp: null, max_hp: null, current_pm: null, max_pm: null })).toBeNull();
  });
});

describe("estadoDeVida", () => {
  it("cai de saudável a grave conforme a barra baixa", () => {
    expect(estadoDeVida(30, 30)).toBe("saudavel");
    expect(estadoDeVida(18, 30)).toBe("ferido");
    expect(estadoDeVida(6, 30)).toBe("grave");
  });

  it("zero ou menos é caído — a informação que o mestre olha primeiro", () => {
    expect(estadoDeVida(0, 30)).toBe("caido");
    expect(estadoDeVida(-12, 30)).toBe("caido");
  });

  it("no limiar de morte, é morto — e o limiar não é -max", () => {
    // 30 PV: morre em -15 (metade), não em -30.
    expect(estadoDeVida(-15, 30)).toBe("morto");
    expect(estadoDeVida(-14, 30)).toBe("caido");
    // 12 PV: morre em -10 (piso), não em -12 nem em -6.
    expect(estadoDeVida(-10, 12)).toBe("morto");
    expect(estadoDeVida(-9, 12)).toBe("caido");
  });

  it("ficha sem vitais não vira 'caído' por acidente", () => {
    expect(estadoDeVida(null, null)).toBe("saudavel");
  });
});

describe("textoDeVitais", () => {
  it("mostra atual e teto", () => {
    expect(textoDeVitais(12, 30)).toBe("12 / 30");
    expect(textoDeVitais(null, 30)).toBe("30 / 30");
    expect(textoDeVitais(-3, 30)).toBe("-3 / 30");
  });

  it("sem teto, não inventa número", () => {
    expect(textoDeVitais(10, null)).toBe("—");
  });
});

describe("aplicarDelta", () => {
  it("PV desce até o limiar de MORTE, não até -max", () => {
    expect(aplicarDelta(10, 30, -15, "morte")).toBe(-5);
    // 30 PV morre em -15: o dano para ali, não em -30.
    expect(aplicarDelta(10, 30, -100, "morte")).toBe(-15);
    expect(aplicarDelta(5, 12, -100, "morte")).toBe(-10);
  });

  it("PM nunca passa de zero pra baixo", () => {
    expect(aplicarDelta(3, 12, -5, "zero")).toBe(0);
  });

  it("nenhum dos dois passa do teto", () => {
    expect(aplicarDelta(28, 30, 10, "morte")).toBe(30);
    expect(aplicarDelta(10, 12, 10, "zero")).toBe(12);
  });

  it("partindo de 'cheio' (null), cura e dano contam do teto", () => {
    expect(aplicarDelta(null, 30, -5, "morte")).toBe(25);
  });
});

describe("pisoDePv", () => {
  it("é o limiar de morte, que o card mostra pro mestre", () => {
    expect(pisoDePv(30)).toBe(-15);
    expect(pisoDePv(12)).toBe(-10);
    expect(pisoDePv(null)).toBe(-10);
  });
});
