// ============================================================
// TESTES — canToggleOption (segunda barreira do toggle do Drawer)
// ============================================================
//
// A UI já bloqueia o clique via OptionCard.disabled; este guard cobre
// qualquer chamador que invoque toggle() fora daquele botão.

import { describe, it, expect } from "vitest";
import { canToggleOption, filterVisibleOptions } from "./PendingChoicesDrawer";
import type { OptionGroup, OptionVM } from "../../lib/ui/pickerOptions";

const vm = (state: OptionVM["state"]): OptionVM => ({
  id: "x",
  title: "X",
  state,
});

const option = (
  id: string,
  group: OptionGroup | undefined,
  state: OptionVM["state"] = "available"
): OptionVM => ({ id, title: id, group, state });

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

// ============================================================
// TESTES — filterVisibleOptions (badge + busca)
// ============================================================
describe("filterVisibleOptions", () => {
  const list = [
    option("Combate A", "combate"),
    option("Tormenta A", "tormenta"),
    option("Classe A", "classe"),
    option("Sem grupo", undefined),
  ];

  it("sem badge ativa (Todos), mostra tudo", () => {
    expect(filterVisibleOptions(list, null, "")).toHaveLength(4);
  });

  it("com badge ativa, só aparecem opções daquela categoria", () => {
    expect(filterVisibleOptions(list, "combate", "").map((v) => v.id)).toEqual(["Combate A"]);
  });

  // Regressão: opção selecionada tinha passe-livre e aparecia sob QUALQUER
  // badge — selecionar um poder de classe e filtrar por "Tormenta" mostrava
  // o poder de classe junto.
  it("opção selecionada NÃO fura a badge", () => {
    const withSelected = [...list, option("Classe B", "classe", "selected")];
    expect(filterVisibleOptions(withSelected, "tormenta", "").map((v) => v.id)).toEqual(["Tormenta A"]);
  });

  it("opção selecionada NÃO fura a busca", () => {
    const withSelected = [option("Esquiva", "combate", "selected"), option("Sortudo", "destino")];
    expect(filterVisibleOptions(withSelected, null, "sortudo").map((v) => v.id)).toEqual(["Sortudo"]);
  });

  it("badge e busca se combinam", () => {
    const l = [option("Ataque Poderoso", "combate"), option("Ataque Furtivo", "classe")];
    expect(filterVisibleOptions(l, "combate", "ataque").map((v) => v.id)).toEqual(["Ataque Poderoso"]);
  });

  it("preserva a ordem da lista de origem", () => {
    const l = [option("B", "combate"), option("A", "combate"), option("C", "combate")];
    expect(filterVisibleOptions(l, "combate", "").map((v) => v.id)).toEqual(["B", "A", "C"]);
  });
});
