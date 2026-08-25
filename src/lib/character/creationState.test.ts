// src/lib/character/creationState.test.ts
import { describe, it, expect } from "vitest";
import { serializeCreationState, parseCreationStateBlob, resolveCreationState } from "./creationState";
import type { CreationItem } from "../constants/items";

const adaga = (instanceId: string, granted?: boolean): CreationItem =>
  ({ name: "Adaga", instanceId, ...(granted ? { granted: true } : {}) } as unknown as CreationItem);

describe("serializeCreationState", () => {
  it("reduz CreationItem[] a {name, instanceId, granted} — perde a def, mantém a referência", () => {
    const blob = serializeCreationState({
      origin: "acolito",
      classAbilitiesChoices: {},
      knownSpells: ["luz"],
      bonusSpellsLimit: 1,
      mainHandGrip: "2H",
      creationInventory: [adaga("Adaga-0"), adaga("Adaga-1", true)],
      equippedItems: { mainHand: adaga("Adaga-0") },
      devotion: { godId: "khalmyr", chosenPowers: ["p1"], energyChoice: "positiva" },
      classTrainedSkills: [],
      intTrainedSkills: [],
      flexibleRacialBonuses: ["cha"],
    });
    expect(blob.creationInventory).toEqual([
      { name: "Adaga", instanceId: "Adaga-0" },
      { name: "Adaga", instanceId: "Adaga-1", granted: true },
    ]);
    expect(blob.equippedItems.mainHand).toEqual({ name: "Adaga", instanceId: "Adaga-0" });
    // godId SEMPRE vai no blob (não só a coluna FK) — "bem"/"panteao" não
    // têm linha em `gods`, então a FK sozinha não basta pra reidratar.
    expect(blob.devotion).toEqual({ godId: "khalmyr", chosenPowers: ["p1"], energyChoice: "positiva", pmBlocked: undefined });
    expect(blob.origin).toBe("acolito");
  });

  it("devotion null vira null", () => {
    const blob = serializeCreationState({
      origin: null, classAbilitiesChoices: {}, knownSpells: [], bonusSpellsLimit: 0,
      mainHandGrip: "1H", creationInventory: [], equippedItems: {}, devotion: null,
      classTrainedSkills: [], intTrainedSkills: [], flexibleRacialBonuses: [],
    });
    expect(blob.devotion).toBeNull();
  });
});

describe("parseCreationStateBlob", () => {
  it("json malformado/ausente vira o default seguro, não quebra", () => {
    expect(parseCreationStateBlob(null)).toMatchObject({ origin: null, creationInventory: [] });
    expect(parseCreationStateBlob(undefined)).toMatchObject({ origin: null });
    expect(parseCreationStateBlob("string qualquer")).toMatchObject({ origin: null });
    expect(parseCreationStateBlob({ origin: 42, knownSpells: "nao-e-array" })).toEqual({
      origin: null,
      classAbilitiesChoices: {},
      knownSpells: [],
      bonusSpellsLimit: 0,
      mainHandGrip: "1H",
      creationInventory: [],
      equippedItems: {},
      devotion: null,
      classTrainedSkills: [],
      intTrainedSkills: [],
      flexibleRacialBonuses: [],
    });
  });

  it("devotion sem godId (dado velho, de antes do fix do 400 em bem/panteao) vira null em vez de quebrar a hidratação", () => {
    expect(parseCreationStateBlob({ devotion: { chosenPowers: ["p1"] } }).devotion).toBeNull();
  });

  it("json válido passa os campos direto", () => {
    const blob = parseCreationStateBlob({
      origin: "acolito", knownSpells: ["luz"], bonusSpellsLimit: 2, mainHandGrip: "2H",
      creationInventory: [{ name: "Adaga", instanceId: "Adaga-0" }],
      equippedItems: { mainHand: { name: "Adaga", instanceId: "Adaga-0" } },
      devotion: { godId: "khalmyr", chosenPowers: ["p1"] },
    });
    expect(blob.origin).toBe("acolito");
    expect(blob.mainHandGrip).toBe("2H");
    expect(blob.devotion).toEqual({ godId: "khalmyr", chosenPowers: ["p1"] });
  });
});

// Regressão: os bônus raciais flexíveis (Humano +1×3, Lefou, Osteon, Duende,
// Meio-Elfo, Galokk, Sereia/Tritão) não têm coluna no banco — as colunas
// *_bonus de `races` só guardam os FIXOS. Antes deste campo o blob não os
// carregava e hydrateFromDb zerava a lista, então toda ficha salva dessas
// raças perdia os pontos de atributo escolhidos no reload — e com eles o
// modificador que alimenta PM, PV, Defesa e perícias.
describe("bônus raciais flexíveis sobrevivem ao round-trip", () => {
  it("salvar → recarregar preserva as escolhas", () => {
    const blob = serializeCreationState({
      origin: null, classAbilitiesChoices: {}, knownSpells: [], bonusSpellsLimit: 0,
      mainHandGrip: "1H", creationInventory: [], equippedItems: {}, devotion: null,
      classTrainedSkills: [], intTrainedSkills: [],
      flexibleRacialBonuses: ["cha", "cha", "con"],
    });
    expect(blob.flexibleRacialBonuses).toEqual(["cha", "cha", "con"]);

    const roundTripped = resolveCreationState(
      parseCreationStateBlob(JSON.parse(JSON.stringify(blob)))
    );
    expect(roundTripped.flexibleRacialBonuses).toEqual(["cha", "cha", "con"]);
  });

  it("ficha salva ANTES do campo existir cai no [] em vez de quebrar", () => {
    expect(parseCreationStateBlob({ origin: "acolito" }).flexibleRacialBonuses).toEqual([]);
  });

  it("lixo no campo é filtrado, não propagado", () => {
    expect(
      parseCreationStateBlob({ flexibleRacialBonuses: ["cha", 42, null] }).flexibleRacialBonuses
    ).toEqual(["cha"]);
    expect(
      parseCreationStateBlob({ flexibleRacialBonuses: "nao-e-array" }).flexibleRacialBonuses
    ).toEqual([]);
  });
});

describe("resolveCreationState", () => {
  it("resolve refs contra o catálogo vivo, reconstruindo o CreationItem", () => {
    const blob = parseCreationStateBlob({
      creationInventory: [{ name: "Adaga", instanceId: "Adaga-0" }, { name: "Adaga", instanceId: "Adaga-1", granted: true }],
      equippedItems: { mainHand: { name: "Adaga", instanceId: "Adaga-0" } },
    });
    const resolved = resolveCreationState(blob);
    expect(resolved.creationInventory).toHaveLength(2);
    expect(resolved.creationInventory[0]).toMatchObject({ name: "Adaga", instanceId: "Adaga-0" });
    expect(resolved.creationInventory[1]).toMatchObject({ granted: true });
    expect(resolved.equippedItems.mainHand).toMatchObject({ name: "Adaga", instanceId: "Adaga-0" });
  });

  it("nome órfão (não existe mais no catálogo) some em vez de quebrar", () => {
    const blob = parseCreationStateBlob({
      creationInventory: [{ name: "Item Que Não Existe Mais", instanceId: "x-0" }],
      equippedItems: { mainHand: { name: "Item Que Não Existe Mais", instanceId: "x-0" } },
    });
    const resolved = resolveCreationState(blob);
    expect(resolved.creationInventory).toEqual([]);
    expect(resolved.equippedItems.mainHand).toBeUndefined();
  });
});
