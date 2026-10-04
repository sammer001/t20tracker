import { describe, it, expect } from "vitest";
import { buildCreateCharacterPayload } from "./buildCreateCharacterPayload";
import type { Character } from "../../types/index";
import type { CreationStateSource } from "../../lib/character/creationState";

function mockCharacter(over: Partial<Character> = {}): Character {
  return {
    id: "c",
    userId: "local-session",
    name: "  Thalor  ",
    level: 1,
    race: { id: "race-1", name: "Humano" },
    classes: [{ id: "cc", class: { id: "class-1", name: "Guerreiro" }, classLevel: 1 }],
    baseStr: 16,
    baseDex: 14,
    baseCon: 13,
    baseInt: 10,
    baseWis: 12,
    baseCha: 8,
    currentHp: 20,
    maxHp: 20,
    inventory: [],
    notes: {},
    isPublic: false,
    ...over,
  } as unknown as Character;
}

function mockCreation(over: Partial<CreationStateSource> = {}): CreationStateSource {
  return {
    origin: null,
    classAbilitiesChoices: {},
    knownSpells: [],
    extraSpells: [],
    extraPowers: [], poderesDaForja: {},
    bonusSpellsLimit: 0,
    mainHandGrip: "1H",
    creationInventory: [],
    equippedItems: {},
    tibares: 0,
    devotion: null,
    classTrainedSkills: [],
    intTrainedSkills: [],
    ...over,
  };
}

describe("buildCreateCharacterPayload", () => {
  it("mapeia o personagem da store para o payload de POST /api/characters", () => {
    const p = buildCreateCharacterPayload(mockCharacter(), {}, mockCreation());
    expect(p).toEqual({
      name: "Thalor",
      raceId: "race-1",
      classId: "class-1",
      level: 1,
      baseStr: 16,
      baseDex: 14,
      baseCon: 13,
      baseInt: 10,
      baseWis: 12,
      baseCha: 8,
      resolvedChoices: {},
      creationState: {
        origin: null,
        classAbilitiesChoices: {},
        knownSpells: [],
        extraSpells: [],
        extraPowers: [],
        poderesDaForja: {},
        bonusSpellsLimit: 0,
        mainHandGrip: "1H",
        creationInventory: [],
        equippedItems: {},
        tibares: 0,
        devotion: null,
        classTrainedSkills: [],
        intTrainedSkills: [],
      },
    });
  });

  it("apara o nome e usa a classe primária (primeira)", () => {
    const p = buildCreateCharacterPayload(
      mockCharacter({
        name: " Branca ",
        classes: [
          { id: "cc1", class: { id: "primary", name: "Arcanista" }, classLevel: 2 },
        ] as never,
      }),
      {},
      mockCreation()
    );
    expect(p.name).toBe("Branca");
    expect(p.classId).toBe("primary");
  });

  it("deus real vira godId no payload (FK) E fica no creationState (pra reidratar)", () => {
    const p = buildCreateCharacterPayload(
      mockCharacter(),
      {},
      mockCreation({ devotion: { godId: "khalmyr", chosenPowers: ["p1"] } })
    );
    expect(p.godId).toBe("khalmyr");
    expect(p.creationState.devotion).toEqual({ godId: "khalmyr", chosenPowers: ["p1"], energyChoice: undefined, pmBlocked: undefined });
  });

  it("devoção 'bem'/'panteao' (sem deus real) NÃO vira godId — evita 400 (godId não é UUID) e violação de FK", () => {
    for (const sentinel of ["bem", "panteao"]) {
      const p = buildCreateCharacterPayload(
        mockCharacter(),
        {},
        mockCreation({ devotion: { godId: sentinel, chosenPowers: [] } })
      );
      expect(p.godId).toBeUndefined();
      // mas a devoção em si não se perde — vive só no creationState.
      expect(p.creationState.devotion?.godId).toBe(sentinel);
    }
  });
});
