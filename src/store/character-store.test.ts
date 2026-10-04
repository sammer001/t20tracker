// ============================================================
// TESTES — Store (idempotência de reversão e invariantes de estado)
// ============================================================
//
// Fecha o gap **High** "State Reversion Idempotency" do CONCERNS.md e cobre
// as Fragile Areas de sincronização: nenhum efeito injetado pode deixar lixo
// (item órfão / bônus acumulado) ao reverter ou ao re-selecionar.

import { describe, it, expect, beforeEach } from "vitest";
import { useCharacterStore, snapshotCreationState, selectCreationSource } from "./character-store";
import { CREATION_ITEMS } from "../lib/constants/items";
import type { CreationItem } from "../lib/constants/items";
import type { Character } from "../types/index";

const S = () => useCharacterStore.getState();

// Estado limpo antes de cada teste (clearCharacter zera todas as fatias).
beforeEach(() => {
  S().clearCharacter();
});

const fakeItem = (instanceId: string, name = "X"): CreationItem =>
  ({ instanceId, name, category: "gear", weight: 0, price: "—" } as unknown as CreationItem);

// ─── revertClassAbilities ───────────────────────────────────────
describe("revertClassAbilities", () => {
  it("desfaz sub-escolhas, bônus e itens arcanos sem deixar órfãos", () => {
    useCharacterStore.setState({
      classAbilitiesChoices: { "arcanista-caminho": { data: { path: "mago" }, isFinalized: true } } as never,
      bonusSpellsLimit: 1,
      resolvedChoices: { "arcanista-caminho": [{ type: "spell", bonusKnown: 1 }] } as never,
      creationInventory: [fakeItem("arcana-grimorio", "Grimório"), fakeItem("user-espada", "Espada")],
      equippedItems: { offHand: fakeItem("arcana-grimorio", "Grimório") } as never,
    });

    S().revertClassAbilities();

    expect(S().classAbilitiesChoices).toEqual({});
    expect(S().bonusSpellsLimit).toBe(0);
    expect(S().resolvedChoices["arcanista-caminho"]).toBeUndefined();
    // item do usuário preservado; arcano removido do inventário e do paper-doll
    expect(S().creationInventory.map((i) => i.instanceId)).toEqual(["user-espada"]);
    expect(S().equippedItems.offHand).toBeUndefined();
  });

  it("é IDEMPOTENTE: chamar duas vezes produz o mesmo estado", () => {
    useCharacterStore.setState({
      bonusSpellsLimit: 1,
      creationInventory: [fakeItem("arcana-grimorio"), fakeItem("user-1")],
    });
    S().revertClassAbilities();
    const afterFirst = JSON.stringify({
      choices: S().classAbilitiesChoices,
      limit: S().bonusSpellsLimit,
      inv: S().creationInventory,
      equip: S().equippedItems,
    });
    S().revertClassAbilities();
    const afterSecond = JSON.stringify({
      choices: S().classAbilitiesChoices,
      limit: S().bonusSpellsLimit,
      inv: S().creationInventory,
      equip: S().equippedItems,
    });
    expect(afterSecond).toBe(afterFirst);
  });
});

// ─── setDraftClass: troca de classe não deve vazar sub-escolhas ──
describe("setDraftClass", () => {
  it("trocar de classe (A → B → A) zera classAbilitiesChoices; a escolha reaparece pendente", () => {
    S().setDraftClass("classe-a");
    S().setClassAbilityChoice("arcanista-caminho", { path: "mago" } as never);
    expect(S().classAbilitiesChoices["arcanista-caminho"]).toBeDefined();

    S().setDraftClass("classe-b");
    expect(S().classAbilitiesChoices).toEqual({});

    S().setDraftClass("classe-a");
    expect(S().classAbilitiesChoices).toEqual({});
  });

  it("reselecionar a MESMA classe não destrói a sub-escolha em andamento", () => {
    S().setDraftClass("classe-a");
    S().setClassAbilityChoice("arcanista-caminho", { path: "mago" } as never);

    S().setDraftClass("classe-a");

    expect(S().classAbilitiesChoices["arcanista-caminho"]).toEqual({
      data: { path: "mago" },
      isFinalized: false,
    });
  });
});

// ─── setDraftRace: troca de raça não deve vazar bônus flexíveis ──
// Nota: toggleFlexibleBonus exige state.character (só é chamável na etapa
// de Atributos, após materializeCharacter — quando draftRaceId já está
// travado). Na UI atual isso torna o vazamento inatingível: "Voltar" para
// Raça/Classe já passa por resetToDraft(), que limpa tudo. O teste abaixo
// verifica o INVARIANTE do store isoladamente (chamando as actions direto),
// não um caminho de UI hoje alcançável — mesmo espírito de item 1.
describe("setDraftRace", () => {
  const flexRace = { name: "Humano", restrictedAttrs: [], flexibleAttrCount: 3 };
  const fakeCharacter = () =>
    ({
      id: "c", name: "T",
      baseStr: 10, baseDex: 10, baseCon: 10, baseInt: 10, baseWis: 10, baseCha: 10,
      level: 1,
      race: flexRace,
      classes: [],
      inventory: [],
    } as unknown as Character);

  it("trocar de raça (A → B → A) zera flexibleRacialBonuses", () => {
    S().setCharacter(fakeCharacter());
    S().setDraftRace("raca-a");
    S().toggleFlexibleBonus("str");
    expect(S().flexibleRacialBonuses).toEqual(["str"]);

    S().setDraftRace("raca-b");
    expect(S().flexibleRacialBonuses).toEqual([]);

    S().setDraftRace("raca-a");
    expect(S().flexibleRacialBonuses).toEqual([]);
  });

  it("reselecionar a MESMA raça não destrói os bônus flexíveis já escolhidos", () => {
    S().setCharacter(fakeCharacter());
    S().setDraftRace("raca-a");
    S().toggleFlexibleBonus("str");

    S().setDraftRace("raca-a");

    expect(S().flexibleRacialBonuses).toEqual(["str"]);
  });
});

