import { describe, it, expect } from "vitest";
import { buildCreateCharacterPayload } from "./buildCreateCharacterPayload";
import type { Character } from "../../types/index";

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

describe("buildCreateCharacterPayload", () => {
  it("mapeia o personagem da store para o payload de POST /api/characters", () => {
    const p = buildCreateCharacterPayload(mockCharacter());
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
    });
  });

  it("apara o nome e usa a classe primária (primeira)", () => {
    const p = buildCreateCharacterPayload(
      mockCharacter({
        name: " Branca ",
        classes: [
          { id: "cc1", class: { id: "primary", name: "Arcanista" }, classLevel: 2 },
        ] as never,
      })
    );
    expect(p.name).toBe("Branca");
    expect(p.classId).toBe("primary");
  });
});
