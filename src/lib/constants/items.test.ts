// ============================================================
// TESTES — resolvedor de nome livre → item de inventário
// ============================================================
// Invariante central: toCreationItem NUNCA descarta um nome. Antes dela, os
// grantedItems das origens passavam por CREATION_ITEMS[nome] e 46 dos 59
// sumiam calados.

import { describe, it, expect } from "vitest";
import {
  CREATION_ITEMS,
  toCreationItem,
  itemDisplayName,
  itemDisplayDescription,
  isReskinned,
} from "./items";
import { ORIGINS } from "./origins";

describe("toCreationItem", () => {
  it("resolve chave direta do catálogo", () => {
    const it_ = toCreationItem("Mochila", "a");
    expect(it_.name).toBe("Mochila");
    expect(it_.weight).toBe(CREATION_ITEMS["Mochila"].weight);
    expect(it_.granted).toBe(true);
  });

  it("resolve por alias de nome", () => {
    expect(toCreationItem("Kit de Ladrão", "a").name).toBe("Ferramentas de Ladrão");
  });

  it("ignora o artigo que a origem escreve", () => {
    expect(toCreationItem("Uma Carroça", "a").name).toBe("Carroça");
  });

  it("nome desconhecido vira item avulso em vez de sumir", () => {
    const it_ = toCreationItem("Uma Caneca e um Pano Sujo", "a");
    expect(it_.name).toBe("Uma Caneca e um Pano Sujo");
    expect(it_.weight).toBe(0);
    expect(it_.equipSlot).toBe("none");
    expect(it_.completeness).toBe("partial");
  });

  it("todo grantedItem de toda origem produz um item", () => {
    const all = ORIGINS.flatMap((o) =>
      o.grantedItems.map((n, i) => toCreationItem(n, `${o.id}-${i}`))
    );
    expect(all).toHaveLength(ORIGINS.reduce((n, o) => n + o.grantedItems.length, 0));
    expect(all.every((i) => i.name && i.instanceId)).toBe(true);
  });
});

describe("itens de origem cadastrados", () => {
  const NOVOS = [
    "Traje de Sacerdote", "Traje Típico", "Uniforme Militar", "Insígnia Militar",
    "Avental", "Panela", "Joia de Família", "Baralho", "Três Bolas Coloridas",
    "Kit de Fogo", "Bússola",
  ];

  it("todos existem no catálogo com peso e preço", () => {
    for (const n of NOVOS) {
      const def = CREATION_ITEMS[n];
      expect(def, n).toBeDefined();
      expect(def.price, n).not.toBe("—");
    }
  });

  it("os nomes em prosa das origens chegam neles", () => {
    expect(toCreationItem("Uma Panela", "a").name).toBe("Panela");
    expect(toCreationItem("Um Avental", "a").name).toBe("Avental");
    expect(toCreationItem("Um uniforme militar", "a").name).toBe("Uniforme Militar");
    expect(toCreationItem("Uma insígnia de seu exército", "a").name).toBe("Insígnia Militar");
  });
});

// ─── Reskin: fallback de exibição ────────────────────────────
describe("itemDisplayName / itemDisplayDescription", () => {
  const base = { name: "Adaga", description: "Lâmina curta." };

  it("sem custom, usa o catálogo", () => {
    expect(itemDisplayName(base)).toBe("Adaga");
    expect(itemDisplayDescription(base)).toBe("Lâmina curta.");
    expect(isReskinned(base)).toBe(false);
  });

  it("com custom, o custom vence — e um campo não arrasta o outro", () => {
    const item = { ...base, customName: "Presa da Víbora" };
    expect(itemDisplayName(item)).toBe("Presa da Víbora");
    // descrição segue do catálogo: customizar o nome não apaga o resto
    expect(itemDisplayDescription(item)).toBe("Lâmina curta.");
    expect(isReskinned(item)).toBe(true);
  });

  it("string vazia ou só espaço cai pro original (não some da ficha)", () => {
    expect(itemDisplayName({ ...base, customName: "" })).toBe("Adaga");
    expect(itemDisplayName({ ...base, customName: "   " })).toBe("Adaga");
    expect(itemDisplayDescription({ ...base, customDescription: "  " })).toBe("Lâmina curta.");
    expect(isReskinned({ ...base, customName: "  " })).toBe(false);
  });

  it("item sem descrição no catálogo devolve string vazia, não undefined", () => {
    expect(itemDisplayDescription({ name: "Coisa" })).toBe("");
  });

  it("trima o custom na exibição", () => {
    expect(itemDisplayName({ ...base, customName: "  Presa da Víbora  " })).toBe("Presa da Víbora");
  });
});
