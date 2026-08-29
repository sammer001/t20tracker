// ============================================================
// TESTES — Modifier e a regra de stacking
// ============================================================
//
// `totalFor` é a ÚNICA implementação da regra de stacking do motor. Antes ela
// vivia em seis lugares (putTyped, collapseTyped, o case movement, o case
// skillBonus, o merge e o pipeline) e um deles divergiu: a Defesa colapsava os
// baldes de cada fonte separadamente antes de somar, então dois bônus do mesmo
// tipo acumulavam. Estes testes são a definição executável da regra.

import { describe, it, expect } from "vitest";
import { test, fc } from "@fast-check/vitest";
import {
  T,
  breakdown,
  closeDeferred,
  isDeferred,
  splitTarget,
  targetsOf,
  totalFor,
  type Modifier,
} from "./modifiers";

const m = (over: Partial<Modifier> & { target: string; value: Modifier["value"] }): Modifier => ({
  op: "add",
  ...over,
});

describe("alvos", () => {
  it("os construtores montam a gramática dominio.chave", () => {
    expect(T.defense).toBe("defense");
    expect(T.skill("Atletismo")).toBe("skill.Atletismo");
    expect(T.attribute("str")).toBe("attribute.str");
    expect(T.movement("walk")).toBe("movement.walk");
    expect(T.resistance("fogo")).toBe("resistance.fogo");
  });

  it("splitTarget separa domínio e chave", () => {
    expect(splitTarget("defense")).toEqual(["defense", undefined]);
    expect(splitTarget("skill.Atletismo")).toEqual(["skill", "Atletismo"]);
    // Nome de perícia com ponto não pode quebrar a chave em duas.
    expect(splitTarget("skill.Ofício.Ferreiro")).toEqual(["skill", "Ofício.Ferreiro"]);
  });

  it("targetsOf lista os alvos tocados", () => {
    expect([...targetsOf([m({ target: "defense", value: 1 }), m({ target: "pv", value: 2 })])])
      .toEqual(["defense", "pv"]);
  });
});

describe("a regra de stacking", () => {
  it("sem tipo, soma livre", () => {
    expect(totalFor([m({ target: "defense", value: 2 }), m({ target: "defense", value: 3 })], "defense")).toBe(5);
  });

  it("mesmo tipo NÃO acumula: vale o maior", () => {
    expect(
      totalFor(
        [
          m({ target: "defense", value: 2, bonusType: "esquiva" }),
          m({ target: "defense", value: 3, bonusType: "esquiva" }),
        ],
        "defense"
      )
    ).toBe(3);
  });

  it("tipos diferentes somam entre si", () => {
    expect(
      totalFor(
        [
          m({ target: "defense", value: 2, bonusType: "esquiva" }),
          m({ target: "defense", value: 3, bonusType: "armadura" }),
        ],
        "defense"
      )
    ).toBe(5);
  });

  it("tipado e sem tipo somam", () => {
    expect(
      totalFor(
        [m({ target: "defense", value: 1 }), m({ target: "defense", value: 3, bonusType: "esquiva" })],
        "defense"
      )
    ).toBe(4);
  });

  it("op max vale o maior (deslocamento BASE)", () => {
    // Anão 6m e Elfo 12m no mesmo modo: vale 12, não 18.
    expect(
      totalFor(
        [
          m({ target: "movement.walk", value: 6, op: "max" }),
          m({ target: "movement.walk", value: 12, op: "max" }),
        ],
        "movement.walk"
      )
    ).toBe(12);
  });

  it("base (max) e bônus (add) convivem no mesmo alvo", () => {
    // Base 9m + Atlético +3m + Mensageiro +3m = 15m.
    expect(
      totalFor(
        [
          m({ target: "movement.walk", value: 9, op: "max" }),
          m({ target: "movement.walk", value: 3 }),
          m({ target: "movement.walk", value: 3 }),
        ],
        "movement.walk"
      )
    ).toBe(15);
  });

  it("ignora modificadores de outro alvo", () => {
    expect(totalFor([m({ target: "pv", value: 5 })], "defense")).toBe(0);
    expect(totalFor([], "defense")).toBe(0);
  });

  it("onlyUntrained some quando a perícia é treinada", () => {
    const mods = [m({ target: T.skill("*"), value: 2, onlyUntrained: true })];
    expect(totalFor(mods, T.skill("*"), { trained: false })).toBe(2);
    expect(totalFor(mods, T.skill("*"), { trained: true })).toBe(0);
  });

  it("valor ainda adiado não entra na conta", () => {
    // Chamar antes da fase derivada é erro de fase — o adiado vale 0 até lá,
    // e é `closeDeferred` que o transforma em número.
    expect(totalFor([m({ target: "defense", value: { attr: "cha", capByLevel: false } })], "defense")).toBe(0);
  });
});

