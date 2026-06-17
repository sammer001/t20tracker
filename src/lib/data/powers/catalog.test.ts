import { describe, it, expect } from "vitest";
import { POWER_BY_ID, ALL_POWERS } from "./index";
import { ORIGIN_POWERS } from "./origin";

describe("catálogo de poderes — forma", () => {
  it("ids canônicos esperados existem", () => {
    for (const id of ["sortudo", "vontade-de-ferro", "combate-defensivo", "membro-da-igreja", "agua-no-feijao"]) {
      expect(POWER_BY_ID[id], `faltou ${id}`).toBeDefined();
    }
  });

  it("todo poder de origin.ts é category 'granted'", () => {
    for (const p of ORIGIN_POWERS) {
      expect(p.category, `${p.id} deveria ser granted`).toBe("granted");
    }
  });

  it("não há id duplicado entre general e origin", () => {
    const ids = ALL_POWERS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
