// src/lib/ui/pickerOptions.test.ts
import { describe, it, expect } from "vitest";
import { buildPickerOptions } from "./pickerOptions";
import type { QueryCatalogs } from "../engine/queryResolver";
import type { PendingChoice } from "../../types/grants";

const catalogs: QueryCatalogs = {
  items: {
    "Espada Longa": { name: "Espada Longa", category: "weapon", equipSlot: "mainHand", weaponCategory: "marcial", weight: 1.5, price: "70 TO" } as never,
    "Maça": { name: "Maça", category: "weapon", equipSlot: "mainHand", weaponCategory: "simples", weight: 2.5, price: "35 TO" } as never,
  },
  powers: [{ id: "pa", name: "Patrono", description: "um contato", category: "destiny", prerequisites: [], grants: [] }],
};

function choice(over: Partial<PendingChoice>): PendingChoice {
  return { choiceId: "c", pick: 1, remaining: 1, options: [], ...over };
}

describe("buildPickerOptions", () => {
  it("resolve pool dinâmica (query item) com nomes do catálogo", () => {
    const vms = buildPickerOptions(choice({ query: { entity: "item", weaponCategory: "marcial" } }), catalogs, []);
    expect(vms).toHaveLength(1);
    expect(vms[0]).toMatchObject({ id: "Espada Longa", title: "Espada Longa", state: "available", typeTag: { tone: "item" } });
  });

  it("mapeia options estáticas de perícia", () => {
    const vms = buildPickerOptions(choice({ options: [{ type: "skill", skill: "Furtividade" }] }), catalogs, []);
    expect(vms[0]).toMatchObject({ id: "Furtividade", title: "Furtividade", typeTag: { tone: "skill" } });
  });

  it("ao atingir o pick, não-selecionados ficam lockedLimit com motivo", () => {
    const vms = buildPickerOptions(
      choice({ pick: 1, options: [{ type: "skill", skill: "Furtividade" }, { type: "skill", skill: "Sobrevivência" }] }),
      catalogs,
      ["Furtividade"]
    );
    const surv = vms.find((v) => v.id === "Sobrevivência")!;
    expect(surv.state).toBe("lockedLimit");
    expect(surv.reason).toContain("limite");
    expect(vms.find((v) => v.id === "Furtividade")!.state).toBe("selected");
  });

  it("collidingSkills viram alreadyOwned anexados", () => {
    const vms = buildPickerOptions(
      choice({ options: [{ type: "skill", skill: "Furtividade" }], collidingSkills: ["Adestramento"] }),
      catalogs,
      []
    );
    const adv = vms.find((v) => v.id === "Adestramento")!;
    expect(adv.state).toBe("alreadyOwned");
    expect(adv.reason).toBe("já treinada");
  });

  it("perícia resolve descrição e atributo do catálogo de skills", () => {
    const withSkills: QueryCatalogs = {
      items: {},
      skills: { Furtividade: { name: "Furtividade", attr: "dex", untrained: true, description: "Mover-se em silêncio." } },
    };
    const [vm] = buildPickerOptions(choice({ options: [{ type: "skill", skill: "Furtividade" }] }), withSkills, []);
    expect(vm.description).toBe("Mover-se em silêncio.");
    expect(vm.typeTag?.label).toBe("Perícia · Des");
  });

  it("descrição placeholder (// ...) do catálogo não vai pra UI", () => {
    const cat: QueryCatalogs = {
      items: {},
      powers: [{ id: "sortudo", name: "Sortudo", description: "// TODO: preencher", category: "destiny", prerequisites: [], grants: [] }],
    };
    const [vm] = buildPickerOptions(choice({ options: [{ type: "ability", abilityId: "sortudo" }] }), cat, []);
    expect(vm.title).toBe("Sortudo");
    expect(vm.description).toBeUndefined();
  });
});
