// src/lib/ui/choiceSearch.test.ts
import { describe, it, expect } from "vitest";
import { normalizeText, filterItems } from "./choiceSearch";

const items = [
  { id: "a", title: "Acólito", subtitle: "Cresceu num templo" },
  { id: "b", title: "Batedor", subtitle: "Vivia nas matas" },
  { id: "c", title: "Camponês", subtitle: "Trabalhou a terra" },
];

describe("normalizeText", () => {
  it("remove acentos e baixa a caixa", () => {
    expect(normalizeText("Acólito")).toBe("acolito");
    expect(normalizeText("CAMPONÊS")).toBe("campones");
  });
});

describe("filterItems", () => {
  it("query vazia devolve tudo", () => {
    expect(filterItems(items, "")).toHaveLength(3);
  });
  it("casa por título sem acento/caixa", () => {
    expect(filterItems(items, "acol").map((i) => i.id)).toEqual(["a"]);
  });
  it("casa também pelo subtítulo", () => {
    expect(filterItems(items, "matas").map((i) => i.id)).toEqual(["b"]);
  });
});
