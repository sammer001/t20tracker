import { describe, it, expect } from "vitest";
import { opcaoValeEm, somaDasOfertas, ofertasVisiveis } from "./rollOptions";
import { ALL_SKILLS } from "../../types/grants";

const buscaInterior = { id: "busca", skills: ALL_SKILLS, value: 3 };
const corpoFechado = { id: "corpo", skills: ["Fortitude", "Reflexos", "Vontade"], value: 2 };

describe("escopo da oferta", () => {
  it("o coringa alcança qualquer perícia", () => {
    expect(opcaoValeEm(buscaInterior, "Diplomacia")).toBe(true);
    expect(opcaoValeEm(buscaInterior, "Fortitude")).toBe(true);
  });

  it("a lista alcança só o que ela nomeia", () => {
    expect(opcaoValeEm(corpoFechado, "Fortitude")).toBe(true);
    expect(opcaoValeEm(corpoFechado, "Furtividade")).toBe(false);
  });

  it("escopo malformado não alcança nada", () => {
    // Vem de JSON (homebrew, ficha salva): errar para o lado de conceder o
    // bônus seria o pior sentido.
    expect(opcaoValeEm({ skills: null as unknown as string[] }, "Diplomacia")).toBe(false);
  });
});

describe("soma na rolagem", () => {
  const ofertas = [buscaInterior, corpoFechado];

  it("soma só as marcadas", () => {
    expect(somaDasOfertas(ofertas, new Set(), "Fortitude")).toBe(0);
    expect(somaDasOfertas(ofertas, new Set(["busca"]), "Fortitude")).toBe(3);
  });

  it("marcada FORA do escopo não soma", () => {
    // O caso que motivou o módulo: Corpo Fechado marcado, rolando Furtividade.
    expect(somaDasOfertas(ofertas, new Set(["corpo"]), "Furtividade")).toBe(0);
    expect(somaDasOfertas(ofertas, new Set(["busca", "corpo"]), "Furtividade")).toBe(3);
  });

  it("duas marcadas dentro do escopo somam as duas", () => {
    expect(somaDasOfertas(ofertas, new Set(["busca", "corpo"]), "Vontade")).toBe(5);
  });
});

describe("ofertas visíveis no painel filtrado", () => {
  const soAtaque = (n: string) => n === "Luta" || n === "Pontaria";

  it("sem filtro, todas aparecem", () => {
    expect(ofertasVisiveis([buscaInterior, corpoFechado])).toHaveLength(2);
  });

  it("o coringa aparece em qualquer painel", () => {
    expect(ofertasVisiveis([buscaInterior], soAtaque)).toHaveLength(1);
  });

  it("oferta que não alcança nenhuma perícia visível some", () => {
    // Corpo Fechado no drawer de ataque: marcá-lo ali não somaria nada.
    expect(ofertasVisiveis([corpoFechado], soAtaque)).toHaveLength(0);
  });
});
