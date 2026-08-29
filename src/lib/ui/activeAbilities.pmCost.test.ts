// ============================================================
// TESTES — o custo aparece no botão de ligar
// ============================================================
//
// O dock mostra "En Garde · 1 PM" lendo `ActiveDef.pmCost`. O campo existia em
// `AbilityDef` e NÃO em `Power`, então todo poder ativo aparecia sem preço e o
// jogador precisava abrir a descrição para saber quanto debitar. O motor não
// gasta PM — quem controla o pool é o jogador —, então exibir o número é a
// única coisa que o app pode fazer aqui.

import { describe, it, expect } from "vitest";
import { activeDefOf } from "./activeAbilities";
import { ALL_POWERS } from "../data/powers";
import { ABILITY_DEFS } from "../data/abilities";

describe("custo de PM chega à UI", () => {
  it("poder ativo com custo expõe pmCost", () => {
    expect(activeDefOf("bucaneiro-en-garde")?.pmCost).toBe(1);
    expect(activeDefOf("clerigo-abencoar-arma")?.pmCost).toBe(3);
  });

  it("poder ativo sem custo não inventa um", () => {
    // Ataque Poderoso troca acerto por dano; não custa PM.
    expect(activeDefOf("ataque-poderoso")?.pmCost).toBeUndefined();
  });

  it("habilidade de raça/classe continua expondo o seu", () => {
    const comCusto = Object.entries(ABILITY_DEFS).find(([, d]) => d.type === "active" && d.pmCost);
    expect(comCusto).toBeDefined();
    expect(activeDefOf(comCusto![0])?.pmCost).toBe(comCusto![1].pmCost);
  });

  it("passivo não vira ligável", () => {
    expect(activeDefOf("esquiva")).toBeNull();
  });

  it("todo poder ativo cujo texto cita PM declara o custo", () => {
    // Mesma regra do check de CI, aqui para quebrar no vitest de quem estiver
    // escrevendo conteúdo, não só no pipeline.
    const faltando = ALL_POWERS.filter(
      (p) => p.activation === "active" && /(\d+)\s*PM/.test(p.description ?? "") && p.pmCost === undefined
    ).map((p) => p.id);
    expect(faltando).toEqual([]);
  });

  it("o custo declarado bate com o primeiro custo do texto", () => {
    const divergentes = ALL_POWERS.filter((p) => {
      if (p.pmCost === undefined) return false;
      const m = (p.description ?? "").match(/(\d+)\s*PM/);
      return !m || Number(m[1]) !== p.pmCost;
    }).map((p) => `${p.id}: ${p.pmCost}`);
    expect(divergentes).toEqual([]);
  });

  it("poder passivo não declara custo", () => {
    const contraditorios = ALL_POWERS.filter(
      (p) => p.activation !== "active" && p.pmCost !== undefined
    ).map((p) => p.id);
    expect(contraditorios).toEqual([]);
  });
});
