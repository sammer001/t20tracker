// src/lib/engine/claimedChoices.test.ts
import { describe, it, expect } from "vitest";
import { isClaimedChoice, shouldPickerHandle } from "./claimedChoices";
import type { PendingChoice } from "../../types/grants";

function choice(over: Partial<PendingChoice>): PendingChoice {
  return { choiceId: "x", pick: 1, remaining: 1, options: [], ...over };
}

describe("isClaimedChoice", () => {
  it("reivindica o sufixo :beneficios (tela de Origem)", () => {
    expect(isClaimedChoice("campones:beneficios")).toBe(true);
  });
  it("não reivindica choiceId de pool genérica", () => {
    expect(isClaimedChoice("batedor:arma")).toBe(false);
  });
});

describe("shouldPickerHandle", () => {
  it("aceita choice com query e não-reivindicado", () => {
    expect(shouldPickerHandle(choice({ choiceId: "batedor:arma", query: { entity: "item", weaponCategory: "marcial" } }))).toBe(true);
  });
  it("rejeita choice sem query (resolvido inline)", () => {
    expect(shouldPickerHandle(choice({ choiceId: "ladino-pericia" }))).toBe(false);
  });
  it("rejeita choice com query mas reivindicado por tela dedicada", () => {
    expect(shouldPickerHandle(choice({ choiceId: "x:beneficios", query: { entity: "item" } }))).toBe(false);
  });
});