// ─── applyArcanePathEffects via finalize: idempotência do bônus ──
describe("Caminho do Arcanista (Mago) — efeitos idempotentes", () => {
  it("finalizar concede exatamente 1 Grimório e +1 magia", () => {
    S().setClassAbilityChoice("arcanista-caminho", { path: "mago" } as never);
    S().finalizeAbilityChoice("arcanista-caminho");

    expect(S().bonusSpellsLimit).toBe(1);
    expect(S().creationInventory.filter((i) => i.instanceId.startsWith("arcana-"))).toHaveLength(1);
  });

  it("re-aplicar o efeito NÃO acumula bônus (reconstrói, não soma)", () => {
    S().setClassAbilityChoice("arcanista-caminho", { path: "mago" } as never);
    S().finalizeAbilityChoice("arcanista-caminho");
    expect(S().bonusSpellsLimit).toBe(1);

    // Simula o caminho frágil: re-executa o efeito sem passar por revert
    // (destranca a escolha e finaliza de novo). Antes do fix, bonusSpellsLimit
    // viraria 2 e haveria Grimórios duplicados.
    const choices = S().classAbilitiesChoices;
    useCharacterStore.setState({
      classAbilitiesChoices: {
        ...choices,
        "arcanista-caminho": { ...choices["arcanista-caminho"], isFinalized: false },
      },
    });
    S().finalizeAbilityChoice("arcanista-caminho");

    expect(S().bonusSpellsLimit).toBe(1); // não 2
    expect(S().creationInventory.filter((i) => i.instanceId.startsWith("arcana-"))).toHaveLength(1);
  });

  it("ciclo finalize → revert → re-finalize mantém estado consistente", () => {
    S().setClassAbilityChoice("arcanista-caminho", { path: "mago" } as never);
    S().finalizeAbilityChoice("arcanista-caminho");
    S().revertClassAbilities();
    expect(S().bonusSpellsLimit).toBe(0);
    expect(S().creationInventory.filter((i) => i.instanceId.startsWith("arcana-"))).toHaveLength(0);

    S().setClassAbilityChoice("arcanista-caminho", { path: "mago" } as never);
    S().finalizeAbilityChoice("arcanista-caminho");
    expect(S().bonusSpellsLimit).toBe(1);
    expect(S().creationInventory.filter((i) => i.instanceId.startsWith("arcana-"))).toHaveLength(1);
  });
});

// ─── setStartingKit: substituição (não acúmulo) ─────────────────
describe("setStartingKit", () => {
  it("re-aplicar o kit substitui os itens kit-* em vez de acumular", () => {
    const name = Object.keys(CREATION_ITEMS)[0];
    S().setStartingKit([name, name]);
    const first = S().creationInventory.filter((i) => i.instanceId.startsWith("kit-")).length;
    expect(first).toBe(2);
    S().setStartingKit([name, name]);
    const second = S().creationInventory.filter((i) => i.instanceId.startsWith("kit-")).length;
    expect(second).toBe(2); // não 4
  });
});

// ─── setOrigin: limpeza dos itens da origem anterior ────────────
describe("setOrigin", () => {
  it("remove itens 'origin-*' anteriores e preserva itens do jogador", () => {
    useCharacterStore.setState({
      creationInventory: [fakeItem("origin-velho-1"), fakeItem("origin-velho-2"), fakeItem("user-1")],
    });
    S().setOrigin(null); // troca de origem → limpa os origin-* anteriores
    const ids = S().creationInventory.map((i) => i.instanceId);
    expect(ids).toEqual(["user-1"]);
  });
});

// ─── Devoção: violação/recuperação de Obrigação ─────────────────
describe("violateObligation / recoverObligation", () => {
  it("violar zera currentPm e seta pmBlocked", () => {
    useCharacterStore.setState({
      devotion: { godId: "khalmyr", chosenPowers: [] },
      currentPm: 5,
    } as never);
    S().violateObligation();
    expect(S().currentPm).toBe(0);
    expect(S().devotion?.pmBlocked).toBe(true);
  });

  it("recuperar libera pmBlocked sem alterar currentPm", () => {
    useCharacterStore.setState({
      devotion: { godId: "khalmyr", chosenPowers: [], pmBlocked: true },
      currentPm: 0,
    } as never);
    S().recoverObligation();
    expect(S().devotion?.pmBlocked).toBe(false);
    expect(S().currentPm).toBe(0);
  });

  it("sem devoção, ambas as actions são no-op", () => {
    S().violateObligation();
    expect(S().devotion).toBeNull();
    S().recoverObligation();
    expect(S().devotion).toBeNull();
  });
});

// ─── Devoção: trocar de deus reinicia os poderes ────────────────
describe("setDevotion", () => {
  it("trocar de divindade zera chosenPowers", () => {
    useCharacterStore.setState({ devotion: { godId: "x", chosenPowers: ["p1", "p2"] } as never });
    S().setDevotion("y");
    expect(S().devotion?.godId).toBe("y");
    expect(S().devotion?.chosenPowers).toEqual([]);
  });
});

// ─── Anti-duplicação de perícia: promoção INT → classe ──────────
describe("toggle de perícias — invariante anti-duplicação", () => {
  it("escolher como perícia de classe libera o slot de INT (sem aparecer 2×)", () => {
    const cls = {
      name: "Guerreiro",
      fixedSkills: [],
      classSkills: ["Luta", "Pontaria"],
      flexibleSkillChoices: 2,
    };
    const character = {
      id: "c", name: "T",
      baseStr: 10, baseDex: 10, baseCon: 10, baseInt: 14, baseWis: 10, baseCha: 10,
      level: 1,
      race: { name: "Humano", intBonus: 0, restrictedAttrs: [], flexibleAttrCount: 0 },
      classes: [{ class: cls, classLevel: 1 }],
      inventory: [],
    } as unknown as Character;

    S().setCharacter(character);
    S().toggleIntSkill("Luta", 2); // paga "Luta" com bônus de INT
    expect(S().intTrainedSkills).toEqual(["Luta"]);

    S().toggleClassSkill("Luta"); // promove para perícia de classe
    expect(S().intTrainedSkills).toEqual([]); // slot de INT liberado
    expect(S().classTrainedSkills).toEqual(["Luta"]);
  });

  it("toggleIntSkill obedece ao orçamento que vem do motor, não a uma conta própria", () => {
    // INT 10 na coluna e intBonus 0 na raça: a conta antiga da store dava
    // orçamento 0 e recusava. O motor pode dizer 1 (ex.: um poder de +1 INT),
    // e é ele quem manda.
    const cls = { name: "Guerreiro", fixedSkills: [], classSkills: ["Luta"], flexibleSkillChoices: 0 };
    const character = {
      id: "c", name: "T",
      baseStr: 10, baseDex: 10, baseCon: 10, baseInt: 10, baseWis: 10, baseCha: 10,
      level: 1,
      race: { name: "Humano", intBonus: 0, restrictedAttrs: [], flexibleAttrCount: 0 },
      classes: [{ class: cls, classLevel: 1 }],
      inventory: [],
    } as unknown as Character;
    S().setCharacter(character);
    S().toggleIntSkill("Atletismo", 1);
    expect(S().intTrainedSkills).toEqual(["Atletismo"]);
    S().toggleIntSkill("Luta", 1); // orçamento esgotado
    expect(S().intTrainedSkills).toEqual(["Atletismo"]);
  });
});

