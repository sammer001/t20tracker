// ============================================================
// CAMINHO DO ARCANISTA — a escolha tem que virar efeito
// ============================================================
// A escolha existia na tela e morria ali: ficava em classAbilitiesChoices
// (texto do resumo) e nunca chegava a resolvedChoices, então o atributo-chave
// do caminho e a herança da linhagem não existiam para o motor. Era o mesmo
// defeito do Raio Arcano, na escolha mais importante da classe.

import { describe, it, expect } from "vitest";
import { arcanePathGrants } from "./arcanePath";
import { evalScaled } from "./scaled";
import { POWER_BY_ID } from "../data/powers";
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
  it("Mago recebe grimório e uma magia conhecida a mais no 1º nível", () => {
    const gs = arcanePathGrants("mago");
    expect(gs).toContainEqual({ type: "item", itemId: "arcana-grimorio" });
    const extra = gs.find((g) => g.type === "spell") as Extract<Grant, { type: "spell" }>;
    expect(evalScaled(extra.bonusKnown!, 1)).toEqual({ kind: "value", n: 1 });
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

describe("marcador do caminho — é o que destrava os pré-requisitos de caminho", () => {
  for (const path of ["bruxo", "mago", "feiticeiro"] as const) {
    it(`${path} entra em resolved.abilities`, () => {
      expect(arcanePathGrants(path)).toContainEqual({
        type: "ability",
        abilityId: `arcanista-caminho:${path}`,
      });
    });
  }

  it("os poderes de caminho do livro cobram o marcador certo", () => {
    const exigencia = (id: string) =>
      POWER_BY_ID[id].prerequisites.flatMap((p) =>
        p.type === "power" ? [p.powerId] : p.type === "powerAnyOf" ? p.powerIds : []
      );
    expect(exigencia("arcanista-caldeirao-do-bruxo")).toContain("arcanista-caminho:bruxo");
    expect(exigencia("arcanista-foco-vital")).toContain("arcanista-caminho:bruxo");
    expect(exigencia("arcanista-escriba-arcano")).toContain("arcanista-caminho:mago");
    expect(exigencia("arcanista-heranca-aprimorada")).toContain("arcanista-caminho:feiticeiro");
    expect(exigencia("arcanista-especialista-em-escola")).toEqual(
      expect.arrayContaining(["arcanista-caminho:bruxo", "arcanista-caminho:mago"])
    );
  });
});

// As heranças aprimorada/superior moram na LINHAGEM, atrás de um conditional
// que checa o poder — o poder sozinho não sabe qual linhagem o personagem tem.
describe("heranças aprimorada e superior (atrás do poder que as concede)", () => {
  const condicionais = (lineage: string) =>
    arcanePathGrants("feiticeiro", undefined, { lineage, dragonType: "Fogo" }).filter(
      (g) => g.type === "conditional"
    ) as Extract<Grant, { type: "conditional" }>[];

  const porPoder = (lineage: string, poder: string) =>
    condicionais(lineage).filter(
      (g) => typeof g.when === "object" && "hasAbility" in g.when && g.when.hasAbility === poder
    );

  it("Feérica Superior dá +2 Carisma", () => {
    const gs = porPoder("Feérica", "arcanista-heranca-superior").flatMap((c) => c.grants);
    expect(gs).toContainEqual({ type: "attribute", attr: "cha", value: 2 });
  });

  it("Dracônica Superior soma o Carisma nos PV outra vez (o 'dobro' do livro)", () => {
    const gs = porPoder("Dracônica", "arcanista-heranca-superior").flatMap((c) => c.grants);
    expect(gs).toContainEqual({ type: "pv", value: { attr: "cha" } });
  });

  it("Rubra Superior dá +4 PM por poder da Tormenta", () => {
    const gs = porPoder("Rubra", "arcanista-heranca-superior").flatMap((c) => c.grants);
    expect(gs).toContainEqual({
      type: "pm",
      value: { porOutroPoderDaCategoria: { category: "tormenta", per: 1, value: 4 } },
    });
  });

  it("nada disso vale sem o poder — os grants ficam dentro do conditional", () => {
    const soltos = arcanePathGrants("feiticeiro", undefined, { lineage: "Feérica" });
    expect(soltos).not.toContainEqual({ type: "attribute", attr: "cha", value: 2 });
  });
});

// Regra do livro: Bruxo/Mago aprendem 1 magia por nível; Feiticeiro, 1 por
// nível ímpar; Mago começa com 4 (não 3) e ganha +1 a cada círculo novo.
describe("magias conhecidas por caminho e por nível", () => {
  const bonus = (gs: Grant[], nivel: number) => {
    const g = gs.find((x) => x.type === "spell" && x.bonusKnown !== undefined) as
      | Extract<Grant, { type: "spell" }>
      | undefined;
    if (!g?.bonusKnown) return 0;
    const r = evalScaled(g.bonusKnown, nivel);
    return r.kind === "value" ? r.n : 0;
  };
  // A tabela da classe é a linha-base do Bruxo: 3 no 1º, +1 por nível.
  const tabela = (nivel: number) => 3 + (nivel - 1);
  const total = (path: "bruxo" | "mago" | "feiticeiro", nivel: number, gs: Grant[]) =>
    tabela(nivel) + bonus(gs, nivel);

  const gsBruxo = arcanePathGrants("bruxo", "Cajado");
  const gsMago = arcanePathGrants("mago");
  const gsFeiticeiro = arcanePathGrants("feiticeiro", undefined, { lineage: "Feérica" });

  it("Bruxo: 3 no 1º nível e uma por nível", () => {
    expect(total("bruxo", 1, gsBruxo)).toBe(3);
    expect(total("bruxo", 5, gsBruxo)).toBe(7);
    expect(total("bruxo", 20, gsBruxo)).toBe(22);
  });

  it("Mago: 4 no 1º nível, +1 a cada círculo novo (5º, 9º, 13º, 17º)", () => {
    expect(total("mago", 1, gsMago)).toBe(4);
    expect(total("mago", 4, gsMago)).toBe(7);
    expect(total("mago", 5, gsMago)).toBe(9); // 7 da tabela +2 (1º e 2º círculo)
    expect(total("mago", 9, gsMago)).toBe(14); // 11 +3
  });

  it("Feiticeiro: 3 no 1º e uma nova só nos níveis ímpares", () => {
    expect(total("feiticeiro", 1, gsFeiticeiro)).toBe(3);
    expect(total("feiticeiro", 2, gsFeiticeiro)).toBe(3); // par: não aprende
    expect(total("feiticeiro", 3, gsFeiticeiro)).toBe(4);
    expect(total("feiticeiro", 4, gsFeiticeiro)).toBe(4);
    expect(total("feiticeiro", 5, gsFeiticeiro)).toBe(5);
    expect(total("feiticeiro", 19, gsFeiticeiro)).toBe(12); // 3 + 9 ímpares
  });
});
