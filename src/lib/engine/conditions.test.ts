// ============================================================
// TESTES — Vocabulário controlado de condições (Parte B)
// ============================================================

import { describe, it, expect } from "vitest";
import { evalCondition, isSituationalCondition, CONDITIONS, type ConditionContext } from "./conditions";

const ctx = (over: Partial<ConditionContext> = {}): ConditionContext => ({
  level: 1,
  size: "Médio",
  modifiers: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
  equippedArmorCategory: null,
  hasShield: false,
  proficiencies: new Set(),
  ...over,
});

describe("CONDITIONS — escudo e armadura", () => {
  it("empunhando-escudo / sem-escudo são complementares", () => {
    expect(CONDITIONS["empunhando-escudo"](ctx({ hasShield: true }))).toBe(true);
    expect(CONDITIONS["sem-escudo"](ctx({ hasShield: true }))).toBe(false);
    expect(CONDITIONS["sem-escudo"](ctx({ hasShield: false }))).toBe(true);
  });
  it("categorias de armadura", () => {
    expect(CONDITIONS["armadura-leve"](ctx({ equippedArmorCategory: "leve" }))).toBe(true);
    expect(CONDITIONS["armadura-pesada"](ctx({ equippedArmorCategory: "pesada" }))).toBe(true);
    expect(CONDITIONS["com-armadura"](ctx({ equippedArmorCategory: "leve" }))).toBe(true);
    expect(CONDITIONS["sem-armadura"](ctx({ equippedArmorCategory: null }))).toBe(true);
  });
  it("tamanho", () => {
    expect(CONDITIONS["tamanho-pequeno"](ctx({ size: "Pequeno" }))).toBe(true);
    expect(CONDITIONS["tamanho-grande"](ctx({ size: "Grande" }))).toBe(true);
    expect(CONDITIONS["tamanho-pequeno"](ctx({ size: "Médio" }))).toBe(false);
  });
  it("proficiências derivadas", () => {
    const c = ctx({ proficiencies: new Set(["martial-weapons", "light-armor"]) });
    expect(CONDITIONS["proficiente-armas-marciais"](c)).toBe(true);
    expect(CONDITIONS["proficiente-armadura-leve"](c)).toBe(true);
    expect(CONDITIONS["proficiente-armadura-pesada"](c)).toBe(false);
  });
});

describe("isSituationalCondition", () => {
  it("reconhece prefixo vs-tipo: e a lista explícita", () => {
    expect(isSituationalCondition("vs-tipo:morto-vivo")).toBe(true);
    expect(isSituationalCondition("subterraneo")).toBe(true);
    expect(isSituationalCondition("flanqueando")).toBe(true);
  });
  it("condições intrínsecas não são situacionais", () => {
    expect(isSituationalCondition("empunhando-escudo")).toBe(false);
  });
});

describe("evalCondition", () => {
  it("avalia intrínsecas pelo registry", () => {
    expect(evalCondition("empunhando-escudo", ctx({ hasShield: true }))).toBe(true);
    expect(evalCondition("empunhando-escudo", ctx({ hasShield: false }))).toBe(false);
  });
  it("condição situacional retorna false (tratada à parte no pipeline)", () => {
    expect(evalCondition("vs-tipo:morto-vivo", ctx())).toBe(false);
    expect(evalCondition("subterraneo", ctx())).toBe(false);
  });
  it("condição desconhecida retorna false (nunca soma fixo)", () => {
    expect(evalCondition("condicao-inexistente", ctx())).toBe(false);
  });
});