// ─── vehicleStorage: cargo por instância ────────────────────────
describe("vehicleStorage (cargo por instância)", () => {
  it("move item da mochila p/ cargo da instância e derrama de volta no unequip", () => {
    const box = { instanceId: "u-1", name: "Caixa", category: "gear", weight: 1, price: "—", equipSlot: "none", description: "" } as unknown as CreationItem;
    const cart = { instanceId: "v-1", name: "Carroça", category: "vehicle", weight: 0, price: "—", equipSlot: "vehicle", cargoCapacity: 50, description: "" } as unknown as CreationItem;
    S().setCreationInventory([box]);
    S().equipItem(cart, "vehicle");
    S().moveToVehicle("u-1", "v-1");
    expect(S().vehicleStorage["v-1"].some((i) => i.instanceId === "u-1")).toBe(true);
    expect(S().creationInventory.some((i) => i.instanceId === "u-1")).toBe(false);
    // desequipar a carroça derrama o cargo de volta para a mochila
    S().unequipItem("vehicle");
    expect(S().creationInventory.some((i) => i.instanceId === "u-1")).toBe(true);
    expect(S().vehicleStorage["v-1"]).toBeUndefined();
  });

  it("equipItem que substitui um veículo derrama o cargo do antigo na mochila", () => {
    const cart = { instanceId: "v-1", name: "Carroça", category: "vehicle", weight: 0, price: "—", equipSlot: "vehicle", cargoCapacity: 50, description: "" } as unknown as CreationItem;
    const boat = { instanceId: "v-2", name: "Bote", category: "vehicle", weight: 0, price: "—", equipSlot: "vehicle", cargoCapacity: 6, description: "" } as unknown as CreationItem;
    const box  = { instanceId: "u-1", name: "Caixa", category: "gear", weight: 1, price: "—", equipSlot: "none", description: "" } as unknown as CreationItem;
    S().setCreationInventory([box]);
    S().equipItem(cart, "vehicle");
    S().moveToVehicle("u-1", "v-1");
    // troca a carroça pelo bote no MESMO slot, sem desequipar antes
    S().equipItem(boat, "vehicle");
    expect(S().creationInventory.some((i) => i.instanceId === "u-1")).toBe(true); // cargo voltou
    expect(S().vehicleStorage["v-1"]).toBeUndefined(); // entrada órfã removida
  });
});

// ─── Sem slot de escudo próprio: escudo mora na mão secundária ──
describe("equipItem — escudo ocupa a offHand (sem slot 'shield' dedicado)", () => {
  const shield = { instanceId: "sh-1", name: "Escudo Leve", category: "shield", weight: 3, price: "5 TO", equipSlot: "offHand", defenseBonus: 1, armorPenalty: 1, description: "" } as unknown as CreationItem;
  const lightWeapon = { instanceId: "lw-1", name: "Adaga", category: "weapon", weight: 0.5, price: "2 TO", equipSlot: "mainHand", traits: ["leve"], description: "" } as unknown as CreationItem;
  const twoHandWeapon = { instanceId: "th-1", name: "Machado de Guerra", category: "weapon", weight: 5, price: "20 TO", equipSlot: "mainHand", traits: ["duas-maos"], description: "" } as unknown as CreationItem;
  const cajadoArcano = { instanceId: "ca-1", name: "Cajado Arcano", category: "gear", weight: 2, price: "1000 TO", equipSlot: "mainHand", traits: ["foco", "duas-maos"], description: "" } as unknown as CreationItem;

  it("escudo equipa na offHand (não existe mais slot 'shield')", () => {
    S().equipItem(shield, "offHand");
    expect(S().equippedItems.offHand?.instanceId).toBe("sh-1");
    expect((S().equippedItems as Record<string, unknown>).shield).toBeUndefined();
  });

  it("equipar arma de duas mãos na mainHand libera (desequipa) o escudo da offHand", () => {
    S().equipItem(shield, "offHand");
    S().equipItem(twoHandWeapon, "mainHand");
    expect(S().mainHandGrip).toBe("2H");
    expect(S().equippedItems.offHand).toBeUndefined();
  });

  it("com a mainHand em 2H, não é possível equipar nada na offHand (escudo incluso)", () => {
    S().equipItem(twoHandWeapon, "mainHand");
    S().equipItem(shield, "offHand");
    expect(S().equippedItems.offHand).toBeUndefined();
  });

  it("Cajado Arcano (foco + duas-maos) força 2H e bloqueia a offHand, igual a uma arma de duas mãos", () => {
    S().equipItem(lightWeapon, "mainHand");
    S().equipItem(shield, "offHand");
    expect(S().equippedItems.offHand?.instanceId).toBe("sh-1");

    S().equipItem(cajadoArcano, "mainHand");
    expect(S().mainHandGrip).toBe("2H");
    expect(S().equippedItems.offHand).toBeUndefined();
  });
});

