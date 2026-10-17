import { describe, it, expect } from "vitest";
import { raceCard, classCard, allClassCards, porLivro } from "./catalogCards";
import { CLASS_DEFS } from "../data/classes";
import type { RaceOption } from "../../components/character-sheet/CharacterSheet";

function makeRace(overrides: Partial<RaceOption> = {}): RaceOption {
  return {
    id: "test", name: "Teste", description: "desc",
    strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 0,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: "Livro Básico",
    ...overrides,
  };
}

describe("catalogCards — raça → card", () => {
  it("bônus fixos viram chips com rótulo T20 e sinal", () => {
    const card = raceCard(makeRace({ conBonus: 2, wisBonus: 1, dexBonus: -1 }));
    expect(card.chips).toContain("CON +2");
    expect(card.chips).toContain("SAB +1");
    expect(card.chips).toContain("DES −1");
  });

  it("bônus zero não vira chip", () => {
    const card = raceCard(makeRace({ strBonus: 0 }));
    expect(card.chips.some((c) => c.startsWith("FOR"))).toBe(false);
  });

  it("bônus flexível sem restrição vira texto de escolha", () => {
    const card = raceCard(makeRace({ flexibleAttrCount: 3 }));
    expect(card.chips).toContain("+1 em 3 atributos à escolha");
  });

  it("bônus flexível com restrição inclui 'exceto'", () => {
    const card = raceCard(makeRace({ flexibleAttrCount: 1, restrictedAttrs: ["cha"] }));
    expect(card.chips.some((c) => c.includes("exceto CAR"))).toBe(true);
  });
});

describe("catalogCards — classe → card", () => {
  it("PV/PM e perícias derivados do ClassDef", () => {
    const card = classCard(CLASS_DEFS.guerreiro);
    expect(card.name).toBe("Guerreiro");
    expect(card.stats).toContain("20 PV");
    expect(card.stats).toContain("3 PM/nível");
    expect(card.skills).toContain("Fortitude");
  });

  it("description TODO vira placeholder amigável", () => {
    const card = classCard({ ...CLASS_DEFS.guerreiro, description: "TODO" });
    expect(card.description).toBe("Descrição em breve — consulte o Livro Básico.");
  });

  it("allClassCards retorna uma entrada por classe registrada", () => {
    expect(allClassCards().length).toBe(Object.values(CLASS_DEFS).length);
  });
});

describe("catalogCards — agrupar por livro", () => {
  it("separa o Livro Básico dos suplementos, Livro Básico primeiro", () => {
    const grupos = porLivro(allClassCards());
    expect(grupos[0].livro).toBe("Livro Básico");
    expect(grupos[0].cards).toHaveLength(14);
    const total = grupos.reduce((n, g) => n + g.cards.length, 0);
    expect(total).toBe(Object.values(CLASS_DEFS).length);
  });
});
