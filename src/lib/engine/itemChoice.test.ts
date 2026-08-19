import { describe, it, expect } from "vitest";
import { resolveItemChoice } from "./itemChoice";
import { CREATION_ITEMS } from "../constants/items";
import { ORIGINS } from "../constants/origins";
import type { Grant } from "../../types/grants";

function collectItemChoices(grants: Grant[], out: Extract<Grant, { type: "itemChoice" }>[] = []) {
  for (const g of grants) {
    if (g.type === "itemChoice") out.push(g);
    else if (g.type === "choice") collectItemChoices(g.options, out);
  }
  return out;
}

describe("resolveItemChoice", () => {
  it("filtra por itemCategory + weaponCategory + weaponRange (Capanga)", () => {
    const result = resolveItemChoice(
      { itemCategory: ["weapon"], weaponCategory: "simples", weaponRange: "melee" },
      CREATION_ITEMS
    );
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((it) => it.category === "weapon" && it.weaponCategory === "simples")).toBe(true);
    expect(result.some((it) => it.name === "Adaga")).toBe(true);
    expect(result.some((it) => it.name === "Arco Curto")).toBe(false); // à distância
  });

  it("aceita weaponCategory como array (Gladiador: marcial ou exótica)", () => {
    const result = resolveItemChoice(
      { itemCategory: ["weapon"], weaponCategory: ["marcial", "exotica"] },
      CREATION_ITEMS
    );
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((it) => it.weaponCategory === "marcial" || it.weaponCategory === "exotica")).toBe(true);
  });

  it("filtra por tags (Trabalhador: mesma base de Maça/Lança)", () => {
    const result = resolveItemChoice({ tags: ["ferramenta-pesada"] }, CREATION_ITEMS);
    expect(result.map((it) => it.name).sort()).toEqual(["Lança", "Maça"]);
  });

  it("filtro que não bate com nada resolve para lista vazia", () => {
    const result = resolveItemChoice({ itemCategory: ["weapon"], quality: "masterwork" }, CREATION_ITEMS);
    expect(result).toEqual([]);
  });
});

describe("nenhum itemChoice de origem resolve para lista vazia", () => {
  for (const origin of ORIGINS) {
    const choices = collectItemChoices(origin.grants ?? []);
    for (const g of choices) {
      it(`${origin.id}: ${g.choiceId} tem pelo menos 1 opção`, () => {
        const options = resolveItemChoice(g.filter, CREATION_ITEMS);
        expect(options.length, `${g.choiceId} (${g.label}) resolveu vazio`).toBeGreaterThan(0);
      });
    }
  }
});