describe("revertClassAbilities — escolhas de escolas", () => {
  it("limpa resolvedChoices de bardo-escolas e druida-escolas", () => {
    useCharacterStore.setState({
      resolvedChoices: {
        "bardo-escolas": [{ type: "spellAccess", traditions: ["arcana"], schools: ["Evocação"] }],
        "druida-escolas": [{ type: "spellAccess", traditions: ["arcana", "divina"], schools: ["Ilusão"] }],
        "race:humano:flex": [{ type: "attribute", attr: "str", value: 1 }],
      } as never,
    });
    S().revertClassAbilities();
    expect(S().resolvedChoices["bardo-escolas"]).toBeUndefined();
    expect(S().resolvedChoices["druida-escolas"]).toBeUndefined();
    // Escolhas de OUTRAS fontes (raça) não são tocadas pelo revert de classe.
    expect(S().resolvedChoices["race:humano:flex"]).toBeDefined();
  });

  it("limpa knownSpells (magias escolhidas sob as escolas antigas não sobrevivem)", () => {
    useCharacterStore.setState({
      knownSpells: ["explosao-chamas", "criar-ilusao"],
      resolvedChoices: {
        "bardo-escolas": [{ type: "spellAccess", traditions: ["arcana"], schools: ["Evocação"] }],
      } as never,
    });
    S().revertClassAbilities();
    expect(S().knownSpells).toEqual([]);
  });
});

// ─── hydrateFromDb ───────────────────────────────────────────────
describe("hydrateFromDb", () => {
  const fakeCharacter = (over: Partial<Character> = {}): Character =>
    ({
      id: "c1", userId: "u1", name: "Thalor", level: 1,
      race: { id: "r1", name: "Humano" },
      classes: [{ id: "cc1", class: { id: "cl1", name: "Guerreiro" }, classLevel: 1 }],
      baseStr: 10, baseDex: 10, baseCon: 10, baseInt: 10, baseWis: 10, baseCha: 10,
      currentHp: 20, maxHp: 20, inventory: [], notes: {}, isPublic: false,
      ...over,
    } as unknown as Character);

  it("devoção 'bem'/'panteao' reidrata mesmo sem character.god (não existe FK pra elas)", () => {
    // character.god fica undefined de propósito — reproduz o shape real que
    // characterFromDbRow produz pra esses dois casos (sem linha em `gods`).
    S().hydrateFromDb(
      fakeCharacter({ god: undefined } as never),
      {},
      { origin: null, classAbilitiesChoices: {}, knownSpells: [], bonusSpellsLimit: 0, mainHandGrip: "1H",
        creationInventory: [], equippedItems: {}, devotion: { godId: "bem", chosenPowers: [] } } as never
    );
    expect(S().devotion).toEqual({ godId: "bem", chosenPowers: [] });
  });

  it("devoção com deus real reidrata a partir do creationState, não de character.god", () => {
    S().hydrateFromDb(
      fakeCharacter({ god: { id: "g1", name: "Khalmyr" } } as never),
      {},
      { origin: null, classAbilitiesChoices: {}, knownSpells: [], bonusSpellsLimit: 0, mainHandGrip: "1H",
        creationInventory: [], equippedItems: {}, devotion: { godId: "khalmyr-id", chosenPowers: ["p1"] } } as never
    );
    expect(S().devotion).toEqual({ godId: "khalmyr-id", chosenPowers: ["p1"] });
  });

  it("sem devoção salva, devotion fica null", () => {
    S().hydrateFromDb(
      fakeCharacter(),
      {},
      { origin: null, classAbilitiesChoices: {}, knownSpells: [], bonusSpellsLimit: 0, mainHandGrip: "1H",
        creationInventory: [], equippedItems: {}, devotion: null } as never
    );
    expect(S().devotion).toBeNull();
  });

  // Regressão: classTrainedSkills/intTrainedSkills eram sempre zeradas aqui,
  // então toda perícia escolhida no passo Perícias (fora das fixedSkills)
  // perdia o treino — bolinha E bônus numérico — assim que a ficha salva
  // era recarregada (useAllTrainedSkills só lê essas duas listas).
  it("restaura classTrainedSkills/intTrainedSkills do creationState salvo", () => {
    S().hydrateFromDb(
      fakeCharacter(),
      {},
      { origin: null, classAbilitiesChoices: {}, knownSpells: [], bonusSpellsLimit: 0, mainHandGrip: "1H",
        creationInventory: [], equippedItems: {}, devotion: null,
        classTrainedSkills: ["Intimidação", "Atuação"], intTrainedSkills: ["Percepção"] } as never
    );
    expect(S().classTrainedSkills).toEqual(["Intimidação", "Atuação"]);
    expect(S().intTrainedSkills).toEqual(["Percepção"]);
  });
});

// ─── Itens concedidos: origem + escolhas do picker ──────────────
describe("injeção de itens concedidos", () => {
  it("setOrigin põe TODOS os grantedItems na mochila (inclusive fora do catálogo)", () => {
    S().setOrigin("acolito");
    const inv = S().creationInventory;
    // "Símbolo Sagrado" existe no catálogo; "Traje de Sacerdote" não → avulso.
    expect(inv.map((i) => i.name)).toEqual(["Símbolo Sagrado", "Traje de Sacerdote"]);
    expect(inv.every((i) => i.granted)).toBe(true);
  });

  it("trocar de origem não deixa item da anterior", () => {
    S().setOrigin("acolito");
    S().setOrigin("artesao");
    expect(S().creationInventory.some((i) => i.name === "Símbolo Sagrado")).toBe(false);
  });

  it("resolveChoice com grant de item coloca o item no inventário", () => {
    S().resolveChoice("batedor:item-inicial", [{ type: "item", itemId: "Arco Curto" }]);
    expect(S().creationInventory.map((i) => i.name)).toEqual(["Arco Curto"]);
  });

  it("trocar a escolha substitui o item (sem acumular)", () => {
    S().resolveChoice("batedor:item-inicial", [{ type: "item", itemId: "Arco Curto" }]);
    S().resolveChoice("batedor:item-inicial", [{ type: "item", itemId: "Funda" }]);
    expect(S().creationInventory.map((i) => i.name)).toEqual(["Funda"]);
  });

  it("qty > 1 injeta uma instância por unidade", () => {
    S().resolveChoice("x:y", [{ type: "item", itemId: "Adaga", qty: 2 }]);
    expect(S().creationInventory).toHaveLength(2);
    expect(new Set(S().creationInventory.map((i) => i.instanceId)).size).toBe(2);
  });

  it("trocar de origem limpa as escolhas E os itens escolhidos nela", () => {
    S().setOrigin("batedor");
    S().resolveChoice("batedor:item-inicial", [{ type: "item", itemId: "Arco Curto" }]);
    S().setOrigin("acolito");
    expect(S().resolvedChoices["batedor:item-inicial"]).toBeUndefined();
    expect(S().creationInventory.some((i) => i.name === "Arco Curto")).toBe(false);
  });
});

