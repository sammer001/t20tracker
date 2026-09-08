// ============================================================
// PROGRESSÃO DE MAGIAS — a tabela de cada classe conjuradora
// ============================================================
// O campo `magias` do ClassDef existia desde a "Parte E" e NENHUMA classe o
// preenchia: spellsKnown vinha null para todo conjurador e a ficha mostrava,
// em qualquer nível, o orçamento de 1º nível. Um Clérigo de 10º nível exibia
// capacidade 3.
//
// Cada classe aqui foi conferida contra o MD do livro. Os números são fáceis
// de errar de um jeito silencioso (a ficha continua abrindo), então ficam
// fixados nível a nível nos pontos onde a regra muda.

import { describe, it, expect } from "vitest";
import { CLASS_DEFS } from "./index";
import { classMaxCircle, classSpellsKnown } from "../../engine/grants";
import type { SpellProgression } from "../../engine/grants";

function progressao(slug: string): SpellProgression {
  const m = CLASS_DEFS[slug]?.magias;
  if (!m) throw new Error(`${slug} não tem tabela de magias`);
  return m;
}

describe("Arcanista — linha-base do Bruxo (o caminho ajusta por cima)", () => {
  const p = progressao("arcanista");
  it("3 magias no 1º nível e uma por nível", () => {
    expect(classSpellsKnown(p, 1)).toBe(3);
    expect(classSpellsKnown(p, 2)).toBe(4);
    expect(classSpellsKnown(p, 20)).toBe(22);
  });
  it("círculos em 1º/5º/9º/13º/17º", () => {
    for (const [nivel, circulo] of [[1, 1], [4, 1], [5, 2], [9, 3], [13, 4], [17, 5], [20, 5]]) {
      expect(classMaxCircle(p, nivel), `nível ${nivel}`).toBe(circulo);
    }
  });
});

describe("Bardo — aprende em nível par, para no 4º círculo", () => {
  const p = progressao("bardo");
  it("2 magias no 1º nível, mais uma a cada nível par", () => {
    expect(classSpellsKnown(p, 1)).toBe(2);
    expect(classSpellsKnown(p, 2)).toBe(3);
    expect(classSpellsKnown(p, 3)).toBe(3);
    expect(classSpellsKnown(p, 4)).toBe(4);
    expect(classSpellsKnown(p, 20)).toBe(12);
  });
  it("círculos em 1º/6º/10º/14º — e nunca chega ao 5º", () => {
    for (const [nivel, circulo] of [[1, 1], [5, 1], [6, 2], [10, 3], [14, 4], [20, 4]]) {
      expect(classMaxCircle(p, nivel), `nível ${nivel}`).toBe(circulo);
    }
  });
});

describe("Clérigo — uma magia por nível, até o 5º círculo", () => {
  const p = progressao("clerigo");
  it("3 magias no 1º nível e uma por nível", () => {
    expect(classSpellsKnown(p, 1)).toBe(3);
    expect(classSpellsKnown(p, 2)).toBe(4);
    expect(classSpellsKnown(p, 20)).toBe(22);
  });
  it("círculos em 1º/5º/9º/13º/17º", () => {
    for (const [nivel, circulo] of [[1, 1], [4, 1], [5, 2], [9, 3], [13, 4], [17, 5]]) {
      expect(classMaxCircle(p, nivel), `nível ${nivel}`).toBe(circulo);
    }
  });
});

describe("Druida — como o bardo no ritmo, divino na tradição", () => {
  const p = progressao("druida");
  it("2 magias no 1º nível, mais uma a cada nível par", () => {
    expect(classSpellsKnown(p, 1)).toBe(2);
    expect(classSpellsKnown(p, 2)).toBe(3);
    expect(classSpellsKnown(p, 3)).toBe(3);
    expect(classSpellsKnown(p, 20)).toBe(12);
  });
  it("círculos em 1º/6º/10º/14º", () => {
    for (const [nivel, circulo] of [[1, 1], [5, 1], [6, 2], [10, 3], [14, 4], [20, 4]]) {
      expect(classMaxCircle(p, nivel), `nível ${nivel}`).toBe(circulo);
    }
  });
  it("atributo-chave é Sabedoria (como o clérigo)", () => {
    expect(p.atributoChave).toBe("wis");
    expect(progressao("clerigo").atributoChave).toBe("wis");
  });
});

// As classes conjuradoras que AINDA não têm tabela. Ter a lista explícita é o
// que impede "isCaster: true sem progressão" de passar despercebido de novo.
describe("conjurador sem tabela de magias", () => {
  const SEM_TABELA = [
    // Variantes de Heróis de Arton — sem MD conferido ainda.
    "ermitao", "magimarcialista", "necromante", "ventanista",
    // Usurpador é DE PROPÓSITO: por regra ele nunca tem magias conhecidas —
    // lança qualquer divina do círculo que acessa arriscando Enganação (ver
    // constants/spellBudget.ts). Uma tabela de "conhecidas" mentiria sobre a
    // classe.
    "usurpador",
  ];

  it("as que faltam são só as conhecidas", () => {
    const faltando = Object.keys(CLASS_DEFS).filter(
      (slug) => CLASS_DEFS[slug].isCaster && !CLASS_DEFS[slug].magias
    );
    expect(
      faltando.sort(),
      "conjurador novo sem tabela: confira contra o MD e preencha `magias`"
    ).toEqual(SEM_TABELA.sort());
  });
});
