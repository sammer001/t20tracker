// ============================================================
// TESTES — proficiências das classes de Heróis de Arton
// ============================================================
// As 14 classes novas (Treinador + 13 variantes) sempre voltavam [] de
// getClassProficiencyIds, mesmo quando o livro diz "Como a classe X básica"
// — a UI mostrava "Nenhuma" pra todas, mesmo as que herdam proficiência.

import { describe, it, expect } from "vitest";
import { getClassProficiencyIds } from "./proficiencies";

describe("proficiências — Heróis de Arton", () => {
  it("classes que herdam da classe base têm a mesma lista", () => {
    expect(getClassProficiencyIds("Duelista")).toEqual(getClassProficiencyIds("Bucaneiro"));
    expect(getClassProficiencyIds("Inovador")).toEqual(getClassProficiencyIds("Guerreiro"));
    expect(getClassProficiencyIds("Magimarcialista")).toEqual(getClassProficiencyIds("Bardo"));
    expect(getClassProficiencyIds("Necromante")).toEqual(getClassProficiencyIds("Arcanista"));
    expect(getClassProficiencyIds("Santo")).toEqual(getClassProficiencyIds("Paladino"));
    expect(getClassProficiencyIds("Ventanista")).toEqual(getClassProficiencyIds("Ladino"));
    // Nenhuma dessas listas pode ficar vazia por engano.
    for (const nome of ["Duelista", "Inovador", "Magimarcialista", "Necromante", "Santo", "Ventanista"]) {
      expect(getClassProficiencyIds(nome).length).toBeGreaterThan(0);
    }
  });

  it("classes com valor próprio (texto explícito do livro)", () => {
    // Machado de Pedra é a única que fica ABAIXO do piso: o livro diz, com
    // todas as letras, que ela não recebe armas simples nem armadura leve.
    expect(getClassProficiencyIds("Machado de Pedra")).toEqual(["shields"]);
    expect(getClassProficiencyIds("Seteiro")).toEqual([
      "simple-weapons", "light-armor", "martial-weapons",
    ]);
    expect(getClassProficiencyIds("Vassalo")).toEqual([
      "simple-weapons", "light-armor", "martial-weapons", "shields",
    ]);
  });

  it("\"Nenhuma\" no livro é o piso universal, não lista vazia", () => {
    // "Nenhuma (apenas armas simples e armaduras leves que todos possuem)",
    // como o próprio Arcanista explicita. Antes isso virava [] aqui, e a ficha
    // dessas seis classes dizia que elas não sabiam empunhar nem uma adaga.
    for (const nome of ["Treinador", "Alquimista", "Atleta", "Burguês", "Ermitão", "Usurpador"]) {
      expect(getClassProficiencyIds(nome), nome).toEqual(["simple-weapons", "light-armor"]);
    }
  });
});
