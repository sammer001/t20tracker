// ============================================================
// TESTES — "com a arma preferida da sua divindade"
// ============================================================
// O nome da arma só existe depois que o jogador escolhe o deus, então o dado
// guarda o coringa DEITY_WEAPON e o resolvedor troca pelo nome do catálogo.
// Antes disto, os poderes desta família (Arma Sagrada do Paladino, Abençoar
// Arma do Clérigo) tinham `grants: []` — não faziam nada.

import { describe, it, expect } from "vitest";
import { resolveGrants } from "./grants";
import { deityWeapons } from "./devotion";
import { damageDiceFor, damageStepsFor, attackModifiers } from "./weaponBonuses";
import { ABILITY_DEFS } from "../data/abilities";
import { ALL_POWERS } from "../data/powers";
import { DIVINDADE_BY_ID } from "../data/divindades";
import { CREATION_ITEMS } from "../constants/items";
import { DEITY_WEAPON, type Grant } from "../../types/grants";

const abilityDefs = {
  ...Object.fromEntries(
    Object.entries(ABILITY_DEFS).map(([id, a]) => [id, { grants: a.grants, type: a.type }])
  ),
  ...Object.fromEntries(ALL_POWERS.map((p) => [p.id, { grants: p.grants, type: p.activation }])),
};

const MODS = { str: 2, dex: 2, con: 1, int: 0, wis: 3, cha: 3 };
const espadaLonga = CREATION_ITEMS["Espada Longa"];
const machado = CREATION_ITEMS["Machado de Guerra"];

function resolver(
  grants: Grant[],
  opts: { godId?: string; toggles?: string[]; level?: number } = {}
) {
  return resolveGrants(grants, {
    level: opts.level ?? 9,
    abilityDefs,
    activeToggles: opts.toggles ?? [],
    deityWeapons: deityWeapons(opts.godId, DIVINDADE_BY_ID, CREATION_ITEMS),
  });
}

describe("deityWeapons — do texto do livro para o nome do catálogo", () => {
  const resolve = (godId?: string) => deityWeapons(godId, DIVINDADE_BY_ID, CREATION_ITEMS);

  it("acha a arma pelo nome, ignorando caixa e acento", () => {
    expect(resolve("khalmyr")).toEqual(["Espada Longa"]);
    expect(resolve("thwor")).toEqual(["Machado de Guerra"]);
    expect(resolve("lin-wu")).toEqual(["Katana"]);
  });

  it('deus sem arma preferida ("não há") não casa com nada', () => {
    expect(resolve("lena")).toEqual([]);
    expect(resolve("marah")).toEqual([]);
  });

  it('Nimb ("nenhuma e todas") vale para qualquer arma', () => {
    expect(resolve("nimb")).toBe("todas");
  });

  it("sem devoção não casa com nada", () => {
    expect(resolve(undefined)).toEqual([]);
    expect(resolve("deus-que-nao-existe")).toEqual([]);
  });
});

