import { describe, it, expect } from "vitest";
import { DIVINDADES, DOMAIN_COLORS } from "./index";
import { GRANTED_POWER_BY_ID } from "../grantedPowers";

describe("panteão — forma", () => {
  it("os 20 deuses do livro básico estão cadastrados", () => {
    expect(DIVINDADES.length).toBe(20);
  });

  it("ids únicos", () => {
    const ids = DIVINDADES.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const god of DIVINDADES) {
    it(`${god.nome}: todo poderesConcedidos resolve no catálogo`, () => {
      for (const pid of god.poderesConcedidos) {
        expect(GRANTED_POWER_BY_ID[pid], `${god.nome} → ${pid} órfão`).toBeDefined();
      }
    });

    it(`${god.nome}: domainTheme tem cor registrada`, () => {
      expect(DOMAIN_COLORS[god.domainTheme]).toBeDefined();
    });
  }
});