// ─── Carteira de tibares ────────────────────────────────────────
describe("tibares (carteira)", () => {
  it("rollTibares grava o resultado da rolagem e devolve os dados", () => {
    const roll = S().rollTibares();
    expect(roll.rolls).toHaveLength(4);
    expect(S().tibares).toBe(roll.total);
    expect(S().isDirty).toBe(true);
  });

  it("adjustTibares soma e subtrai, com piso em zero", () => {
    S().setTibares(30);
    S().adjustTibares(10);
    expect(S().tibares).toBe(40);
    S().adjustTibares(-1);
    expect(S().tibares).toBe(39);
    // Gastar mais do que se tem zera a bolsa em vez de virar saldo negativo.
    S().adjustTibares(-1000);
    expect(S().tibares).toBe(0);
  });

  it("setTibares normaliza (inteiro, não negativo)", () => {
    S().setTibares(12.9);
    expect(S().tibares).toBe(12);
    S().setTibares(-5);
    expect(S().tibares).toBe(0);
  });

  it("clearCharacter zera a bolsa junto do resto da criação", () => {
    S().setTibares(500);
    S().clearCharacter();
    expect(S().tibares).toBe(0);
  });
});

// ─── setItemCustomization (reskin) ──────────────────────────────
describe("setItemCustomization (reskin de item)", () => {
  const espada = (instanceId = "u-1"): CreationItem =>
    ({ instanceId, name: "Espada Longa", category: "weapon", weight: 1, price: "—",
       equipSlot: "mainHand", damage: "1d8 cort", description: "Lâmina reta." } as unknown as CreationItem);

  it("grava nome e descrição na instância sem tocar no nome de catálogo", () => {
    S().setCreationInventory([espada()]);
    S().setItemCustomization("u-1", { customName: "Presa da Víbora", customDescription: "Herança." });

    const item = S().creationInventory[0];
    expect(item.customName).toBe("Presa da Víbora");
    expect(item.customDescription).toBe("Herança.");
    // `name` é a CHAVE de resolução contra o catálogo — não pode ser sobrescrita.
    expect(item.name).toBe("Espada Longa");
    expect(item.damage).toBe("1d8 cort");
  });

  it("alcança a MESMA instância equipada — mochila e paper-doll não divergem", () => {
    const item = espada();
    S().setCreationInventory([item]);
    S().equipItem(item, "mainHand");
    S().setItemCustomization("u-1", { customName: "Presa da Víbora" });

    expect(S().creationInventory[0].customName).toBe("Presa da Víbora");
    expect(S().equippedItems.mainHand?.customName).toBe("Presa da Víbora");
  });

  it("alcança item guardado no cargo de um veículo", () => {
    const cart = { instanceId: "v-1", name: "Carroça", category: "vehicle", weight: 0, price: "—",
                   equipSlot: "vehicle", cargoCapacity: 50, description: "" } as unknown as CreationItem;
    S().setCreationInventory([espada()]);
    S().equipItem(cart, "vehicle");
    S().moveToVehicle("u-1", "v-1");
    S().setItemCustomization("u-1", { customName: "Presa da Víbora" });

    expect(S().vehicleStorage["v-1"][0].customName).toBe("Presa da Víbora");
  });

  it("campos vazios RESTAURAM o original (apagam as chaves, não gravam string vazia)", () => {
    S().setCreationInventory([espada()]);
    S().setItemCustomization("u-1", { customName: "Presa da Víbora", customDescription: "Herança." });
    S().setItemCustomization("u-1", {});

    const item = S().creationInventory[0];
    expect("customName" in item).toBe(false);
    expect("customDescription" in item).toBe(false);
    expect(item.name).toBe("Espada Longa");
  });

  it("espaço em branco conta como vazio — não deixa a ficha com nome invisível", () => {
    S().setCreationInventory([espada()]);
    S().setItemCustomization("u-1", { customName: "   " });
    expect(S().creationInventory[0].customName).toBeUndefined();
  });

  it("customizar uma instância não afeta outra do MESMO item de catálogo", () => {
    S().setCreationInventory([espada("u-1"), espada("u-2")]);
    S().setItemCustomization("u-1", { customName: "Presa da Víbora" });

    expect(S().creationInventory[0].customName).toBe("Presa da Víbora");
    expect(S().creationInventory[1].customName).toBeUndefined();
    // e o catálogo compartilhado segue intocado
    expect(CREATION_ITEMS["Espada Longa"]).not.toHaveProperty("customName");
  });

  it("instanceId inexistente é no-op", () => {
    S().setCreationInventory([espada()]);
    S().setItemCustomization("nao-existe", { customName: "X" });
    expect(S().creationInventory[0].customName).toBeUndefined();
  });
});

// ─── snapshotCreationState ──────────────────────────────────────
// Guarda contra a falha silenciosa deste blob: o PATCH SUBSTITUI o
// creationState inteiro, então um campo que não entre no snapshot é um campo
// APAGADO do personagem toda vez que alguém salva por uma tela que use isso.
describe("snapshotCreationState", () => {
  it("carrega todo o blob — salvar por uma tela não apaga o que outra escreveu", () => {
    S().setTibares(340);
    S().setCreationInventory([
      { instanceId: "u-1", name: "Adaga", category: "weapon", weight: 0.5, price: "—",
        equipSlot: "mainHand", description: "" } as unknown as CreationItem,
    ]);
    S().setItemCustomization("u-1", { customName: "Presa da Víbora" });
    S().setOrigin("acolito");

    const blob = snapshotCreationState();

    // o reskin que acabou de ser feito…
    expect(blob.creationInventory[0].customName).toBe("Presa da Víbora");
    // …e o resto do estado que NÃO tem nada a ver com ele
    expect(blob.tibares).toBe(340);
    expect(blob.origin).toBe("acolito");
  });

  it("não perde nenhuma chave de CreationStateSource", () => {
    // Trava estrutural: campo novo no blob que ninguém plugar no snapshot cai
    // aqui, em vez de virar dado sumido em produção.
    const source = selectCreationSource(useCharacterStore.getState());
    const blob = snapshotCreationState();
    expect(Object.keys(blob).sort()).toEqual(Object.keys(source).sort());
  });
});

