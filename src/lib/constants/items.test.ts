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
import { TRAIT_BY_ID } from "./itemTraits";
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

// ============================================================
// Expansão "Novos Equipamentos" (armas + armaduras/escudos)
// ============================================================
// O catálogo é lido por nome em vários lugares (kit inicial, itemChoice das
// origens, paper doll). Um item novo com trait inventada ou sem espaços entra
// calado e só aparece como bônus que não acontece — daí os invariantes.

describe("itens da expansão Novos Equipamentos", () => {
  const ARMAS = [
    "Bastão Lúdico", "Besta de Mão", "Adaga Oposta", "Agulha de Ahlen", "Cinquedea",
    "Dirk", "Martelo Leve", "Espada Larga", "Espadim", "Maça-Estrela", "Serrilheira",
    "Bico de Corvo", "Desmontador", "Espada de Execução", "Lança de Justa", "Malho",
    "Martelo Longo", "Tan-Korak", "Tai-Tai", "Arco Montado", "Besta Dupla", "Kimbata",
    "Clava-Grão", "Espada Canora", "Espada-Gadanho", "Khopesh", "Lança de Falange",
    "Machado de Haste", "Rapieira", "Marrão", "Montante Cinético", "Boleadeira",
    "Chakram", "Arco de Guerra", "Balestra", "Besta de Repetição", "Garrucha",
    "Canhão Portátil", "Sifão Cáustico",
  ];
  const PROTECOES = [
    "Armadura Sensual", "Armadura de Folhas", "Armadura de Engenhoqueiro Goblin",
    "Cota de Moedas", "Colete Fora da Lei", "Brigantina", "Armadura de Chumbo",
    "Armadura de Justa", "Armadura de Hussardo Alado", "Armadura de Pedra",
    "Broquel", "Escudo de Vime", "Escudo Torre", "Sagna",
  ];
  const MUNICOES = [
    "Bola de Ferro", "Flechas Assobiadoras", "Flechas de Caça", "Flechas Pesadas",
    "Virotes Pesados",
  ];

  it("toda arma nova tem categoria de proficiência, grupo e espaços", () => {
    for (const n of ARMAS) {
      const def = CREATION_ITEMS[n];
      expect(def, n).toBeDefined();
      expect(def.category, n).toBe("weapon");
      expect(def.weaponCategory, n).toBeDefined();
      expect(def.groups?.length, n).toBeGreaterThan(0);
      expect(def.spaces, n).toBeGreaterThan(0);
      expect(def.price, n).toMatch(/^\d+(\.\d+)? TO$/);
    }
  });

  it("o desmontador é a única arma nova sem dado de dano (o livro não dá)", () => {
    const semDano = ARMAS.filter((n) => !CREATION_ITEMS[n].damage);
    expect(semDano).toEqual(["Desmontador"]);
  });

  it("toda armadura/escudo novo declara categoria, bônus e penalidade", () => {
    for (const n of PROTECOES) {
      const def = CREATION_ITEMS[n];
      expect(def, n).toBeDefined();
      expect(["armor", "shield"], n).toContain(def.category);
      expect(def.armorCategory, n).toBeDefined();
      expect(def.defenseBonus, n).toBeGreaterThanOrEqual(0);
      expect(def.armorPenalty, n).toBeGreaterThanOrEqual(0);
      expect(def.equipSlot, n).toBe(def.category === "shield" ? "offHand" : "body");
    }
  });

  it("munições novas ficam na mochila, com preço e espaços", () => {
    for (const n of MUNICOES) {
      const def = CREATION_ITEMS[n];
      expect(def, n).toBeDefined();
      expect(def.equipSlot, n).toBe("none");
      expect(def.spaces, n).toBeGreaterThan(0);
    }
  });

  it("nenhum item do catálogo usa trait fora do dicionário", () => {
    const orfas = Object.values(CREATION_ITEMS)
      .flatMap((def) => (def.traits ?? []).map((t) => [def.name, t] as const))
      .filter(([, t]) => !TRAIT_BY_ID[t]);
    expect(orfas).toEqual([]);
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
