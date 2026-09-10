// ============================================================
// TESTES — Extras concedidos pelo mestre
// ============================================================
//
// A magia de assinatura que o mestre liberou e o poder de recompensa não saem
// de orçamento nenhum, mas TÊM que valer mecanicamente: a magia precisa
// aparecer para lançar, o poder precisa somar o que promete. Se entrassem só
// como texto na ficha, o jogador teria que somar +2 de Defesa na mão.

import { describe, it, expect } from "vitest";
import {
  collectGrantSources,
  deriveCharacter,
  extrasGrants,
  type DeriveInput,
} from "./character";
import { ALL_POWERS } from "../data/powers";

function input(over: Partial<DeriveInput> = {}): DeriveInput {
  return {
    baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    level: 1,
    pmClasses: [],
    pmAttr: "int",
    grants: [],
    resolvedChoices: {},
    trainedSkills: new Set(),
    inventory: [],
    tibares: 0,
    hasMochila: false,
    equippedArmor: null,
    equippedShield: null,
    size: "Médio",
    powerCatalog: ALL_POWERS,
    ...over,
  };
}

describe("extrasGrants", () => {
  it("poder vira {ability} e magia vira {spell} — os mesmos grants do resto do motor", () => {
    expect(extrasGrants({ powers: ["esquiva"], spells: ["luz"] })).toEqual([
      { type: "ability", abilityId: "esquiva" },
      { type: "spell", spellId: "luz" },
    ]);
  });

  it("sem extras, sem grants", () => {
    expect(extrasGrants({})).toEqual([]);
  });
});

describe("extras como fonte de grants", () => {
  it("entram rotulados, para a ficha poder dizer de onde veio o bônus", () => {
    const fontes = collectGrantSources({ extraPowers: ["esquiva"] });
    expect(fontes).toHaveLength(1);
    expect(fontes[0].kind).toBe("extra");
    expect(fontes[0].label).toBe("Extra (mestre)");
  });

  it("ficha sem extras não ganha fonte vazia", () => {
    expect(collectGrantSources({ extraPowers: [], extraSpells: [] })).toEqual([]);
  });
});

describe("efeito na derivação", () => {
  it("a magia extra fica lançável (grantedSpells), sem gastar orçamento", () => {
    const d = deriveCharacter(
      input({ grantSources: collectGrantSources({ extraSpells: ["luz"] }) })
    );
    expect(d.resolved.grantedSpells).toContain("luz");
    // Orçamento é da classe (spellsKnown); extra não mexe nele.
    expect(d.spellsKnown).toBeNull();
  });

  it("o poder extra aplica os grants dele de verdade", () => {
    const semExtra = deriveCharacter(input());
    const comExtra = deriveCharacter(
      input({ grantSources: collectGrantSources({ extraPowers: ["esquiva"] }) })
    );
    // Esquiva: +2 Defesa e +2 Reflexos.
    expect(comExtra.defense).toBe(semExtra.defense + 2);
    expect(comExtra.skillModifiers["Reflexos"]).toBe(
      (semExtra.skillModifiers["Reflexos"] ?? 0) + 2
    );
    expect(comExtra.resolved.abilities.has("esquiva")).toBe(true);
  });

  it("o pré-requisito NÃO trava: quem aprovou foi o mestre", () => {
    // Esquiva pede Destreza 1; o personagem tem 0 e mesmo assim recebe o bônus.
    const d = deriveCharacter(
      input({
        baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        grantSources: collectGrantSources({ extraPowers: ["esquiva"] }),
      })
    );
    expect(d.resolved.abilities.has("esquiva")).toBe(true);
  });
});
