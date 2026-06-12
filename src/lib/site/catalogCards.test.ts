import { describe, it, expect } from "vitest";
import { raceCard, classCard, allRaceCards, allClassCards } from "./catalogCards";
import { FALLBACK_RACES } from "../data/fallbackCatalog";
import { CLASS_DEFS } from "../data/classes";

describe("catalogCards — raça → card", () => {
  it("bônus fixos viram chips com rótulo T20 e sinal", () => {
    const anao = FALLBACK_RACES.find((r) => r.name === "Anão")!;
    const card = raceCard(anao);
    expect(card.name).toBe("Anão");
    expect(card.chips).toContain("CON +2");
    expect(card.chips).toContain("SAB +1");
    expect(card.chips).toContain("CAR −1");
  });
  it("bônus flexível vira texto de escolha (com exceções)", () => {
    const humano = FALLBACK_RACES.find((r) => r.name === "Humano")!;
    expect(raceCard(humano).chips).toContain("+1 em 3 atributos à escolha");
    const lefou = FALLBACK_RACES.find((r) => r.name === "Lefou")!;
    expect(raceCard(lefou).chips.some((c) => c.includes("exceto CAR"))).toBe(true);
  });
  it("todas as raças do catálogo viram cards", () => {
    expect(allRaceCards().length).toBe(FALLBACK_RACES.length);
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
  it("as classes registradas viram cards", () => {
    expect(allClassCards().length).toBe(Object.values(CLASS_DEFS).length);
  });
});
