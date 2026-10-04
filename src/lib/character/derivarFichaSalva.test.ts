import { describe, it, expect } from "vitest";
import { characterFromDbRow, type DbCharacterRow } from "./fromDb";
import { derivarFichaSalva } from "./derivarFichaSalva";
import { catalogoDePoderes } from "../engine/character";
import { ALL_POWERS } from "../data/powers";

// ─── O caso que gerou o bug do espelho ─────────────────────────
// Nerthana, Arcanista élfica de CON 13 e INT 15, nível 1. A sala mostrava
// 7/7 PV e 0/0 PM; a ficha aberta mostrava 8 e 10.
//
// O 7 saiu de uma fórmula que existia só na rota de criação — dado de vida
// (d6 → 6) + modificador da CON base (13 → +1) —, que não é a regra: o PV
// inicial é o da CLASSE (Arcanista = 8) e o modificador é o FINAL, depois do
// bônus racial (Elfo tem CON −1, então 13 vira +1 −1 = 0).
//
// Este teste fixa o número do MOTOR, que é o único que vale. Se alguém
// reintroduzir uma conta paralela em qualquer rota, ele quebra aqui.
const raca = {
  id: "r-elfo", name: "Elfo", description: "", size: "Médio",
  creatureType: "Humanoide", supplementSource: "Livro Básico",
  strBonus: 0, dexBonus: 1, conBonus: -1, intBonus: 2, wisBonus: 0, chaBonus: 0,
  flexibleAttrCount: 0, restrictedAttrs: [], specialAbilities: [],
};

const arcanista = {
  id: "c-arcanista", name: "Arcanista", description: "", hitDie: "d6",
  primaryAttribute: "int",
  initialHp: 8, hpPerLevel: 2, initialMana: 6, manaPerLevel: 6,
  fixedSkills: ["Misticismo", "Vontade"], classSkills: [], flexibleSkillChoices: 2,
  initialEquipment: [], supplementSource: "Livro Básico",
};

function fichaDaNerthana(): DbCharacterRow {
  return {
    id: "af5d6846", userId: "u1", name: "nerthana", level: 1,
    baseStr: 11, baseDex: 12, baseCon: 13, baseInt: 15, baseWis: 11, baseCha: 16,
    currentHp: 7, maxHp: 7, currentPm: 0, maxPm: 0,
    race: raca,
    god: null,
    classes: [{ id: "cc1", classLevel: 1, class: arcanista }],
    inventory: [],
  } as unknown as DbCharacterRow;
}

const creationState = {
  origin: "artesao",
  devotion: null,
  knownSpells: [],
  mainHandGrip: "1H",
  equippedItems: {},
  bonusSpellsLimit: 0,
  creationInventory: [{ name: "Adaga", granted: true, instanceId: "kit-Adaga-3" }],
  classAbilitiesChoices: {},
};

// `derivarFichaSalva` devolve null quando a ficha não dá pra derivar (sem
// classe, por exemplo). Nestes testes isso é falha de setup, não um caso a
// exercitar — então falha aqui, dizendo o que houve, em vez de estourar um
// TypeError três linhas adiante.
function derivarOuFalhar(...args: Parameters<typeof derivarFichaSalva>) {
  const derivado = derivarFichaSalva(...args);
  if (!derivado) throw new Error("derivarFichaSalva devolveu null: a ficha de teste não deriva");
  return derivado;
}

