import { describe, it, expect } from "vitest";
import {
  ehDaForja,
  idDoPoderDaForja,
  lerItemDaForja,
  lerPoderDaForja,
  nomeDeItemLivre,
  type LinhaDaForja,
} from "./schemas";

const linha = (payload: unknown, extra: Partial<LinhaDaForja> = {}): LinhaDaForja => ({
  id: "0b6f0c55-1111-4b3a-9d5e-000000000001",
  name: "Pele de Pedra",
  description: "A pele endurece como rocha.",
  payload,
  ...extra,
});

describe("identidade", () => {
  it("poder da Forja ganha prefixo próprio", () => {
    expect(idDoPoderDaForja("abc")).toBe("forja:abc");
    expect(ehDaForja("forja:abc")).toBe(true);
    expect(ehDaForja("esquiva")).toBe(false);
  });
});

describe("lerPoderDaForja", () => {
  it("vira um Power pronto para o motor", () => {
    const { valor, problemas } = lerPoderDaForja(
      linha({ category: "combat", grants: [{ type: "defense", value: 2 }] })
    );
    expect(problemas).toEqual([]);
    expect(valor).toEqual({
      id: "forja:0b6f0c55-1111-4b3a-9d5e-000000000001",
      name: "Pele de Pedra",
      description: "A pele endurece como rocha.",
      category: "combat",
      prerequisites: [],
      grants: [{ type: "defense", value: 2 }],
    });
  });

  it("efeito quebrado cai fora com caminho; os bons ficam", () => {
    const { valor, problemas } = lerPoderDaForja(
      linha({
        category: "combat",
        grants: [
          { type: "defense", value: 2 },
          { type: "skillBonus", skill: "Luta", value: "muito" },
          { type: "pv", value: 5 },
        ],
      })
    );
    expect(valor?.grants).toEqual([{ type: "defense", value: 2 }, { type: "pv", value: 5 }]);
    expect(problemas).toHaveLength(1);
    expect(problemas[0]).toMatch(/^efeitos: grants\[1\]/);
  });

  it("sobrevive a JSON — é o caminho real, do banco", () => {
    const cru = JSON.parse(JSON.stringify({
      category: "destiny",
      activation: "active",
      prerequisites: [{ type: "attribute", attr: "con", min: 2 }],
      grants: [{ type: "conditional", when: { levelAtLeast: 5 }, grants: [{ type: "defense", value: 1 }] }],
    }));
    const { valor, problemas } = lerPoderDaForja(linha(cru));
    expect(problemas).toEqual([]);
    expect(valor?.activation).toBe("active");
    expect(valor?.prerequisites).toEqual([{ type: "attribute", attr: "con", min: 2 }]);
  });

  it("categoria fora do editor (classe) é recusada", () => {
    const { valor, problemas } = lerPoderDaForja(linha({ category: "class", grants: [] }));
    expect(valor).toBeNull();
    expect(problemas.join()).toMatch(/category/);
  });

  it("nome vazio ou longo demais é recusado", () => {
    expect(lerPoderDaForja(linha({ category: "combat" }, { name: "   " })).valor).toBeNull();
    expect(lerPoderDaForja(linha({ category: "combat" }, { name: "x".repeat(81) })).valor).toBeNull();
  });

  it("payload que não é objeto não derruba ninguém", () => {
    for (const lixo of [null, 42, "poder", [], undefined]) {
      const r = lerPoderDaForja(linha(lixo));
      expect(r.valor).toBeNull();
      expect(r.problemas.length).toBeGreaterThan(0);
    }
  });

  it("efeitos demais é recusado inteiro — é o limite do editor, não um descarte", () => {
    const grants = Array.from({ length: 31 }, () => ({ type: "defense", value: 1 }));
    expect(lerPoderDaForja(linha({ category: "combat", grants })).valor).toBeNull();
  });
});

describe("lerItemDaForja", () => {
  const espada = {
    category: "weapon",
    equipSlot: "mainHand",
    weight: 1.5,
    price: "300 T$",
    damage: "1d8 cort",
    critMargin: 19,
    weaponCategory: "marcial",
    traits: ["versatil", "inventada"],
    grants: [{ type: "attackBonus", source: { flat: 1 }, weaponNames: ["Lâmina do Vento"] }],
  };

  it("vira um CreationItemDef, com característica desconhecida descartada", () => {
    const { valor, problemas } = lerItemDaForja(linha(espada, { name: "Lâmina do Vento" }));
    expect(valor).toMatchObject({
      name: "Lâmina do Vento",
      category: "weapon",
      equipSlot: "mainHand",
      damage: "1d8 cort",
      traits: ["versatil"],
    });
    expect(valor?.grants).toHaveLength(1);
    expect(problemas).toEqual(['característica desconhecida: "inventada"']);
  });

  it("nome do catálogo do livro é problema, mesmo com outra acentuação", () => {
    expect(nomeDeItemLivre("Adaga")).toBe(false);
    expect(nomeDeItemLivre("  adaga ")).toBe(false);
    expect(nomeDeItemLivre("Lâmina do Vento")).toBe(true);
    const { problemas } = lerItemDaForja(linha(espada, { name: "adaga" }));
    expect(problemas.join()).toMatch(/já existe no catálogo/);
  });

  it("slot e categoria são obrigatórios", () => {
    expect(lerItemDaForja(linha({ category: "weapon" }, { name: "X" })).valor).toBeNull();
    expect(lerItemDaForja(linha({ equipSlot: "mainHand" }, { name: "X" })).valor).toBeNull();
  });

  it("companheiro/montaria ficam fora da fase 1", () => {
    expect(lerItemDaForja(linha({ category: "mount", equipSlot: "none" }, { name: "X" })).valor).toBeNull();
  });
});