// ─── PV: teto vem do motor, não de fórmula própria da store ─────
describe("updateHp / syncMaxPv", () => {
  const paladinoNv2 = (): Character =>
    ({
      id: "c1", userId: "u1", name: "Aurea", level: 2,
      race: { id: "r1", name: "Humano", conBonus: 0 },
      classes: [{ id: "cc1", class: { id: "cl1", name: "Paladino", initialHp: 20 }, classLevel: 2 }],
      baseStr: 10, baseDex: 10, baseCon: 14, baseInt: 10, baseWis: 10, baseCha: 10,
      // maxHp já espelhado do motor: 20 (base) + 5 (nível 2) + 2 (CON) = 27.
      currentHp: 10, maxHp: 27, inventory: [], notes: {}, isPublic: false,
    } as unknown as Character);

  // Regressão: a store recalculava o teto como initialHp + mod de CON (22),
  // ignorando o PV por nível — a barra dizia 27 e a cura travava em 22.
  it("cura até o teto do motor, não até o PV de nível 1", () => {
    useCharacterStore.setState({ character: paladinoNv2() });
    for (let i = 0; i < 40; i++) S().updateHp(S().character!.currentHp + 1, 27);
    expect(S().character!.currentHp).toBe(27);
    expect(S().character!.maxHp).toBe(27);
  });

  it("sem teto explícito, usa o maxHp já sincronizado", () => {
    useCharacterStore.setState({ character: paladinoNv2() });
    S().updateHp(999);
    expect(S().character!.currentHp).toBe(27);
  });

  // Este teste codificava a regra ERRADA: o piso não é −maxHp. O Livro Básico
  // (Ferimentos & Morte) diz que se morre a −10 OU a −metade dos PV totais, o
  // que for MENOR — 12 PV morre em −10, 30 PV morre em −15. Com 27 PV totais,
  // a metade (13) ganha do piso de 10, então o dano para em −13, não em −27.
  it("dano para no limiar de morte (−metade dos PV, com piso em −10)", () => {
    useCharacterStore.setState({ character: paladinoNv2() });
    S().updateHp(-999, 27);
    expect(S().character!.currentHp).toBe(-13);
  });

  it("com PV total baixo, o piso de −10 é quem manda", () => {
    useCharacterStore.setState({ character: { ...paladinoNv2(), maxHp: 12 } as Character });
    S().updateHp(-999, 12);
    expect(S().character!.currentHp).toBe(-10);
  });

  it("syncMaxPv espelha o motor e reclampa o PV atual ao descer de nível", () => {
    useCharacterStore.setState({ character: { ...paladinoNv2(), currentHp: 27 } as Character });
    S().syncMaxPv(22); // voltou pro nível 1
    expect(S().character!.maxHp).toBe(22);
    expect(S().character!.currentHp).toBe(22);
  });

  it("syncMaxPv é idempotente (não mexe no PV atual quando nada mudou)", () => {
    useCharacterStore.setState({ character: { ...paladinoNv2(), currentHp: 13 } as Character });
    S().syncMaxPv(27);
    S().syncMaxPv(27);
    expect(S().character!.currentHp).toBe(13);
    expect(S().character!.maxHp).toBe(27);
  });

  it("updateLevel não mexe mais no PV máximo (quem manda é o motor)", () => {
    useCharacterStore.setState({ character: paladinoNv2() });
    S().updateLevel(3);
    expect(S().character!.maxHp).toBe(27); // só muda quando syncMaxPv rodar
    expect(S().character!.level).toBe(3);
  });

  it("updateLevel também não recalcula o PM (não há mais fórmula paralela na store)", () => {
    useCharacterStore.setState({ character: paladinoNv2(), currentPm: 9 });
    S().updateLevel(1);
    expect(S().currentPm).toBe(9); // reclampa só quando syncMaxPm trouxer o teto do motor
  });

  it("syncMaxPm reclampa o PM atual quando o teto do motor cai", () => {
    useCharacterStore.setState({ character: { ...paladinoNv2(), maxPm: 10 } as Character, currentPm: 9 });
    S().syncMaxPm(4);
    expect(S().character!.maxPm).toBe(4);
    expect(S().currentPm).toBe(4);
    expect(S().character!.currentPm).toBe(4); // é o personagem que o save serializa
  });

  it("syncMaxPm não mexe no PM atual abaixo do teto, nem em null (\"cheio\")", () => {
    useCharacterStore.setState({ character: { ...paladinoNv2(), maxPm: 10 } as Character, currentPm: 3 });
    S().syncMaxPm(8);
    expect(S().currentPm).toBe(3);
    useCharacterStore.setState({ currentPm: null });
    S().syncMaxPm(2);
    expect(S().currentPm).toBeNull();
  });
});

// ─── Vínculo com a ficha salva (sobrescrever × nova ficha) ──────
describe("markPersisted", () => {
  it("aponta a store para a ficha recém-criada (salvar como nova)", () => {
    useCharacterStore.setState({
      character: { id: "local-uuid", name: "X", level: 1, classes: [], race: {}, currentHp: 1, maxHp: 1 } as never,
      isPersisted: false,
    });
    S().markPersisted("nova-id");
    // O autosave de escolhas/tibares PATCHeia `character.id`: sem repontar,
    // a cópia salvava por cima do original.
    expect(S().character!.id).toBe("nova-id");
    expect(S().isPersisted).toBe(true);
  });

  it("clearCharacter desfaz o vínculo (o próximo save cria ficha nova)", () => {
    useCharacterStore.setState({ isPersisted: true });
    S().clearCharacter();
    expect(S().isPersisted).toBe(false);
  });
});

