import { describe, it, expect } from "vitest";
import { canLearnSpell, shouldFallbackToFullList, type SpellAccessRule } from "./spellAccess";
import { maxCircle } from "./grants";

// Magia mínima estrutural (não precisa de SpellDef completo).
const spell = (over: Partial<{ school: string; circle: number; tradition: "arcana" | "divina" | "ambas" }> = {}) => ({
  school: "Evocação",
  circle: 1,
  tradition: "arcana" as const,
  ...over,
});

const rule = (over: Partial<SpellAccessRule> = {}): SpellAccessRule => ({
  traditions: ["arcana"],
  ...over,
});

describe("maxCircle (fronteiras da progressão — função existente)", () => {
  it("1º círculo nos níveis 1–4", () => {
    expect(maxCircle(1)).toBe(1);
    expect(maxCircle(4)).toBe(1);
  });
  it("2º no 5–8, 3º no 9, 4º no 13, 5º no 17–20", () => {
    expect(maxCircle(5)).toBe(2);
    expect(maxCircle(8)).toBe(2);
    expect(maxCircle(9)).toBe(3);
    expect(maxCircle(13)).toBe(4);
    expect(maxCircle(17)).toBe(5);
    expect(maxCircle(20)).toBe(5);
  });
});

describe("canLearnSpell — matriz tradição × escola × círculo", () => {
  it("regra arcana aceita magia arcana e recusa divina", () => {
    expect(canLearnSpell(spell({ tradition: "arcana" }), [rule()], 1)).toBe(true);
    expect(canLearnSpell(spell({ tradition: "divina" }), [rule()], 1)).toBe(false);
  });

  it('"ambas" na magia casa com qualquer tradição da regra', () => {
    expect(canLearnSpell(spell({ tradition: "ambas" }), [rule({ traditions: ["arcana"] })], 1)).toBe(true);
    expect(canLearnSpell(spell({ tradition: "ambas" }), [rule({ traditions: ["divina"] })], 1)).toBe(true);
  });

  it("regra com schools restringe à escola; sem schools libera todas", () => {
    const soEvocacao = rule({ schools: ["Evocação"] });
    expect(canLearnSpell(spell({ school: "Evocação" }), [soEvocacao], 1)).toBe(true);
    expect(canLearnSpell(spell({ school: "Ilusão" }), [soEvocacao], 1)).toBe(false);
    expect(canLearnSpell(spell({ school: "Ilusão" }), [rule()], 1)).toBe(true);
  });

  it("círculo acima do permitido pelo nível é recusado", () => {
    expect(canLearnSpell(spell({ circle: 2 }), [rule()], 1)).toBe(false);
    expect(canLearnSpell(spell({ circle: 2 }), [rule()], 5)).toBe(true);
  });

  it("UNIÃO de regras: alguma casar basta (Druida: 3 escolas, 2 tradições)", () => {
    const druida: SpellAccessRule[] = [
      { traditions: ["arcana", "divina"], schools: ["Evocação"] },
      { traditions: ["arcana", "divina"], schools: ["Ilusão"] },
      { traditions: ["arcana", "divina"], schools: ["Necromancia"] },
    ];
    expect(canLearnSpell(spell({ tradition: "divina", school: "Ilusão" }), druida, 1)).toBe(true);
    expect(canLearnSpell(spell({ tradition: "arcana", school: "Abjuração" }), druida, 1)).toBe(false);
  });

  it("sem regras: nada é aprendível (o fallback é decisão da UI)", () => {
    expect(canLearnSpell(spell(), [], 1)).toBe(false);
  });
});

describe("shouldFallbackToFullList — compat com classes não migradas", () => {
  it("conjurador (budget>0) sem regras → fallback", () => {
    expect(shouldFallbackToFullList([], true)).toBe(true);
  });
  it("com regras, ou não-conjurador → sem fallback", () => {
    expect(shouldFallbackToFullList([rule()], true)).toBe(false);
    expect(shouldFallbackToFullList([], false)).toBe(false);
  });
});
