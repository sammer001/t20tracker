// ============================================================
// TESTES — deslocamento na ficha (base × bônus × penalidade)
// ============================================================
// O bug que originou este arquivo: Atlético dá "+3m em seu deslocamento", mas
// o grant era comparado com o 9m da raça pela regra "vale o maior" e sumia;
// pior, nada na ficha lia `movement` — a Velocidade era 9m fixo no código.

import { describe, it, expect } from "vitest";
import { T, groupTotals } from "./modifiers";
import { deriveCharacter } from "./character";
import { resolveGrants } from "./grants";
import { ALL_POWERS } from "../data/powers";
import { ANAO_GRANTS } from "../constants/raceGrants";
import { ORIGIN_BY_ID } from "../constants/origins";
import type { Grant } from "../../types/grants";
import type { Size } from "../constants/sizes";

function derive(grants: Grant[], opts: { size?: Size; armorPesada?: boolean; carga?: number } = {}) {
  return deriveCharacter({
    baseScores: { str: 14, dex: 12, con: 12, int: 12, wis: 12, cha: 10 },
    level: 3,
    pmClasses: [{ pmPerLevel: 4, level: 3 }],
    pmAttr: "int",
    grants,
    resolvedChoices: {},
    trainedSkills: new Set(["Atletismo"]),
    inventory: Array.from({ length: opts.carga ?? 0 }, () => ({ spaces: 1 })),
    tibares: 0,
    hasMochila: false,
    equippedArmor: opts.armorPesada
      ? { defenseBonus: 5, armorPenalty: 5, armorCategory: "pesada" as const }
      : null,
    equippedShield: null,
    size: opts.size ?? "Médio",
    powerCatalog: ALL_POWERS,
  });
}

const atletico: Grant = { type: "ability", abilityId: "atletico" };

describe("deslocamento", () => {
  it("padrão por tamanho quando nenhuma fonte declara base", () => {
    expect(derive([]).displacement.walk).toBe(9);
    expect(derive([], { size: "Pequeno" }).displacement.walk).toBe(6);
  });

  it("Atlético soma +3m ao deslocamento da raça (não é engolido pelo maior)", () => {
    const semPoder = derive([]);
    const comPoder = derive([atletico]);
    expect(semPoder.displacement.walk).toBe(9);
    expect(comPoder.displacement.walk).toBe(12);
    expect(comPoder.displacement.bonus).toBe(3);
    expect(comPoder.displacement.base).toBe(9);
  });

  it("Atlético também dá +2 em Atletismo", () => {
    const delta =
      derive([atletico]).skillModifiers["Atletismo"] - derive([]).skillModifiers["Atletismo"];
    expect(delta).toBe(2);
  });

  it("bônus de fontes diferentes somam entre si", () => {
    // Mensageiro (origem) +3m e Atlético +3m → 9 + 6.
    const mensageiro = ORIGIN_BY_ID["mensageiro"].grants ?? [];
    expect(derive([...mensageiro, atletico]).displacement.walk).toBe(15);
  });

  it("base da raça sobrescreve o padrão do tamanho e ainda recebe o bônus", () => {
    // Anão: "Devagar e Sempre" fixa 6m.
    expect(derive([...ANAO_GRANTS]).displacement.walk).toBe(6);
    expect(derive([...ANAO_GRANTS, atletico]).displacement.walk).toBe(9);
  });

  it("armadura pesada e sobrecarga reduzem; o Anão ignora as duas", () => {
    expect(derive([], { armorPesada: true }).displacement.walk).toBe(6);
    expect(derive([], { carga: 40 }).displacement.walk).toBe(6);
    // Anão: mesma armadura, mesmo deslocamento.
    expect(derive([...ANAO_GRANTS], { armorPesada: true }).displacement.walk).toBe(6);
    expect(derive([...ANAO_GRANTS], { carga: 40 }).displacement.walk).toBe(6);
  });

  it("modos alternativos aparecem à parte do andar", () => {
    const d = derive([{ type: "movement", mode: "fly", value: 12 }]).displacement;
    expect(d.walk).toBe(9);
    expect(d.others).toEqual([{ mode: "fly", value: 12 }]);
  });
});

describe("resolveGrants — base × bônus", () => {
  const ctx = { level: 1 };

  it("bases não somam: vale a maior", () => {
    const r = resolveGrants(
      [
        { type: "movement", mode: "walk", value: 6 },
        { type: "movement", mode: "walk", value: 9 },
      ],
      ctx
    );
    // Bases competem entre si pelo grupo `absolute`; vale a maior.
    expect(groupTotals(r.modifiers, T.movement("walk"))).toMatchObject({ absolute: 9, additive: 0 });
  });

  it("bônus somam e não competem com a base", () => {
    const r = resolveGrants(
      [
        { type: "movement", mode: "walk", value: 9 },
        { type: "movement", mode: "walk", value: 3, kind: "bonus" },
        { type: "movement", mode: "walk", value: 3, kind: "bonus" },
      ],
      ctx
    );
    // Base no grupo `absolute`, bônus no `additive`: não competem.
    expect(groupTotals(r.modifiers, T.movement("walk"))).toMatchObject({ absolute: 9, additive: 6, total: 15 });
  });
});