describe("derivarFichaSalva — vitais da ficha salva", () => {
  it("PV é o da classe mais a CON DEPOIS do bônus racial (8, não 7)", () => {
    const derivado = derivarOuFalhar(characterFromDbRow(fichaDaNerthana()), {}, creationState);
    // 8 (Arcanista) + 0 (CON 13 → +1, Elfo −1) = 8.
    // A fórmula que gravou 7 fazia 6 (d6) + 1 (CON base, sem a raça).
    expect(derivado.maxPv).toBe(8);
  });

  it("PM é o PM por nível da classe mais o atributo-chave final (10, não 0)", () => {
    const derivado = derivarOuFalhar(characterFromDbRow(fichaDaNerthana()), {}, creationState);
    // 6 (Arcanista, nível 1) + 4 (INT 15 → +2, Elfo +2) = 10.
    // O 0 do banco era o default da coluna, que nasceu sem backfill.
    expect(derivado.maxPm).toBe(10);
  });

  it("não confia no que está gravado: o espelho velho não altera o resultado", () => {
    const comEspelhoErrado = fichaDaNerthana();
    comEspelhoErrado.maxHp = 999;
    (comEspelhoErrado as { maxPm: number }).maxPm = 999;
    const derivado = derivarOuFalhar(characterFromDbRow(comEspelhoErrado), {}, creationState);
    expect([derivado.maxPv, derivado.maxPm]).toEqual([8, 10]);
  });
});

// ─── Poder da Forja na ficha salva ─────────────────────────────
// A cópia guardada no creationState é o catálogo desses poderes: sem ela o
// `{ ability: "forja:…" }` dos extras não teria de onde tirar os efeitos. E a
// rota da iniciativa e o espelho de vitais derivam por aqui — um poder da
// Forja que mexe em PV tem que valer no servidor também.
describe("derivarFichaSalva — poder da Forja", () => {
  const id = "forja:0b6f0c55-1111-4b3a-9d5e-000000000001";
  const comForja = {
    ...creationState,
    extraPowers: [id],
    poderesDaForja: {
      [id]: {
        version: 1,
        def: {
          id, name: "Pele de Pedra", description: "", category: "combat", prerequisites: [],
          grants: [{ type: "pv", value: 5 }, { type: "defense", value: 2 }],
        },
      },
    },
  };

  it("os efeitos da cópia valem (PV e Defesa)", () => {
    const sem = derivarOuFalhar(characterFromDbRow(fichaDaNerthana()), {}, creationState);
    const com = derivarOuFalhar(characterFromDbRow(fichaDaNerthana()), {}, comForja);
    expect(com.maxPv - sem.maxPv).toBe(5);
    expect(com.defense - sem.defense).toBe(2);
  });

  it("o detalhamento da Defesa mostra o nome do poder, não o id", () => {
    const com = derivarOuFalhar(characterFromDbRow(fichaDaNerthana()), {}, comForja);
    const labels = com.defenseParts.map((p) => p.label);
    expect(labels).toContain("Pele de Pedra");
    expect(labels.join()).not.toMatch(/forja:/);
  });

  it("id da Forja sem cópia não faz nada (e não quebra)", () => {
    const sem = derivarOuFalhar(characterFromDbRow(fichaDaNerthana()), {}, creationState);
    const orfao = derivarOuFalhar(characterFromDbRow(fichaDaNerthana()), {}, { ...creationState, extraPowers: [id] });
    expect(orfao.maxPv).toBe(sem.maxPv);
  });
});

describe("catalogoDePoderes — identidade estável", () => {
  it("sem Forja é o próprio catálogo do livro", () => {
    expect(catalogoDePoderes(undefined)).toBe(ALL_POWERS);
    expect(catalogoDePoderes({})).toBe(ALL_POWERS);
  });

  it("as mesmas cópias devolvem o MESMO array — é o que mantém o cache do motor", () => {
    const copias = {
      "forja:a": { version: 1, def: { id: "forja:a", name: "A", description: "", category: "combat" as const, prerequisites: [], grants: [] } },
    };
    const primeiro = catalogoDePoderes(copias);
    expect(catalogoDePoderes(copias)).toBe(primeiro);
    expect(primeiro).toHaveLength(ALL_POWERS.length + 1);
    // Objeto novo (a store trocou a fatia) → catálogo novo.
    expect(catalogoDePoderes({ ...copias })).not.toBe(primeiro);
  });
});
