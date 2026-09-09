import { describe, it, expect } from "vitest";
import { resolveEntityQuery, parsePriceTO } from "./queryResolver";
import type { QueryCatalogs } from "./queryResolver";
import { SPELLS } from "../constants/spells";

// NOTE: The fixture uses category:"companion" and equipSlot:"companion" which
// are not in ItemCategory / EquipSlot from items.ts (that's Task 2.1).
// We cast to QueryCatalogs here so the resolver's loose ExtendedItemDef type
// accepts these values while keeping the test self-contained.
const items = {
  "Espada Longa": { name: "Espada Longa", category: "weapon", weaponCategory: "marcial", weight: 1, price: "50 TO", equipSlot: "mainHand", description: "" },
  "Adaga":        { name: "Adaga", category: "weapon", weaponCategory: "simples", weight: 0.5, price: "5 TO", equipSlot: "mainHand", description: "" },
  "Cão de Caça":  { name: "Cão de Caça", category: "companion", weight: 0, price: "—", equipSlot: "companion", description: "", tags: ["animal_basico"] },
  "Corda":        { name: "Corda", category: "gear", weight: 1, price: "1 TO", equipSlot: "none", description: "" },
} as unknown as QueryCatalogs["items"];

describe("parsePriceTO", () => {
  it("parseia '50 TO' → 50 e trata '—' como 0", () => {
    expect(parsePriceTO("50 TO")).toBe(50);
    expect(parsePriceTO("—")).toBe(0);
  });
});

describe("resolveEntityQuery (item)", () => {
  const cat: QueryCatalogs = { items };
  it("filtra por category", () => {
    const out = resolveEntityQuery({ entity: "item", category: ["weapon"] }, cat);
    expect(out.map((g) => (g as { itemId: string }).itemId).sort()).toEqual(["Adaga", "Espada Longa"]);
    expect(out.every((g) => g.type === "item")).toBe(true);
  });
  it("filtra por weaponCategory", () => {
    const out = resolveEntityQuery({ entity: "item", category: ["weapon"], weaponCategory: "marcial" }, cat);
    expect(out.map((g) => (g as { itemId: string }).itemId)).toEqual(["Espada Longa"]);
  });
  it("filtra por maxPrice (item sem preço numérico sempre passa)", () => {
    const out = resolveEntityQuery({ entity: "item", maxPrice: 10 }, cat);
    const ids = out.map((g) => (g as { itemId: string }).itemId);
    expect(ids).toContain("Adaga");      // 5 TO
    expect(ids).toContain("Cão de Caça"); // "—" → 0
    expect(ids).not.toContain("Espada Longa"); // 50 TO
  });
  it("filtra por tags", () => {
    const out = resolveEntityQuery({ entity: "item", tags: ["animal_basico"] }, cat);
    expect(out.map((g) => (g as { itemId: string }).itemId)).toEqual(["Cão de Caça"]);
  });
  it("sem filtros retorna todos como grants 'item'", () => {
    expect(resolveEntityQuery({ entity: "item" }, cat)).toHaveLength(4);
  });
});

describe("query de spell", () => {
  it("filtra por círculo e tradição (inclui 'ambas')", () => {
    const out = resolveEntityQuery(
      { entity: "spell", circle: 1, tradition: "arcana" },
      { items: {}, spells: SPELLS }
    );
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((g) => g.type === "spell")).toBe(true);
    const ids = out.map((g) => (g as { spellId: string }).spellId);
    const divinaPura = SPELLS.find((s) => s.tradition === "divina" && s.circle === 1);
    if (divinaPura) expect(ids).not.toContain(divinaPura.id);
  });

  it("propaga castingAttr para cada opção (Tatuagem Mística → Carisma)", () => {
    const out = resolveEntityQuery(
      { entity: "spell", circle: 1, tradition: "arcana", castingAttr: "cha" },
      { items: {}, spells: SPELLS }
    );
    expect(out.length).toBeGreaterThan(0);
    expect(
      out.every((g) => g.type === "spell" && (g as { castingAttr?: string }).castingAttr === "cha")
    ).toBe(true);
  });

  it("nunca oferece magia `grantedOnly` (Raio Arcano é poder de classe)", () => {
    // O Raio Arcano mora no catálogo só para ser concedido pelo poder do
    // Arcanista. Se vazar para a query, todo conjurador arcano passa a poder
    // "aprender" o poder de classe alheio na tela de grimório.
    const out = resolveEntityQuery(
      { entity: "spell", circle: 1 },
      { items: {}, spells: SPELLS }
    );
    const ids = out.map((g) => (g as { spellId: string }).spellId);
    expect(ids).not.toContain("raio-arcano");
    expect(ids.length).toBeGreaterThan(0);
  });

  it("sem castingAttr, as opções não carregam o campo", () => {
    const out = resolveEntityQuery(
      { entity: "spell", circle: 1 },
      { items: {}, spells: SPELLS }
    );
    expect(out.every((g) => !("castingAttr" in g))).toBe(true);
  });
});
