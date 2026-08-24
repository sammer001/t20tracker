import { describe, it, expect, beforeEach } from "vitest";
import { ORIGIN_BY_ID } from "../constants/origins";
import { buildPickerOptions } from "./pickerOptions";
import { ALL_POWERS } from "../data/powers";
import { SKILL_BY_NAME } from "../constants/skills";
import { CREATION_ITEMS } from "../constants/items";
import { useCharacterStore } from "../../store/character-store";
import type { Grant, PendingChoice } from "../../types/grants";
import type { QueryCatalogs } from "../engine/queryResolver";

const CATALOGS: QueryCatalogs = { items: CREATION_ITEMS as never, powers: ALL_POWERS, skills: SKILL_BY_NAME };

function beneficios(originId: string): Extract<Grant, { type: "choice" }> {
  const o = ORIGIN_BY_ID[originId];
  return o.grants!.find(
    (g): g is Extract<Grant, { type: "choice" }> => g.type === "choice" && g.choiceId === `${originId}:beneficios`
  )!;
}

describe("fluxo de benefício de origem (repro)", () => {
  it("acolito :beneficios produz VMs 'available' (clicáveis) com nome do catálogo", () => {
    const c = beneficios("acolito");
    const vms = buildPickerOptions(
      { choiceId: c.choiceId, pick: c.pick, remaining: c.pick, options: c.options } as PendingChoice,
      CATALOGS,
      []
    );
    expect(vms.length).toBe(5);
    expect(vms.every((v) => v.state === "available")).toBe(true);
    expect(vms.find((v) => v.id === "vontade-de-ferro")?.title).toBe("Vontade de Ferro");
    expect(vms.find((v) => v.id === "Cura")?.typeTag?.label).toBe("Perícia · Sab");
  });

  beforeEach(() => {
    // setOrigin usa o `set` do immer (o setState com objeto não casa com o middleware).
    useCharacterStore.getState().setOrigin(null);
    useCharacterStore.getState().setOrigin("acolito");
  });

  it("toggleOriginBenefit adiciona o grant do poder escolhido", () => {
    useCharacterStore.getState().toggleOriginBenefit("vontade-de-ferro");
    expect(useCharacterStore.getState().resolvedChoices["acolito:beneficios"]).toEqual([
      { type: "ability", abilityId: "vontade-de-ferro" },
    ]);
  });

  it("toggleOriginBenefit adiciona perícia por nome e desmarca no 2º clique", () => {
    const t = () => useCharacterStore.getState().toggleOriginBenefit("Cura");
    t();
    expect(useCharacterStore.getState().resolvedChoices["acolito:beneficios"]).toEqual([{ type: "skill", skill: "Cura" }]);
    t();
    expect(useCharacterStore.getState().resolvedChoices["acolito:beneficios"]).toEqual([]);
  });
});

// Amnésico: única origem com pick:1 (lista de benefício com um item só).
// OriginSelection.tsx hardcodava MAX_BENEFITS=2 pra "isComplete" — Amnésico
// nunca alcançava 2 escolhas (só existe 1 opção pra marcar), então o botão
// de confirmar ficava travado pra sempre. O fix deriva o número certo do
// próprio choice.pick; este teste trava que o pick da origem é realmente 1
// (a peça de dado que o componente lê pra não hardcodar mais).
describe("amnésico (pick:1 — regressão do MAX_BENEFITS fixo em 2)", () => {
  it("choice :beneficios pede só 1, e o único grant fecha a escolha", () => {
    const c = beneficios("amnesico");
    expect(c.pick).toBe(1);

    useCharacterStore.getState().setOrigin(null);
    useCharacterStore.getState().setOrigin("amnesico");
    useCharacterStore.getState().toggleOriginBenefit("lembrancas-graduais");

    const chosen = useCharacterStore.getState().resolvedChoices["amnesico:beneficios"];
    expect(chosen.length).toBe(c.pick);
  });
});
