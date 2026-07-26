// ============================================================
// TESTES — canToggleOption (segunda barreira do toggle do Drawer)
// ============================================================
//
// A UI já bloqueia o clique via OptionCard.disabled; este guard cobre
// qualquer chamador que invoque toggle() fora daquele botão.

import { describe, it, expect } from "vitest";
import { canToggleOption } from "./PendingChoicesDrawer";
import type { OptionVM } from "../../lib/ui/pickerOptions";

const vm = (state: OptionVM["state"]): OptionVM => ({
  id: "x",
  title: "X",
  state,
});

describe("canToggleOption", () => {
  it("bloqueia lockedPrereq", () => {
    expect(canToggleOption(vm("lockedPrereq"))).toBe(false);
  });

  it("bloqueia alreadyOwned", () => {
    expect(canToggleOption(vm("alreadyOwned"))).toBe(false);
  });

  it("bloqueia lockedLimit", () => {
    expect(canToggleOption(vm("lockedLimit"))).toBe(false);
  });

  it("bloqueia quando a opção não é encontrada (undefined)", () => {
    expect(canToggleOption(undefined)).toBe(false);
  });

  it("permite available (entrar na seleção)", () => {
    expect(canToggleOption(vm("available"))).toBe(true);
  });

  it("permite selected (sair da seleção) — mesmo que o choice esteja no limite", () => {
    // Por construção de buildPickerOptions, uma opção já selecionada nunca
    // vira lockedLimit (a checagem de `selected` precede `atLimit`); este
    // teste fixa esse invariante do lado do guard também.
    expect(canToggleOption(vm("selected"))).toBe(true);
  });
});
