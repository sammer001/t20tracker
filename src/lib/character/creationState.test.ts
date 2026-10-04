// src/lib/character/creationState.test.ts
import { describe, it, expect } from "vitest";
import { serializeCreationState, parseCreationStateBlob, resolveCreationState } from "./creationState";
import { CREATION_ITEMS } from "../constants/items";
import type { CreationItem } from "../constants/items";

const adaga = (instanceId: string, granted?: boolean): CreationItem =>
  ({ name: "Adaga", instanceId, ...(granted ? { granted: true } : {}) } as unknown as CreationItem);

describe("serializeCreationState", () => {
  it("reduz CreationItem[] a {name, instanceId, granted} — perde a def, mantém a referência", () => {
    const blob = serializeCreationState({
      origin: "acolito",
      classAbilitiesChoices: {},
      knownSpells: ["luz"],
      extraSpells: ["bola-fogo"],
      extraPowers: ["ataque-poderoso"], poderesDaForja: {},
      bonusSpellsLimit: 1,
      mainHandGrip: "2H",
      creationInventory: [adaga("Adaga-0"), adaga("Adaga-1", true)],
      equippedItems: { mainHand: adaga("Adaga-0") },
      tibares: 17,
      devotion: { godId: "khalmyr", chosenPowers: ["p1"], energyChoice: "positiva" },
      classTrainedSkills: [],
      intTrainedSkills: [],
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
    // Extras do mestre viajam por aqui (não têm coluna própria): sem isso a
    // magia de assinatura sumia no primeiro reload da ficha.
    expect(blob.extraSpells).toEqual(["bola-fogo"]);
    expect(blob.extraPowers).toEqual(["ataque-poderoso"]);
  });

  it("devotion null vira null", () => {
    const blob = serializeCreationState({
      origin: null, classAbilitiesChoices: {}, knownSpells: [], extraSpells: [], extraPowers: [], poderesDaForja: {}, bonusSpellsLimit: 0,
      mainHandGrip: "1H", creationInventory: [], equippedItems: {}, tibares: 0, devotion: null,
      classTrainedSkills: [], intTrainedSkills: [],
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

  it("ficha salva antes dos extras existirem lê como listas vazias", () => {
    const blob = parseCreationStateBlob({ origin: "acolito", knownSpells: ["luz"] });
    expect(blob.extraSpells).toEqual([]);
    expect(blob.extraPowers).toEqual([]);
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

// ─── Reskin (customName/customDescription por instância) ──────
describe("reskin de item", () => {
  const comReskin = (instanceId: string, custom: Partial<CreationItem>): CreationItem =>
    ({ name: "Adaga", instanceId, ...custom } as unknown as CreationItem);

  it("serialize leva o custom junto da ref — não tem de onde re-derivar", () => {
    const blob = serializeCreationState({
      origin: null, classAbilitiesChoices: {}, knownSpells: [], extraSpells: [], extraPowers: [], poderesDaForja: {}, bonusSpellsLimit: 0,
      mainHandGrip: "1H", tibares: 0, devotion: null, classTrainedSkills: [], intTrainedSkills: [],
      creationInventory: [
        comReskin("Adaga-0", { customName: "Presa da Víbora", customDescription: "Herança do mestre." }),
      ],
      equippedItems: {
        mainHand: comReskin("Adaga-0", { customName: "Presa da Víbora", customDescription: "Herança do mestre." }),
      },
    });
    expect(blob.creationInventory[0]).toEqual({
      name: "Adaga",
      instanceId: "Adaga-0",
      customName: "Presa da Víbora",
      customDescription: "Herança do mestre.",
    });
    expect(blob.equippedItems.mainHand).toMatchObject({ customName: "Presa da Víbora" });
  });

  it("item sem reskin não ganha chave nenhuma (blob continua enxuto)", () => {
    const blob = serializeCreationState({
      origin: null, classAbilitiesChoices: {}, knownSpells: [], extraSpells: [], extraPowers: [], poderesDaForja: {}, bonusSpellsLimit: 0,
      mainHandGrip: "1H", tibares: 0, devotion: null, classTrainedSkills: [], intTrainedSkills: [],
      creationInventory: [comReskin("Adaga-0", {})],
      equippedItems: {},
    });
    expect(Object.keys(blob.creationInventory[0]).sort()).toEqual(["instanceId", "name"]);
  });

  it("round-trip: o custom sobrevive ao salvar/carregar e SOBREPÕE, não substitui", () => {
    const blob = parseCreationStateBlob({
      creationInventory: [
        { name: "Adaga", instanceId: "Adaga-0", customName: "Presa da Víbora", customDescription: "Herança." },
      ],
    });
    const item = resolveCreationState(blob).creationInventory[0];
    // custom preservado…
    expect(item.customName).toBe("Presa da Víbora");
    expect(item.customDescription).toBe("Herança.");
    // …e o catálogo continua sendo a fonte de tudo que é mecânica.
    expect(item.name).toBe("Adaga");
    expect(item.category).toBe(CREATION_ITEMS["Adaga"].category);
    expect(item.damage).toBe(CREATION_ITEMS["Adaga"].damage);
    expect(item.equipSlot).toBe(CREATION_ITEMS["Adaga"].equipSlot);
  });

  it("custom não salva o item órfão: nome fora do catálogo continua sumindo", () => {
    const blob = parseCreationStateBlob({
      creationInventory: [{ name: "Item Que Não Existe Mais", instanceId: "x-0", customName: "Espada Lendária" }],
    });
    expect(resolveCreationState(blob).creationInventory).toEqual([]);
  });

  it("custom malformado no json (número, objeto) é ignorado em vez de vazar pra UI", () => {
    const blob = parseCreationStateBlob({
      creationInventory: [{ name: "Adaga", instanceId: "Adaga-0", customName: 42, customDescription: {} }],
    });
    const item = resolveCreationState(blob).creationInventory[0];
    expect(item.customName).toBeUndefined();
    expect(item.customDescription).toBeUndefined();
  });
});

// ─── Item fora do catálogo ──────────────────────────────────────
// Quem migra a ficha de papel cadastra o que o mestre deu. Sem a def embutida
// na ref, resolveRef não acharia o nome no catálogo e o item sumia no reload —
// silenciosamente, que é o pior jeito de perder dado.
describe("item personalizado", () => {
  const amuleto = {
    name: "Amuleto do Corvo",
    instanceId: "user-amuleto-1",
    category: "gear",
    weight: 0.5,
    price: "—",
    spaces: 1,
    equipSlot: "none",
    description: "Presente do mestre.",
    custom: true,
  } as unknown as CreationItem;

  const blobCom = (item: CreationItem) =>
    serializeCreationState({
      origin: null, classAbilitiesChoices: {}, knownSpells: [], extraSpells: [], extraPowers: [], poderesDaForja: {},
      bonusSpellsLimit: 0, mainHandGrip: "1H", creationInventory: [item], equippedItems: {},
      tibares: 0, devotion: null, classTrainedSkills: [], intTrainedSkills: [],
    });

  it("serializa a definição junto da referência", () => {
    const ref = blobCom(amuleto).creationInventory[0];
    expect(ref.name).toBe("Amuleto do Corvo");
    expect(ref.customDef).toMatchObject({ name: "Amuleto do Corvo", category: "gear", spaces: 1 });
    // A def é uma DEFINIÇÃO: campos de instância não vazam pra dentro dela.
    expect(ref.customDef).not.toHaveProperty("instanceId");
    expect(ref.customDef).not.toHaveProperty("custom");
  });

  it("volta inteiro do banco, com a marca de custom preservada", () => {
    const blob = parseCreationStateBlob(JSON.parse(JSON.stringify(blobCom(amuleto))));
    const [item] = resolveCreationState(blob).creationInventory;
    expect(item).toMatchObject({
      name: "Amuleto do Corvo",
      instanceId: "user-amuleto-1",
      spaces: 1,
      custom: true,
    });
  });

  it("se o nome passar a existir no catálogo, o CATÁLOGO vence", () => {
    // A mecânica de um item do livro é nossa, não de uma cópia congelada numa
    // ficha — senão duas fichas com "Adaga" divergiriam pra sempre.
    const caseiro = { ...amuleto, name: "Adaga", instanceId: "user-adaga-1" } as CreationItem;
    const blob = parseCreationStateBlob(JSON.parse(JSON.stringify(blobCom(caseiro))));
    const [item] = resolveCreationState(blob).creationInventory;
    expect(item.custom).toBeUndefined();
    expect(item.damage).toBe(CREATION_ITEMS["Adaga"].damage);
  });
});

// ─── Forja: a cópia que a ficha guarda ──────────────────────────
describe("Forja no creationState", () => {
  const base = {
    origin: null, classAbilitiesChoices: {}, knownSpells: [], extraSpells: [], bonusSpellsLimit: 0,
    mainHandGrip: "1H" as const, equippedItems: {}, tibares: 0, devotion: null,
    classTrainedSkills: [], intTrainedSkills: [],
  };
  const poder = {
    id: "forja:0b6f0c55-1111-4b3a-9d5e-000000000001",
    name: "Pele de Pedra",
    description: "A pele endurece.",
    category: "combat" as const,
    prerequisites: [],
    grants: [{ type: "defense" as const, value: 2 }],
  };

  it("poder da Forja faz ida e volta pelo banco (JSON)", () => {
    const blob = serializeCreationState({
      ...base,
      extraPowers: [poder.id],
      poderesDaForja: { [poder.id]: { version: 3, def: poder } },
      creationInventory: [],
    });
    const lido = parseCreationStateBlob(JSON.parse(JSON.stringify(blob)));
    expect(lido.extraPowers).toEqual([poder.id]);
    expect(lido.poderesDaForja).toEqual({ [poder.id]: { version: 3, def: poder } });
  });

  it("ficha salva antes da Forja não tem o campo → {}", () => {
    expect(parseCreationStateBlob({ origin: null }).poderesDaForja).toEqual({});
    expect(parseCreationStateBlob({ poderesDaForja: "lixo" }).poderesDaForja).toEqual({});
  });

  it("cópia inválida cai fora; efeito quebrado sai e o resto do poder fica", () => {
    const lido = parseCreationStateBlob({
      poderesDaForja: {
        "sem-prefixo": { version: 1, def: poder },
        "forja:versao-zero": { version: 0, def: poder },
        "forja:sem-def": { version: 1 },
        [poder.id]: {
          version: 1,
          def: { ...poder, grants: [{ type: "defense", value: 2 }, { type: "pv", value: "muito" }] },
        },
      },
    });
    expect(Object.keys(lido.poderesDaForja)).toEqual([poder.id]);
    expect(lido.poderesDaForja[poder.id].def.grants).toEqual([{ type: "defense", value: 2 }]);
  });

  it("o id do poder é sempre o da chave, não o que vier dentro da cópia", () => {
    const lido = parseCreationStateBlob({
      poderesDaForja: { [poder.id]: { version: 1, def: { ...poder, id: "esquiva" } } },
    });
    expect(lido.poderesDaForja[poder.id].def.id).toBe(poder.id);
  });

  it("item da Forja guarda de onde veio; a definição copiada não carrega a marca", () => {
    const item = {
      name: "Lâmina do Vento", category: "weapon", weight: 1, price: "300 T$", equipSlot: "mainHand",
      description: "", damage: "1d8 cort", instanceId: "custom-1", custom: true,
      forja: { id: "0b6f0c55-1111-4b3a-9d5e-000000000002", version: 2 },
    } as CreationItem;
    const blob = serializeCreationState({ ...base, extraPowers: [], poderesDaForja: {}, creationInventory: [item] });
    const ref = blob.creationInventory[0];
    expect(ref.forja).toEqual({ id: "0b6f0c55-1111-4b3a-9d5e-000000000002", version: 2 });
    expect(ref.customDef).not.toHaveProperty("forja");

    const [volta] = resolveCreationState(parseCreationStateBlob(JSON.parse(JSON.stringify(blob)))).creationInventory;
    expect(volta).toMatchObject({ name: "Lâmina do Vento", custom: true, forja: { version: 2 } });
  });

  it("referência da Forja malformada é ignorada, o item fica", () => {
    const [volta] = resolveCreationState(parseCreationStateBlob({
      creationInventory: [{
        name: "Coisa", instanceId: "c1",
        customDef: { name: "Coisa", category: "gear", weight: 0, price: "", equipSlot: "none", description: "" },
        forja: { id: 42, version: "dois" },
      }],
    })).creationInventory;
    expect(volta.name).toBe("Coisa");
    expect(volta).not.toHaveProperty("forja");
  });
});
