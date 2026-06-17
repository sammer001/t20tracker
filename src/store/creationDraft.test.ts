import { describe, it, expect, beforeEach } from "vitest";
import { useCharacterStore } from "./character-store";
import type { RaceOption, ClassOption } from "../lib/character/buildCharacter";

const race: RaceOption = {
  id: "humano", name: "Humano", description: "d", strBonus: 0, dexBonus: 0,
  conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 0, flexibleAttrCount: 3,
  restrictedAttrs: [], supplementSource: "Livro Básico",
};
const cls: ClassOption = {
  id: "guerreiro", name: "Guerreiro", description: "d", hitDie: "d10",
  primaryAttribute: "str", initialHp: 20, hpPerLevel: 5, initialMana: 3,
  manaPerLevel: 1, fixedSkills: [], classSkills: [], flexibleSkillChoices: 2,
  initialEquipment: [], supplementSource: "Livro Básico",
};

beforeEach(() => {
  useCharacterStore.getState().resetToDraft();
  useCharacterStore.setState({ draftName: "", draftRaceId: null, draftClassId: null });
});

describe("rascunho de criação", () => {
  it("materializeCharacter cria o personagem a partir do rascunho", () => {
    const s = useCharacterStore.getState();
    s.setDraftName("Aldric");
    s.setDraftRace("humano");
    s.setDraftClass("guerreiro");
    s.materializeCharacter(race, cls);
    const c = useCharacterStore.getState().character;
    expect(c?.name).toBe("Aldric");
    expect(c?.classes[0].class.name).toBe("Guerreiro");
  });

  it("resetToDraft limpa o personagem e o downstream", () => {
    const s = useCharacterStore.getState();
    s.setDraftName("Aldric"); s.setDraftRace("humano"); s.setDraftClass("guerreiro");
    s.materializeCharacter(race, cls);
    s.setOrigin("acolito");
    useCharacterStore.getState().resetToDraft();
    const st = useCharacterStore.getState();
    expect(st.character).toBeNull();
    expect(st.origin).toBeNull();
  });
});
