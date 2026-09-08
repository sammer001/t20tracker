// ============================================================
// TESTES — proficiências: ClassDef × CLASS_PROFICIENCIES
// ============================================================
//
// O catálogo de proficiências existe em dois lugares: ClassDef.proficiencyIds
// (que vira grant no pipeline) e CLASS_PROFICIENCIES (que a ficha lê para
// exibir). Eles divergiam em 15 das 29 classes — sempre do mesmo jeito: o
// ClassDef esquecia o piso universal.
//
// Porque "Proficiências: Nenhuma" não quer dizer lista vazia. O livro explica
// isso na linha do Arcanista: "Nenhuma (apenas armas simples e armaduras leves
// que todos possuem)". Armas simples e armadura leve são o piso de QUALQUER
// personagem; a linha da classe só diz o que vem além. A única exceção é o
// Machado de Pedra, que abre mão das duas por escrito.

import { describe, it, expect } from "vitest";
import { CLASS_DEFS } from "./index";
import { getClassProficiencyIds } from "../../constants/proficiencies";

const ordenado = (xs: readonly string[]) => [...xs].sort();

describe("proficiências contam a mesma história nos dois catálogos", () => {
  for (const slug of Object.keys(CLASS_DEFS)) {
    const def = CLASS_DEFS[slug];
    it(def.name, () => {
      expect(ordenado(def.proficiencyIds)).toEqual(
        ordenado(getClassProficiencyIds(def.name))
      );
    });
  }
});

describe("o piso universal", () => {
  // Único caso no livro em que a classe perde o piso: "Você não recebe
  // proficiência com armas simples" + "Você não recebe proficiência com
  // armaduras leves" (habilidades Machado de Pedra e Tanga de Peles).
  const SEM_O_PISO = new Set(["Machado de Pedra"]);

  for (const slug of Object.keys(CLASS_DEFS)) {
    const def = CLASS_DEFS[slug];
    if (SEM_O_PISO.has(def.name)) continue;
    it(`${def.name} tem armas simples e armadura leve`, () => {
      expect(def.proficiencyIds).toContain("simple-weapons");
      expect(def.proficiencyIds).toContain("light-armor");
    });
  }

  it("Machado de Pedra abre mão das duas", () => {
    expect(CLASS_DEFS["machado de pedra"].proficiencyIds).toEqual(["shields"]);
  });
});