// ─── Extras concedidos pelo mestre ──────────────────────────────
describe("extras (magias/poderes fora dos limites)", () => {
  it("alterna magia e poder extra sem tocar no orçamento de knownSpells", () => {
    useCharacterStore.setState({ knownSpells: ["luz"] });
    S().toggleExtraSpell("bola-fogo");
    S().toggleExtraPower("esquiva");

    expect(S().extraSpells).toEqual(["bola-fogo"]);
    expect(S().extraPowers).toEqual(["esquiva"]);
    expect(S().knownSpells).toEqual(["luz"]);

    S().toggleExtraSpell("bola-fogo");
    expect(S().extraSpells).toEqual([]);
  });

  it("entram no blob persistido — senão sumiriam no reload", () => {
    useCharacterStore.setState({ extraSpells: ["bola-fogo"], extraPowers: ["esquiva"] });
    const blob = snapshotCreationState();
    expect(blob.extraSpells).toEqual(["bola-fogo"]);
    expect(blob.extraPowers).toEqual(["esquiva"]);
  });

  it("clearCharacter/clearExtras zeram a fatia", () => {
    useCharacterStore.setState({ extraSpells: ["bola-fogo"], extraPowers: ["esquiva"] });
    S().clearExtras();
    expect(S().extraSpells).toEqual([]);
    expect(S().extraPowers).toEqual([]);
  });

  // Poder da Forja: o id vai para extraPowers e a definição copiada para
  // poderesDaForja. As duas listas andam juntas.
  const poderDaForja = {
    id: "forja:abc",
    name: "Pele de Pedra",
    description: "",
    category: "combat" as const,
    prerequisites: [],
    grants: [{ type: "defense" as const, value: 2 }],
  };

  it("guardar um poder da Forja copia a definição e marca como extra", () => {
    S().guardarPoderDaForja(poderDaForja, 1);
    expect(S().extraPowers).toEqual(["forja:abc"]);
    expect(S().poderesDaForja["forja:abc"]).toEqual({ version: 1, def: poderDaForja });
    expect(snapshotCreationState().poderesDaForja["forja:abc"].version).toBe(1);
  });

  it("guardar de novo com versão nova atualiza a cópia sem duplicar o extra", () => {
    S().guardarPoderDaForja(poderDaForja, 1);
    S().guardarPoderDaForja({ ...poderDaForja, name: "Pele de Granito" }, 2);
    expect(S().extraPowers).toEqual(["forja:abc"]);
    expect(S().poderesDaForja["forja:abc"]).toMatchObject({ version: 2, def: { name: "Pele de Granito" } });
  });

  it("tirar o extra tira a cópia; id da Forja sem cópia não entra", () => {
    S().guardarPoderDaForja(poderDaForja, 1);
    S().toggleExtraPower("forja:abc");
    expect(S().extraPowers).toEqual([]);
    expect(S().poderesDaForja).toEqual({});

    S().toggleExtraPower("forja:sem-copia");
    expect(S().extraPowers).toEqual([]);
  });

  it("clearExtras zera também as cópias da Forja", () => {
    S().guardarPoderDaForja(poderDaForja, 1);
    S().clearExtras();
    expect(S().poderesDaForja).toEqual({});
  });
});

// ─── Mochila editável (migração da ficha de papel) ──────────────
// ─── Item da Forja: atualizar a cópia ───────────────────────────
describe("atualizarItemDaForja", () => {
  const v1 = {
    name: "Lâmina do Vento", category: "weapon" as const, weight: 1, price: "", equipSlot: "mainHand" as const,
    description: "v1", damage: "1d6 corte",
  };
  const naMochila = (): CreationItem => ({
    ...v1, instanceId: "forja-1", custom: true, forja: { id: "c1", version: 1 }, customName: "Lâmina do Vovô",
  });

  it("troca a mecânica na mochila E no slot equipado, mantendo o reskin e a instância", () => {
    const item = naMochila();
    useCharacterStore.setState({ creationInventory: [item], equippedItems: { mainHand: item } });
    S().atualizarItemDaForja("forja-1", { ...v1, description: "v2", damage: "1d8 corte" }, 2);

    for (const it of [S().creationInventory[0], S().equippedItems.mainHand!]) {
      expect(it).toMatchObject({
        instanceId: "forja-1", damage: "1d8 corte", description: "v2",
        customName: "Lâmina do Vovô", custom: true, forja: { id: "c1", version: 2 },
      });
    }
  });

  it("não toca em item que não veio da Forja", () => {
    const comum = { ...v1, instanceId: "forja-1" } as CreationItem;
    useCharacterStore.setState({ creationInventory: [comum], equippedItems: {} });
    S().atualizarItemDaForja("forja-1", { ...v1, damage: "9d9" }, 2);
    expect(S().creationInventory[0].damage).toBe("1d6 corte");
  });

  it("a versão nova sobrevive à ida e volta pelo banco", () => {
    useCharacterStore.setState({ creationInventory: [naMochila()], equippedItems: {} });
    S().atualizarItemDaForja("forja-1", { ...v1, damage: "1d8 corte" }, 2);
    const ref = snapshotCreationState().creationInventory[0];
    expect(ref.forja).toEqual({ id: "c1", version: 2 });
    expect(ref.customDef?.damage).toBe("1d8 corte");
  });
});