describe("Arma Sagrada (Paladino): o dado do Golpe Divino vira d12", () => {
  const ligado = { toggles: ["golpe-divino"] };
  const armaSagrada: Grant[] = [
    { type: "ability", abilityId: "golpe-divino" },
    { type: "ability", abilityId: "paladino-arma-sagrada" },
  ];

  it("devoto de Khalmyr com espada longa: 3d8 → 3d12 no 9º nível", () => {
    const r = resolver(armaSagrada, { ...ligado, godId: "khalmyr" });
    expect(damageDiceFor(espadaLonga, r.damageDiceBonuses, r.damageDiceUpgrades)).toEqual(["3d12"]);
  });

  it("mesma ficha com outra arma continua d8", () => {
    const r = resolver(armaSagrada, { ...ligado, godId: "khalmyr" });
    expect(damageDiceFor(machado, r.damageDiceBonuses, r.damageDiceUpgrades)).toEqual(["3d8"]);
  });

  it("o dado acompanha a arma do deus escolhido", () => {
    const r = resolver(armaSagrada, { ...ligado, godId: "thwor" });
    expect(damageDiceFor(machado, r.damageDiceBonuses, r.damageDiceUpgrades)).toEqual(["3d12"]);
    expect(damageDiceFor(espadaLonga, r.damageDiceBonuses, r.damageDiceUpgrades)).toEqual(["3d8"]);
  });

  it("sem Golpe Divino ligado não há dado nenhum para melhorar", () => {
    const r = resolver(armaSagrada, { godId: "khalmyr" });
    expect(damageDiceFor(espadaLonga, r.damageDiceBonuses, r.damageDiceUpgrades)).toEqual([]);
  });

  it("deus sem arma preferida (Lena) não recebe o upgrade", () => {
    const r = resolver(armaSagrada, { ...ligado, godId: "lena" });
    expect(damageDiceFor(espadaLonga, r.damageDiceBonuses, r.damageDiceUpgrades)).toEqual(["3d8"]);
  });

  it("devoto de Nimb melhora o dado com qualquer arma", () => {
    const r = resolver(armaSagrada, { ...ligado, godId: "nimb" });
    expect(damageDiceFor(espadaLonga, r.damageDiceBonuses, r.damageDiceUpgrades)).toEqual(["3d12"]);
    expect(damageDiceFor(machado, r.damageDiceBonuses, r.damageDiceUpgrades)).toEqual(["3d12"]);
  });

  it("só troca o dado do Golpe Divino — a Vindicação do mesmo paladino segue d8", () => {
    const r = resolver(
      [
        { type: "ability", abilityId: "golpe-divino" },
        { type: "ability", abilityId: "paladino-julgamento-vindicacao" },
        { type: "ability", abilityId: "paladino-arma-sagrada" },
      ],
      { toggles: ["golpe-divino", "paladino-julgamento-vindicacao"], godId: "khalmyr" }
    );
    expect(damageDiceFor(espadaLonga, r.damageDiceBonuses, r.damageDiceUpgrades).sort()).toEqual([
      "1d8",   // Vindicação, intocada
      "3d12",  // Golpe Divino, melhorada
    ]);
  });
});

describe("Abençoar Arma (Clérigo)", () => {
  const abencoar: Grant[] = [{ type: "ability", abilityId: "clerigo-abencoar-arma" }];

  it("ligada, dá +1 passo de dano e Sabedoria no ataque com a arma do deus", () => {
    const r = resolver(abencoar, { godId: "khalmyr", toggles: ["clerigo-abencoar-arma"] });
    expect(damageStepsFor(espadaLonga, r.damageSteps)).toBe(1);
    expect(attackModifiers(espadaLonga, MODS, r.attackBonuses)).toEqual([{ label: "Sab", value: 3 }]);
    // Outra arma não é a preferida do deus: nada.
    expect(damageStepsFor(machado, r.damageSteps)).toBe(0);
    expect(attackModifiers(machado, MODS, r.attackBonuses)).toEqual([]);
  });

  it("é ativa: desligada não vale nada", () => {
    const r = resolver(abencoar, { godId: "khalmyr" });
    expect(r.damageSteps).toEqual([]);
    expect(r.attackBonuses).toEqual([]);
  });
});

describe("reskin de item não quebra o escopo", () => {
  // O reskin sobrepõe só a EXIBIÇÃO (itemDisplayName); `name` continua sendo a
  // chave contra o catálogo. Um paladino que rebatizou a espada de "Lâmina de
  // Thyatis" precisa continuar recebendo o d12.
  it("espada longa rebatizada continua casando com a arma do deus", () => {
    const rebatizada = { ...espadaLonga, customName: "Lâmina de Thyatis" };
    const r = resolver(
      [
        { type: "ability", abilityId: "golpe-divino" },
        { type: "ability", abilityId: "paladino-arma-sagrada" },
      ],
      { toggles: ["golpe-divino"], godId: "thyatis" }
    );
    expect(damageDiceFor(rebatizada, r.damageDiceBonuses, r.damageDiceUpgrades)).toEqual(["3d12"]);
  });
});

describe("o coringa nunca vira 'todas as armas' por acidente", () => {
  it("sem devoção, um grant escopado no coringa não casa com arma nenhuma", () => {
    const r = resolver([
      { type: "damageBonus", source: { flat: 5 }, weaponNames: [DEITY_WEAPON] },
    ]);
    expect(r.damageBonuses[0].weaponNames).toEqual([]);
    expect(damageDiceFor(espadaLonga, [], [])).toEqual([]);
  });
});
