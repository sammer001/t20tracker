import { describe, it, expect } from "vitest";
import type { Grant } from "../../types/grants";
import { SPELLS_BY_ID } from "./spells";
import { ABILITY_DEFS } from "../data/abilities";
import { ALL_POWERS } from "../data/powers";
import { GRANTED_POWERS } from "../data/grantedPowers";
import { ORIGINS } from "./origins";
import { RACE_GRANTS } from "./raceGrants";

// Percorre um Grant[] recursivamente (choice/conditional/grantBundle aninham
// outros grants) coletando todo spellId referenciado por um grant `spell`.
function collectSpellIds(grants: Grant[], out: string[] = []): string[] {
  for (const g of grants) {
    if (g.type === "spell" && g.spellId) out.push(g.spellId);
    else if (g.type === "choice") collectSpellIds(g.options, out);
    else if (g.type === "conditional") collectSpellIds(g.grants, out);
    else if (g.type === "grantBundle") collectSpellIds(g.grants, out);
  }
  return out;
}

describe("todo grant `spell` referencia um spellId existente no catálogo", () => {
  const sources: Record<string, Grant[]> = {
    ...Object.fromEntries(Object.values(ABILITY_DEFS).map((a) => [`ability:${a.id}`, a.grants ?? []])),
    ...Object.fromEntries(ALL_POWERS.map((p) => [`power:${p.id}`, p.grants])),
    ...Object.fromEntries(GRANTED_POWERS.map((p) => [`grantedPower:${p.id}`, p.grants])),
    ...Object.fromEntries(ORIGINS.map((o) => [`origin:${o.id}`, o.grants ?? []])),
    ...Object.fromEntries(Object.entries(RACE_GRANTS).map(([race, grants]) => [`race:${race}`, grants])),
  };

  for (const [label, grants] of Object.entries(sources)) {
    const spellIds = collectSpellIds(grants ?? []);
    if (spellIds.length === 0) continue;
    it(`${label}: spellId válido`, () => {
      for (const id of spellIds) {
        expect(SPELLS_BY_ID[id], `${label} referencia spellId "${id}" inexistente`).toBeDefined();
      }
    });
  }
});
