// ============================================================
// TESTES — habilidades ativas ligadas por toggle
// ============================================================
// O motor sempre soube represar habilidade "active" (só expande os grants se
// estiver em activeToggles), mas nada preenchia essa lista: os grants nunca
// saíam do lugar. Estes testes fixam as duas pontas — desligada não muda
// nada, ligada entra na derivação — e a regra do Golpe Divino, que o dado
// antigo tinha errada (somava Carisma no DANO; o livro diz no ATAQUE).

import { describe, it, expect } from "vitest";
import { resolveGrants } from "./grants";
import { ABILITY_DEFS } from "../data/abilities";
import { attackModifiers, damageDiceFor, damageModifiers } from "./weaponBonuses";
import { CREATION_ITEMS } from "../constants/items";

const abilityDefs = Object.fromEntries(
  Object.entries(ABILITY_DEFS).map(([id, a]) => [id, { grants: a.grants, type: a.type }])
);

const GOLPE = [{ type: "ability" as const, abilityId: "golpe-divino" }];

function resolver(level: number, ligado: boolean) {
  return resolveGrants(GOLPE, {
    level,
    abilityDefs,
    activeToggles: ligado ? ["golpe-divino"] : [],
  });
}

const MODS = { str: 2, dex: 1, con: 1, int: 0, wis: 0, cha: 4 };
const espada = CREATION_ITEMS["Espada Longa"];
const arco = CREATION_ITEMS["Arco Longo"];

describe("toggle desligado", () => {
  it("registra a habilidade, mas nenhum grant dela entra", () => {
    const r = resolver(1, false);
    // A habilidade aparece na ficha (é do personagem) — só não age.
    expect(r.abilities.has("golpe-divino")).toBe(true);
    expect(r.attackBonuses).toEqual([]);
    expect(r.damageDiceBonuses).toEqual([]);
  });
});

describe("Golpe Divino ligado", () => {
  it("soma Carisma no ATAQUE, não no dano", () => {
    const r = resolver(1, true);
    const atk = attackModifiers(espada, MODS, r.attackBonuses);
    expect(atk).toEqual([{ label: "Car", value: 4 }]);

    // No dano entra só a Força (regra base), nunca o Carisma.
    const dano = damageModifiers(espada, MODS, r.damageBonuses);
    expect(dano.map((m) => m.label)).toEqual(["For"]);
  });

  it("adiciona o dado extra de dano da faixa de nível", () => {
    expect(damageDiceFor(espada, resolver(1, true).damageDiceBonuses)).toEqual(["1d8"]);
    expect(damageDiceFor(espada, resolver(5, true).damageDiceBonuses)).toEqual(["2d8"]);
    expect(damageDiceFor(espada, resolver(9, true).damageDiceBonuses)).toEqual(["3d8"]);
    expect(damageDiceFor(espada, resolver(13, true).damageDiceBonuses)).toEqual(["4d8"]);
    expect(damageDiceFor(espada, resolver(17, true).damageDiceBonuses)).toEqual(["5d8"]);
  });

  it("é corpo a corpo: não vale para arco", () => {
    const r = resolver(5, true);
    expect(damageDiceFor(arco, r.damageDiceBonuses)).toEqual([]);
    expect(attackModifiers(arco, MODS, r.attackBonuses)).toEqual([]);
  });
});

describe("passiva não depende de toggle", () => {
  it("Tradição de Heredrimm (passiva) age sem estar ligada", () => {
    const r = resolveGrants([{ type: "ability", abilityId: "tradicao-heredrimm" }], {
      level: 1,
      abilityDefs,
      activeToggles: [],
    });
    const machado = CREATION_ITEMS["Machado Grande"];
    expect(attackModifiers(machado, MODS, r.attackBonuses)).toEqual([
      { label: "poder", value: 2 },
    ]);
  });
});
