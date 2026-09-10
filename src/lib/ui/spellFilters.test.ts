// src/lib/ui/spellFilters.test.ts
import { describe, it, expect } from "vitest";
import { matchesTradition, traditionFilterIsUseful } from "./spellFilters";
import { SPELLS } from "../constants/spells";

const arcana = { tradition: "arcana" } as const;
const divina = { tradition: "divina" } as const;
const ambas = { tradition: "ambas" } as const;

describe("matchesTradition", () => {
  it("'todas' não esconde nada", () => {
    for (const s of [arcana, divina, ambas]) {
      expect(matchesTradition(s, "todas")).toBe(true);
    }
  });

  it("separa arcana de divina", () => {
    expect(matchesTradition(arcana, "arcana")).toBe(true);
    expect(matchesTradition(arcana, "divina")).toBe(false);
    expect(matchesTradition(divina, "divina")).toBe(true);
    expect(matchesTradition(divina, "arcana")).toBe(false);
  });

  it("magia de tradição 'ambas' entra nos DOIS filtros", () => {
    // Ela consta das duas listas do livro: escondê-la ao filtrar por uma
    // tradição esconderia magia que o personagem pode lançar.
    expect(matchesTradition(ambas, "arcana")).toBe(true);
    expect(matchesTradition(ambas, "divina")).toBe(true);
  });

  it("nenhuma magia do catálogo some com os três filtros somados", () => {
    for (const s of SPELLS) {
      const visivelEmAlgum =
        matchesTradition(s, "arcana") || matchesTradition(s, "divina");
      expect(visivelEmAlgum).toBe(true);
    }
  });
});

describe("traditionFilterIsUseful", () => {
  it("some quando a lista é de uma tradição só (Clérigo, Arcanista)", () => {
    expect(traditionFilterIsUseful([divina, divina, ambas])).toBe(false);
    expect(traditionFilterIsUseful([arcana, ambas])).toBe(false);
  });

  it("aparece quando as duas convivem na mesma lista (Druida)", () => {
    expect(traditionFilterIsUseful([arcana, divina])).toBe(true);
  });

  it("lista vazia não pede filtro", () => {
    expect(traditionFilterIsUseful([])).toBe(false);
  });

  it("só 'ambas' também não pede filtro — não há o que separar", () => {
    expect(traditionFilterIsUseful([ambas, ambas])).toBe(false);
  });
});
