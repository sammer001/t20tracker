// ============================================================
// TESTES — bônus de ARMA ESCOLHIDA (Foco / Especialização)
// ============================================================
// Foco em Arma já gravava a escolha (`foco-em-arma:<slug>` em resolvedChoices)
// e o bônus não existia em lugar nenhum: os ids não tinham definição. Pior,
// eu havia classificado isso como "marcador intencional" no teste de
// integridade — a exceção escondia justamente o buraco.
//
// O escopo aqui é por NOME de item, não por grupo: o slug "machado" cobre uma
// família de seis armas, "adaga" cobre uma só.

import { describe, it, expect } from "vitest";
import { resolveGrants } from "./grants";
import { ABILITY_DEFS } from "../data/abilities";
import { ALL_POWERS } from "../data/powers";
import { attackModifiers, damageModifiers, scopeMatches } from "./weaponBonuses";
import { CREATION_ITEMS } from "../constants/items";
import { WEAPON_FAMILIES, familyNamesMissingFromCatalog } from "../constants/weaponFamilies";

const abilityDefs = Object.fromEntries(
  Object.entries(ABILITY_DEFS).map(([id, a]) => [id, { grants: a.grants, type: a.type }])
);
const MODS = { str: 3, dex: 2, con: 1, int: 0, wis: 0, cha: 0 };

const resolver = (id: string) =>
  resolveGrants([{ type: "ability", abilityId: id }], { level: 5, abilityDefs });

describe("famílias de arma", () => {
  it("todo nome citado existe no catálogo", () => {
    // Nome errado = bônus que nunca casa, e falha calada.
    expect(familyNamesMissingFromCatalog()).toEqual([]);
  });

  it("cobre os 15 slugs que a escolha oferece", () => {
    expect(Object.keys(WEAPON_FAMILIES)).toHaveLength(15);
  });

  it("família de verdade cobre mais de uma arma", () => {
    expect(WEAPON_FAMILIES["machado"].length).toBeGreaterThan(1);
    expect(WEAPON_FAMILIES["adaga"]).toEqual(["Adaga"]);
  });
});

describe("Foco em Arma — +2 no ataque da arma escolhida", () => {
  it("vale na arma escolhida e em nenhuma outra", () => {
    const r = resolver("foco-em-arma:espada-longa");
    const espada = CREATION_ITEMS["Espada Longa"];
    const adaga = CREATION_ITEMS["Adaga"];

    expect(attackModifiers(espada, MODS, r.attackBonuses)).toEqual([
      { label: "poder", value: 2 },
    ]);
    expect(attackModifiers(adaga, MODS, r.attackBonuses)).toEqual([]);
  });

  it("não mexe no dano — é bônus de ataque", () => {
    const r = resolver("foco-em-arma:espada-longa");
    const espada = CREATION_ITEMS["Espada Longa"];
    // Só a Força da regra base entra no dano.
    expect(damageModifiers(espada, MODS, r.damageBonuses).map((m) => m.label)).toEqual(["For"]);
  });

  it("escolher a família cobre todas as armas dela", () => {
    const r = resolver("foco-em-arma:machado");
    for (const nome of WEAPON_FAMILIES["machado"]) {
      expect(
        attackModifiers(CREATION_ITEMS[nome], MODS, r.attackBonuses),
        `${nome} deveria receber o foco`
      ).toEqual([{ label: "poder", value: 2 }]);
    }
    expect(attackModifiers(CREATION_ITEMS["Espada Longa"], MODS, r.attackBonuses)).toEqual([]);
  });
});

describe("Especialização em Arma — +2 no dano da arma escolhida", () => {
  it("soma no dano, junto da Força", () => {
    const r = resolver("especializacao-em-arma:machado");
    const machado = CREATION_ITEMS["Machado de Guerra"];
    const mods = damageModifiers(machado, MODS, r.damageBonuses);
    expect(mods.map((m) => m.label)).toEqual(["For", "poder"]);
  });

  it("não mexe no ataque", () => {
    const r = resolver("especializacao-em-arma:machado");
    expect(attackModifiers(CREATION_ITEMS["Machado de Guerra"], MODS, r.attackBonuses)).toEqual([]);
  });
});

describe("os poderes oferecem as escolhas", () => {
  const opcoesDe = (powerId: string) => {
    const p = ALL_POWERS.find((x) => x.id === powerId)!;
    const choice = (p.grants ?? []).find((g) => g.type === "choice");
    return choice && choice.type === "choice" ? choice.options : [];
  };

  it("Foco em Arma oferece uma opção por família", () => {
    expect(opcoesDe("foco-em-arma")).toHaveLength(15);
  });

  it("Especialização em Arma também (era grants vazio)", () => {
    expect(opcoesDe("guerreiro-especializacao-em-arma")).toHaveLength(15);
  });

  it("toda opção aponta para uma definição que existe", () => {
    for (const id of ["foco-em-arma", "guerreiro-especializacao-em-arma"]) {
      for (const opt of opcoesDe(id)) {
        if (opt.type !== "ability") continue;
        expect(ABILITY_DEFS[opt.abilityId], `${opt.abilityId} sem definição`).toBeDefined();
      }
    }
  });
});

describe("scopeMatches", () => {
  const espada = CREATION_ITEMS["Espada Longa"];

  it("sem escopo, vale para tudo", () => {
    expect(scopeMatches(espada, {})).toBe(true);
  });

  it("com nome e grupo, precisa casar os dois", () => {
    expect(scopeMatches(espada, { weaponNames: ["Espada Longa"], weaponGroup: "melee" })).toBe(true);
    expect(scopeMatches(espada, { weaponNames: ["Espada Longa"], weaponGroup: "ranged" })).toBe(false);
  });
});
