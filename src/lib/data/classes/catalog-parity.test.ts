// ============================================================
// REDE DE PARIDADE — catálogo ⊇ fonte legada (pré-cutover)
// ============================================================
//
// O cutover só é seguro se getClassGrants (catálogo) emitir, no mínimo,
// TODAS as habilidades e regras de spellAccess que classGrants (legado,
// CLASS_ABILITIES) emite. O catálogo pode emitir MAIS (skillChoice,
// fixedSkills) — isso é aditivo. Este teste falha se algo do legado sumir.

import { describe, it, expect } from "vitest";
import type { Class } from "../../../types/index";
import { classGrants } from "../../engine/character";
import { resolveGrants } from "../../engine/grants";
import { getClassGrants, CLASS_DEFS } from "./index";

// Mock mínimo: classGrants legado só lê name + proficiencies. Passamos
// proficiencies vazio porque comparamos abilities/spellAccess, não proficiências
// (estas o catálogo assume como fonte da verdade — ver audit-inputs.ts).
function mockClass(name: string): Class {
  return { name, proficiencies: [] } as unknown as Class;
}

const ctx = { level: 1 };

// Chave estável de uma regra de spellAccess (tradições + escolas, ordenadas).
function spellAccessKey(r: { traditions: string[]; schools?: string[] }): string {
  return `${[...r.traditions].sort().join("+")}|${(r.schools ?? []).slice().sort().join(",")}`;
}

describe("catálogo de classes ⊇ fonte legada (abilities + spellAccess)", () => {
  for (const slug of Object.keys(CLASS_DEFS)) {
    const def = CLASS_DEFS[slug];

    it(`${def.name}: catálogo cobre todas as habilidades do legado`, () => {
      const legacy = resolveGrants(classGrants(mockClass(def.name)), ctx);
      const catalog = resolveGrants(getClassGrants(def.name, 1), ctx);
      for (const ability of legacy.abilities) {
        expect(catalog.abilities.has(ability)).toBe(true);
      }
    });

    it(`${def.name}: catálogo cobre todas as regras de spellAccess do legado`, () => {
      const legacy = resolveGrants(classGrants(mockClass(def.name)), ctx);
      const catalog = resolveGrants(getClassGrants(def.name, 1), ctx);
      const catalogKeys = new Set(catalog.spellAccessRules.map(spellAccessKey));
      for (const rule of legacy.spellAccessRules) {
        expect(catalogKeys.has(spellAccessKey(rule))).toBe(true);
      }
    });
  }
});
