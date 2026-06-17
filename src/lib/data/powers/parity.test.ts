import { describe, it, expect } from "vitest";
import { ORIGINS } from "../../constants/origins";
import { POWER_BY_ID } from "./index";

describe("paridade origem → catálogo de poderes", () => {
  for (const origin of ORIGINS) {
    it(`${origin.id}: todo abilityId referenciado existe no catálogo`, () => {
      for (const g of origin.grants ?? []) {
        if (g.type !== "choice") continue;
        for (const opt of g.options) {
          if (opt.type === "ability") {
            expect(POWER_BY_ID[opt.abilityId], `${origin.id} → ${opt.abilityId} órfão`).toBeDefined();
          }
        }
      }
    });
  }
});
