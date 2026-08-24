// ============================================================
// TESTES — "ou um poder de categoria X à escolha" dentro do bloco de 2
// benefícios (não uma 3ª escolha separada)
// ============================================================
// T20: "Você escolhe dois benefícios da lista — duas perícias, dois
// poderes ou uma perícia e um poder." Guarda/Soldado/Capanga/Assistente de
// Laboratório/Gladiador tinham "um poder de combate/Tormenta à escolha"
// modelado como um choice `pick:1` SEPARADO do `:beneficios` `pick:2` —
// isso dava 3 escolhas no total, não 2. O fix junta a query no mesmo
// choice; estes testes travam essa contagem.

import { describe, it, expect } from "vitest";
import { ORIGINS } from "./origins";
import { CREATION_ITEMS } from "./items";
import { SKILL_BY_NAME } from "./skills";
import { originGrants } from "../engine/character";
import { resolveGrants } from "../engine/grants";
import { ALL_POWERS } from "../data/powers";
import type { PendingChoice } from "../../types/grants";

function pendingFor(originId: string): PendingChoice[] {
  const origin = ORIGINS.find((o) => o.id === originId)!;
  const r = resolveGrants(originGrants(origin), {
    level: 1,
    resolvedChoices: {},
    itemCatalog: CREATION_ITEMS,
    powerCatalog: ALL_POWERS,
    skills: SKILL_BY_NAME,
  });
  return r.pendingChoices;
}

const ORIGINS_WITH_CATEGORY_POWER: { id: string; category: string }[] = [
  { id: "assistente-de-laboratorio", category: "tormenta" },
  { id: "capanga", category: "combat" },
  { id: "gladiador", category: "combat" },
  { id: "guarda", category: "combat" },
  { id: "soldado", category: "combat" },
];

describe("poder de categoria à escolha entra no bloco de 2 benefícios, não é 3ª escolha", () => {
  for (const { id, category } of ORIGINS_WITH_CATEGORY_POWER) {
    it(`${id}: :beneficios tem pick 2 (perícias/poderes fixos + poder de ${category})`, () => {
      const pending = pendingFor(id);
      const beneficios = pending.find((p) => p.choiceId === `${id}:beneficios`);
      expect(beneficios, `${id}:beneficios não apareceu em pendingChoices`).toBeDefined();
      expect(beneficios!.pick).toBe(2);

      // Continua tendo as opções fixas (perícia/poder nomeado)...
      expect(beneficios!.options.some((o) => o.type === "skill" || o.type === "ability")).toBe(true);
      // ...E a query de poder de categoria some no MESMO pool.
      expect(beneficios!.query).toEqual({ entity: "power", category: [category] });
    });

    it(`${id}: não existe mais um choiceId :poder-* separado`, () => {
      const pending = pendingFor(id);
      const separado = pending.find((p) => p.choiceId.includes("poder-combate") || p.choiceId.includes("poder-tormenta"));
      expect(separado).toBeUndefined();
    });
  }
});