describe("addInventoryItem / removeInventoryItem", () => {
  it("adiciona e remove pela instância, sem tocar nas outras cópias", () => {
    useCharacterStore.setState({ creationInventory: [] });
    S().addInventoryItem(fakeItem("corda-1", "Corda"));
    S().addInventoryItem(fakeItem("corda-2", "Corda"));
    expect(S().creationInventory.map((i) => i.instanceId)).toEqual(["corda-1", "corda-2"]);

    S().removeInventoryItem("corda-1");
    expect(S().creationInventory.map((i) => i.instanceId)).toEqual(["corda-2"]);
  });

  it("ignora instanceId repetido — dois cliques rápidos não duplicam a mesma instância", () => {
    useCharacterStore.setState({ creationInventory: [] });
    S().addInventoryItem(fakeItem("corda-1", "Corda"));
    S().addInventoryItem(fakeItem("corda-1", "Corda"));
    expect(S().creationInventory).toHaveLength(1);
  });

  // Regressão: havia uma trava por `granted` aqui, na leitura de que o campo
  // marcava "efeito de escolha, volta sozinho". Não marca — toCreationItem o
  // carimba em tudo que resolve pelo catálogo (kit inicial, origem, símbolo
  // sagrado da devoção), ou seja, a mochila inteira de uma ficha real. A trava
  // escondia o botão de remover em toda ficha de verdade.
  it("item marcado como CONCEDIDO também sai (é o kit e a origem do personagem)", () => {
    const concedido = { ...fakeItem("origem-adaga", "Adaga"), granted: true } as CreationItem;
    useCharacterStore.setState({ creationInventory: [concedido] });
    S().removeInventoryItem("origem-adaga");
    expect(S().creationInventory).toHaveLength(0);
  });

  it("remover item EQUIPADO tira ele do slot — senão o boneco exibia um item que não existe mais", () => {
    const espada = fakeItem("espada-1", "Espada");
    useCharacterStore.setState({
      creationInventory: [espada],
      equippedItems: { mainHand: espada } as never,
      mainHandGrip: "2H",
    });
    S().removeInventoryItem("espada-1");
    expect(S().equippedItems.mainHand).toBeUndefined();
    // Mão principal vazia volta pra 1H, como no unequipItem.
    expect(S().mainHandGrip).toBe("1H");
  });

  it("remover montaria devolve a carga dela à mochila em vez de deixá-la órfã", () => {
    const carroca = fakeItem("carroca-1", "Carroça");
    const barril = fakeItem("barril-1", "Barril");
    useCharacterStore.setState({
      creationInventory: [carroca],
      vehicleStorage: { "carroca-1": [barril] } as never,
    });
    S().removeInventoryItem("carroca-1");
    expect(S().creationInventory.map((i) => i.instanceId)).toEqual(["barril-1"]);
    expect(S().vehicleStorage["carroca-1"]).toBeUndefined();
  });
});

// ─── O estado de criação: zerar e reidratar ─────────────────────
// setCharacter, clearCharacter e hydrateFromDb já foram três cópias da mesma
// lista de campos. Estes testes fixam o resultado CAMPO A CAMPO, para que
// um campo esquecido num dos caminhos apareça aqui, e não como ficha vazando
// dados da anterior.
describe("estado de criação — zerar e reidratar", () => {
  const sujo = () =>
    useCharacterStore.setState({
      character: { id: "velho", name: "Velho", level: 3, classes: [], race: {}, currentHp: 5, maxHp: 10 } as never,
      isPersisted: true,
      isDirty: true,
      flexibleRacialBonuses: ["str"],
      classTrainedSkills: ["Luta"],
      intTrainedSkills: ["Atletismo"],
      creationInventory: [{ instanceId: "x", name: "Corda" } as never],
      tibares: 99,
      equippedItems: { mainHand: { instanceId: "y", name: "Espada" } as never },
      vehicleStorage: { v: [] },
      origin: "acolito",
      knownSpells: ["a"],
      extraSpells: ["b"],
      extraPowers: ["c"],
      classAbilitiesChoices: { k: { data: "mago", isFinalized: true } as never },
      bonusSpellsLimit: 2,
      resolvedChoices: { r: [] },
      mainHandGrip: "2H",
      devotion: { godId: "khalmyr" } as never,
      currentPm: 4,
    });

  const ZERADO = {
    flexibleRacialBonuses: [],
    classTrainedSkills: [],
    intTrainedSkills: [],
    creationInventory: [],
    tibares: 0,
    equippedItems: {},
    vehicleStorage: {},
    origin: null,
    knownSpells: [],
    extraSpells: [],
    extraPowers: [],
    classAbilitiesChoices: {},
    bonusSpellsLimit: 0,
    resolvedChoices: {},
    mainHandGrip: "1H",
    devotion: null,
    currentPm: null,
  };
  const recorte = () => {
    const s = S() as unknown as Record<string, unknown>;
    return Object.fromEntries(Object.keys(ZERADO).map((k) => [k, s[k]]));
  };

  it("setCharacter zera tudo o que é de criação", () => {
    sujo();
    S().setCharacter({ id: "novo", name: "Novo", level: 1, classes: [], race: {} } as never);
    expect(recorte()).toEqual(ZERADO);
    expect(S().character!.id).toBe("novo");
    expect(S().isPersisted).toBe(false);
    expect(S().isDirty).toBe(false);
  });

  it("clearCharacter zera exatamente os mesmos campos", () => {
    sujo();
    S().clearCharacter();
    expect(recorte()).toEqual(ZERADO);
    expect(S().character).toBeNull();
    expect(S().isPersisted).toBe(false);
    expect(S().isDirty).toBe(false);
  });

  it("hydrateFromDb reconstitui do blob e zera o que não é persistido", () => {
    sujo();
    S().hydrateFromDb(
      { id: "salvo", name: "Salvo", level: 2, classes: [], race: {}, currentPm: 7 } as never,
      { escolha: [] },
      {
        origin: "artesao",
        classAbilitiesChoices: {},
        knownSpells: ["luz"],
        extraSpells: [],
        extraPowers: ["p"], poderesDaForja: {},
        bonusSpellsLimit: 1,
        mainHandGrip: "1H",
        creationInventory: [],
        equippedItems: {},
        tibares: 12,
        devotion: null,
        classTrainedSkills: ["Ofício"],
        intTrainedSkills: [],
      }
    );
    expect(recorte()).toEqual({
      ...ZERADO,
      origin: "artesao",
      knownSpells: ["luz"],
      extraPowers: ["p"],
      bonusSpellsLimit: 1,
      tibares: 12,
      classTrainedSkills: ["Ofício"],
      resolvedChoices: { escolha: [] },
      currentPm: 7,
    });
    expect(S().isPersisted).toBe(true);
    expect(S().isDirty).toBe(false);
  });
});
