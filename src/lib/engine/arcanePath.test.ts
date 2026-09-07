// ============================================================
// CAMINHO DO ARCANISTA — a escolha tem que virar efeito
// ============================================================
// A escolha existia na tela e morria ali: ficava em classAbilitiesChoices
// (texto do resumo) e nunca chegava a resolvedChoices, então o atributo-chave
// do caminho e a herança da linhagem não existiam para o motor. Era o mesmo
// defeito do Raio Arcano, na escolha mais importante da classe.

import { describe, it, expect } from "vitest";
import { arcanePathGrants } from "./arcanePath";
import type { Grant } from "../../types/grants";

const temChave = (gs: Grant[], attr: string) =>
  gs.some((g) => g.type === "castingAttrOverride" && g.scope === "arcana" && g.attr === attr);

describe("atributo-chave por caminho (livro: Bruxo/Mago Int, Feiticeiro Car)", () => {
  it("Mago usa Inteligência", () => {
    expect(temChave(arcanePathGrants("mago"), "int")).toBe(true);
  });
  it("Bruxo usa Inteligência", () => {
    expect(temChave(arcanePathGrants("bruxo", "Cajado"), "int")).toBe(true);
  });
  it("Feiticeiro usa Carisma", () => {
    expect(temChave(arcanePathGrants("feiticeiro", undefined, { lineage: "Feérica" }), "cha")).toBe(
      true
    );
  });
});

describe("itens e magia extra do caminho", () => {
  it("Mago recebe grimório e uma magia conhecida a mais", () => {
    const gs = arcanePathGrants("mago");
    expect(gs).toContainEqual({ type: "item", itemId: "arcana-grimorio" });
    expect(gs).toContainEqual({ type: "spell", bonusKnown: 1 });
  });

  it("Bruxo recebe o foco escolhido como item", () => {
    expect(arcanePathGrants("bruxo", "Varinha")).toContainEqual({
      type: "item",
      itemId: "arcana-foco:Varinha",
    });
  });
});

describe("herança básica da linhagem (Feiticeiro)", () => {
  it("Feérica: treinado em Enganação + escolha de magia de encantamento/ilusão", () => {
    const gs = arcanePathGrants("feiticeiro", undefined, { lineage: "Feérica" });
    expect(gs).toContainEqual({ type: "skill", skill: "Enganação" });
    const escolha = gs.find((g) => g.type === "choice" && g.choiceId === "linhagem-feerica:magia");
    expect(escolha, "a magia de 1º círculo da linhagem").toBeDefined();
    expect((escolha as { query?: { circle?: number; school?: string[] } }).query).toMatchObject({
      circle: 1,
      school: ["Encantamento", "Ilusão"],
    });
  });

  it("Dracônica: soma Carisma nos PV e dá RD 5 do tipo escolhido", () => {
    const gs = arcanePathGrants("feiticeiro", undefined, {
      lineage: "Dracônica",
      dragonType: "Fogo",
    });
    expect(gs).toContainEqual({ type: "pv", value: { attr: "cha" } });
    expect(gs).toContainEqual({ type: "resistance", damageType: "fogo", value: 5 });
  });

  it("Dracônica sem tipo escolhido ainda dá o PV, mas nenhuma RD", () => {
    const gs = arcanePathGrants("feiticeiro", undefined, { lineage: "Dracônica" });
    expect(gs).toContainEqual({ type: "pv", value: { attr: "cha" } });
    expect(gs.some((g) => g.type === "resistance")).toBe(false);
  });

  it("Rubra: escolha de um poder da Tormenta", () => {
    const gs = arcanePathGrants("feiticeiro", undefined, { lineage: "Rubra" });
    const escolha = gs.find((g) => g.type === "choice" && g.choiceId === "linhagem-rubra:poder");
    expect(escolha, "o poder da Tormenta da linhagem").toBeDefined();
    expect((escolha as { query?: { category?: string[] } }).query).toMatchObject({
      category: ["tormenta"],
    });
  });

  it("Bruxo e Mago não recebem herança nenhuma", () => {
    for (const gs of [arcanePathGrants("mago"), arcanePathGrants("bruxo", "Chapéu")]) {
      expect(gs.some((g) => g.type === "skill" || g.type === "pv")).toBe(false);
    }
  });
});
