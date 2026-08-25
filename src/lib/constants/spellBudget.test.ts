// ============================================================
// TESTES — orçamento de magia inicial das variantes de Heróis de Arton
// ============================================================
// isSpellcaster() (via CLASS_SPELL_BUDGET) é o que decide se o wizard
// mostra o passo de Grimório (CharacterWizard.tsx::isCaster). Sem entrada
// aqui, uma classe conjuradora nova nunca ganhava esse passo — a ficha
// dizia que ela conjura, mas não tinha onde escolher magia nenhuma.

import { describe, it, expect } from "vitest";
import { isSpellcaster, getSpellBudget } from "./spells";

describe("orçamento de magia — Heróis de Arton", () => {
  it("Ermitão, Magimarcialista, Necromante e Ventanista são conjuradores", () => {
    for (const nome of ["Ermitão", "Magimarcialista", "Necromante", "Ventanista"]) {
      expect(isSpellcaster(nome)).toBe(true);
      expect(getSpellBudget(nome)).toBeGreaterThan(0);
    }
  });

  it("orçamento bate com a classe base (\"como o X básico\")", () => {
    expect(getSpellBudget("Ermitão")).toBe(getSpellBudget("Druida"));
    expect(getSpellBudget("Magimarcialista")).toBe(getSpellBudget("Bardo"));
    expect(getSpellBudget("Necromante")).toBe(getSpellBudget("Arcanista"));
  });

  it("Ventanista começa com 2 magias de 1º círculo (valor próprio do livro)", () => {
    expect(getSpellBudget("Ventanista")).toBe(2);
  });

  it("Usurpador NÃO é conjurador de grimório fixo — nunca tem magia conhecida, lança via Usurpar", () => {
    expect(isSpellcaster("Usurpador")).toBe(false);
  });

  it("classes não-conjuradoras continuam sem orçamento", () => {
    for (const nome of ["Alquimista", "Atleta", "Burguês", "Duelista", "Inovador", "Machado de Pedra", "Santo", "Seteiro", "Treinador", "Vassalo"]) {
      expect(isSpellcaster(nome)).toBe(false);
    }
  });
});
