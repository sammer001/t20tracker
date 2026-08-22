// ============================================================
// TESTES — passos de dano
// ============================================================
// A tabela do livro é uma MATRIZ, não uma escada linear: o resultado depende
// do dado BASE. Um passo a partir de 1d10 dá 1d12; a partir de 1d12 dá 3d6.
// Achatar isso numa lista ordenada acerta o meio da tabela e erra as pontas —
// é o erro que estes testes existem para impedir.

import { describe, it, expect } from "vitest";
import { stepDamage, temPassos, PASSO_MAX, PASSO_MIN } from "./damageSteps";
import { resolveGrants } from "./grants";
import { ALL_POWERS } from "../data/powers";
import { ABILITY_DEFS } from "../data/abilities";
import { damageStepsFor, unarmedWeapon } from "./weaponBonuses";
import { CREATION_ITEMS } from "../constants/items";

describe("stepDamage — linhas do livro", () => {
  it("sobe um passo dentro da faixa comum", () => {
    expect(stepDamage("1d6", 1)).toBe("1d8");
    expect(stepDamage("1d8", 1)).toBe("1d10");
    expect(stepDamage("1d10", 1)).toBe("1d12");
  });

  // O ponto da matriz: 1d12 NÃO vira 2d6 (que é equivalente a ele), vira 3d6.
  it("a partir de 1d12 o degrau seguinte é 3d6, não 2d6", () => {
    expect(stepDamage("1d12", 1)).toBe("3d6");
    expect(stepDamage("2d6", 1)).toBe("3d6"); // 2d6 está na mesma linha
  });

  it("dois passos batem com o exemplo do livro (1d6→1d10, 1d8→1d12)", () => {
    expect(stepDamage("1d6", 2)).toBe("1d10");
    expect(stepDamage("1d8", 2)).toBe("1d12");
  });

  it("desce passo também", () => {
    expect(stepDamage("1d6", -1)).toBe("1d4");
    expect(stepDamage("1d3", -2)).toBe("1");
  });

  it("linhas altas seguem ramo próprio (2d8 → 3d8, não 3d6)", () => {
    expect(stepDamage("2d8", 1)).toBe("3d8");
    expect(stepDamage("2d10", 1)).toBe("3d10");
  });

  it("preserva o modificador fixo da notação", () => {
    expect(stepDamage("1d8+2", 1)).toBe("1d10+2");
  });

  it("passo 0 não mexe", () => {
    expect(stepDamage("1d8", 0)).toBe("1d8");
  });

  it("dado fora da tabela volta inalterado, em vez de inventar degrau", () => {
    expect(temPassos("7d13")).toBe(false);
    expect(stepDamage("7d13", 1)).toBe("7d13");
  });

  it("passo além da faixa do livro satura no extremo", () => {
    expect(stepDamage("1d6", 99)).toBe(stepDamage("1d6", PASSO_MAX));
    expect(stepDamage("1d6", -99)).toBe(stepDamage("1d6", PASSO_MIN));
  });
});

const abilityDefs = {
  ...Object.fromEntries(
    Object.entries(ABILITY_DEFS).map(([id, a]) => [id, { grants: a.grants, type: a.type }])
  ),
  ...Object.fromEntries(ALL_POWERS.map((p) => [p.id, { grants: p.grants, type: p.activation }])),
};

function resolver(ids: string[], ligados: string[] = ids, categoryCounts = {}) {
  return resolveGrants(
    ids.map((id) => ({ type: "ability" as const, abilityId: id })),
    { level: 10, abilityDefs, activeToggles: ligados, categoryCounts }
  );
}

describe("poderes que movem passos", () => {
  const florete = CREATION_ITEMS["Florete"]; // leve/ágil, 1d6
  const montante = CREATION_ITEMS["Montante"]; // duas mãos, fora de light-melee

  it("Touché sobe um passo só em arma leve/ágil, e só ligado", () => {
    const desligado = resolver(["bucaneiro-touche"], []);
    expect(damageStepsFor(florete, desligado.damageSteps)).toBe(0);

    const ligado = resolver(["bucaneiro-touche"]);
    expect(damageStepsFor(florete, ligado.damageSteps)).toBe(1);
    expect(damageStepsFor(montante, ligado.damageSteps)).toBe(0);
  });

  it("Chave sobe o desarmado, não a arma empunhada", () => {
    const r = resolver(["lutador-chave"]);
    expect(damageStepsFor(unarmedWeapon(), r.damageSteps)).toBe(1);
    expect(damageStepsFor(florete, r.damageSteps)).toBe(0);
  });

  it("Corpo Aberrante escala com os poderes da Tormenta", () => {
    // base 1, +1 a cada 4 OUTROS poderes da categoria.
    const com1 = resolver(["corpo-aberrante"], [], { tormenta: 1 });
    const com5 = resolver(["corpo-aberrante"], [], { tormenta: 5 });
    expect(damageStepsFor(unarmedWeapon(), com1.damageSteps)).toBe(1);
    expect(damageStepsFor(unarmedWeapon(), com5.damageSteps)).toBe(2);
  });

  it("Corpo Aberrante é passivo: vale sem toggle", () => {
    const r = resolver(["corpo-aberrante"], [], { tormenta: 1 });
    expect(r.damageSteps.length).toBe(1);
  });
});

describe("passo aplicado ao dado da arma", () => {
  it("Florete 1d6 com Touché rola 1d8", () => {
    const florete = CREATION_ITEMS["Florete"];
    const r = resolver(["bucaneiro-touche"]);
    const passos = damageStepsFor(florete, r.damageSteps);
    expect(stepDamage(florete.damage!.split(" ")[0], passos)).toBe("1d8");
  });
});