describe("closeDeferred", () => {
  const attrs = { str: 2, dex: 3, con: 1, int: 4, wis: 0, cha: 5 };

  it("fecha o adiado com os modificadores finais", () => {
    const [r] = closeDeferred([m({ target: "defense", value: { attr: "cha", capByLevel: false } })], attrs, 3);
    expect(r.value).toBe(5);
  });

  it("capByLevel limita pelo nível", () => {
    const mods = [m({ target: "defense", value: { attr: "cha", capByLevel: true } })];
    expect(closeDeferred(mods, attrs, 3)[0].value).toBe(3);
    expect(closeDeferred(mods, attrs, 9)[0].value).toBe(5);
  });

  it("não toca em valores que já são número, nem muta a entrada", () => {
    const orig = [m({ target: "pv", value: 4 })];
    const r = closeDeferred(orig, attrs, 5);
    expect(r[0].value).toBe(4);
    expect(orig[0].value).toBe(4);
  });

  it("depois de fechado, o adiado participa do stacking como qualquer outro", () => {
    const mods = closeDeferred(
      [
        m({ target: "defense", value: { attr: "cha", capByLevel: false }, bonusType: "esquiva" }),
        m({ target: "defense", value: 2, bonusType: "esquiva" }),
      ],
      attrs,
      9
    );
    // Car +5 vs +2, mesmo tipo → 5. Antes o adiado escapava do stacking porque
    // trafegava numa lista paralela e era somado por fora.
    expect(totalFor(mods, "defense")).toBe(5);
  });

  it("isDeferred distingue as duas formas", () => {
    expect(isDeferred(3)).toBe(false);
    expect(isDeferred({ attr: "wis", capByLevel: true })).toBe(true);
  });
});

describe("breakdown — a explicabilidade que o modelo compra", () => {
  it("lista as parcelas que compõem o total, com a fonte", () => {
    const mods = [
      m({ target: "defense", value: 3, bonusType: "esquiva", source: "esquiva" }),
      m({ target: "defense", value: 1, source: "carapaca-do-lefou" }),
    ];
    expect(breakdown(mods, "defense")).toEqual([
      { value: 1, source: "carapaca-do-lefou" },
      { value: 3, source: "esquiva", bonusType: "esquiva" },
    ]);
  });

  it("o perdedor de um empate por tipo NÃO aparece — ele não está no total", () => {
    const mods = [
      m({ target: "defense", value: 2, bonusType: "esquiva", source: "a" }),
      m({ target: "defense", value: 3, bonusType: "esquiva", source: "b" }),
    ];
    expect(breakdown(mods, "defense")).toEqual([{ value: 3, source: "b", bonusType: "esquiva" }]);
  });

  test.prop([
    fc.array(
      fc.record({
        value: fc.integer({ min: -3, max: 8 }),
        op: fc.constantFrom<"add" | "max">("add", "max"),
        bonusType: fc.constantFrom<string | undefined>(undefined, "esquiva", "armadura"),
      }),
      { maxLength: 8 }
    ),
  ])("a soma do breakdown é sempre o total", (linhas) => {
    const mods = linhas.map((l) => m({ target: "defense", ...l }));
    const soma = breakdown(mods, "defense").reduce((a, b) => a + b.value, 0);
    expect(soma).toBe(totalFor(mods, "defense"));
  });
});
