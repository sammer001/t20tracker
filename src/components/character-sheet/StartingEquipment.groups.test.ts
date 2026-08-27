// ============================================================
// TESTES — agrupamento dos dropdowns do kit inicial
// ============================================================
// O grupo sai do catálogo (`groups: ["ranged"]` / `armorCategory`), não de uma
// lista paralela. Se alguém mexer nesses campos, uma arma cai no optgroup
// errado sem nenhum erro de tipo — daí o teste.

import { describe, it, expect } from "vitest";
import { groupOf } from "./StartingEquipment";
import { weaponsByCategory, LIGHT_ARMOR_OPTIONS, HEAVY_ARMOR_OPTIONS } from "../../lib/data/startingKit";

describe("groupOf", () => {
  it("separa arma de mão de arma de arremesso/disparo", () => {
    expect(groupOf("Espada Curta")).toBe("Corpo a corpo");
    expect(groupOf("Arco Curto")).toBe("À distância");
    expect(groupOf("Besta Pesada")).toBe("À distância");
    expect(groupOf("Montante")).toBe("Corpo a corpo");
  });

  it("separa armadura por categoria de proficiência", () => {
    expect(groupOf("Armadura de Couro")).toBe("Leve");
    expect(groupOf("Brunea")).toBe("Pesada");
  });

  it("arma de suplemento vai para um optgroup próprio, com o nome do livro", () => {
    // `<option>` não aceita selo — o optgroup é o único lugar onde a
    // procedência cabe no dropdown nativo.
    expect(groupOf("Rapieira")).toBe("Corpo a corpo · Heróis de Arton");
    expect(groupOf("Arco de Guerra")).toBe("À distância · Heróis de Arton");
    expect(groupOf("Brigantina")).toBe("Pesada · Heróis de Arton");
  });

  it("nenhuma opção dos dropdowns cai em 'Outros'", () => {
    const todas = [
      ...weaponsByCategory("simples"),
      ...weaponsByCategory("marcial"),
      ...LIGHT_ARMOR_OPTIONS,
      ...HEAVY_ARMOR_OPTIONS,
    ];
    const orfas = todas.filter((n) => groupOf(n).startsWith("Outros"));
    expect(orfas).toEqual([]);
  });

  it("cada dropdown tem mais de um grupo (senão o optgroup é ruído)", () => {
    for (const opcoes of [weaponsByCategory("simples"), weaponsByCategory("marcial")]) {
      expect(new Set(opcoes.map(groupOf)).size).toBeGreaterThan(1);
    }
  });
});
