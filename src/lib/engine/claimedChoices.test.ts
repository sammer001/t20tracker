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

describe("shouldPickerHandle — escolhas de item sem query", () => {
  const itemOpts = [
    { type: "item" as const, itemId: "Arco Curto" },
    { type: "item" as const, itemId: "Funda" },
  ];

  it("aceita choice de item com options estáticas (origem :item-inicial)", () => {
    expect(shouldPickerHandle(choice({ choiceId: "batedor:item-inicial", options: itemOpts }))).toBe(true);
  });

  it("aceita as options materializadas por um grant itemChoice", () => {
    expect(shouldPickerHandle(choice({ choiceId: "gladiador:arma", options: itemOpts, label: "Uma arma marcial" }))).toBe(true);
  });

  it("segue rejeitando options não-item (tela inline dedicada)", () => {
    expect(
      shouldPickerHandle(choice({ choiceId: "arcanista-caminho", options: [{ type: "ability", abilityId: "mago" }] }))
    ).toBe(false);
  });

  it("segue rejeitando choice sem options nem query", () => {
    expect(shouldPickerHandle(choice({ choiceId: "ladino-pericia" }))).toBe(false);
  });
});

describe("shouldPickerHandle — escolha mista item + poder", () => {
  it("aceita: nenhuma tela inline resolve item (Capanga escolhe adereço OU tatuagem)", () => {
    expect(
      shouldPickerHandle(
        choice({
          choiceId: "capanga:marca",
          options: [
            { type: "item", itemId: "Adereço de Gangue" },
            { type: "ability", abilityId: "tatuagem-de-gangue" },
          ],
        })
      )
    ).toBe(true);
  });
});
