// ============================================================
// TESTES DAS FASES ISOLADAS
// ============================================================
// Este arquivo é o que o corte de `deriveCharacter` comprou. Antes, verificar
// "sobrecarga reduz deslocamento" exigia montar um personagem inteiro — com
// classe, grants, inventário e equipamento — só para chegar a um `if`. Cada
// fase agora tem entrada e saída explícitas e é exercitável sozinha.
//
// A rede de caracterização (caracterizacao.test.ts) continua cobrindo o
// pipeline completo contra os números do livro; estes testes cobrem as
// costuras entre as fases, que é onde um refactor erra.

import { describe, it, expect } from "vitest";
import {
  faseAtributos,
  faseCarga,
  faseEquipamento,
  faseDeslocamento,
} from "./character";
import { emptyResolved } from "./resolved";
import type { Attributes } from "../../types/index";

const MODS = (over: Partial<Attributes> = {}): Attributes =>
  ({ str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0, ...over });

describe("faseAtributos", () => {
  it("em T20 o modificador É o atributo final", () => {
    const r = faseAtributos({ str: 14, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, [], 0);
    expect(r.baseAttributes.str).toBe(2);
    expect(r.finalAttributes.str).toBe(2);
    expect(r.modifiers).toEqual(r.finalAttributes);
  });

  it("a penalidade da Tormenta só atinge Carisma", () => {
    const r = faseAtributos({ str: 14, dex: 10, con: 10, int: 10, wis: 10, cha: 14 }, [], 2);
    expect(r.finalAttributes.cha).toBe(0); // +2 − 2
    expect(r.finalAttributes.str).toBe(2); // intacto
  });
});

describe("faseCarga", () => {
  const input = { size: undefined, hasMochila: false, inventory: [], tibares: 0, level: 1 };

  it("limite é 10 + 2×Força", () => {
    expect(faseCarga(input, MODS({ str: 3 }), []).maxLoad).toBe(16);
  });

  it("Força negativa subtrai 1 por ponto, não 2", () => {
    expect(faseCarga(input, MODS({ str: -1 }), []).maxLoad).toBe(9);
    expect(faseCarga(input, MODS({ str: -1 }), []).maxLoadCeiling).toBe(18);
  });

  it("tamanho não altera a capacidade de carga", () => {
    expect(faseCarga({ ...input, size: "Pequeno" }, MODS({ str: 3 }), []).maxLoad).toBe(16);
  });

  it("mochila soma 2 espaços", () => {
    expect(faseCarga({ ...input, hasMochila: true }, MODS({ str: 3 }), []).maxLoad).toBe(18);
  });

  it("dinheiro pesa: 1.000 T$ = 1 espaço", () => {
    expect(faseCarga({ ...input, tibares: 2000 }, MODS(), []).currentLoad).toBe(2);
  });

  it("montaria, veículo e parceiro não pesam na mochila", () => {
    // A fase declara só o que usa (`spaces` e `category`) — não o item
    // inteiro. Por isso a fixture não precisa inventar nome nem preço.
    const inv = [
      { spaces: 1 },
      { spaces: 20, category: "mount" },
      { spaces: 10, category: "companion" },
    ];
    expect(faseCarga({ ...input, inventory: inv }, MODS(), []).currentLoad).toBe(1);
  });

  it("acima do limite entra em sobrecarga, com penalidade", () => {
    const inv = Array.from({ length: 12 }, () => ({ spaces: 1 }));
    const r = faseCarga({ ...input, inventory: inv }, MODS(), []);
    expect(r.maxLoad).toBe(10);
    expect(r.overloaded).toBe(true);
    expect(r.overloadPenalty).toBe(5);
  });
});

describe("faseEquipamento", () => {
  const couro = { defenseBonus: 2, armorPenalty: 1, armorCategory: "leve" as const };
  const brunea = { defenseBonus: 5, armorPenalty: 2, armorCategory: "pesada" as const };
  const escudo = { defenseBonus: 1, armorPenalty: 1, armorCategory: "escudo" as const };

  it("soma Defesa e penalidade de armadura e escudo", () => {
    const r = faseEquipamento({ equippedArmor: brunea, equippedShield: escudo },
      new Set(["heavy-armor", "shields"]));
    expect(r.armorDefBonus).toBe(6);
    expect(r.armorPenalty).toBe(3);
  });

  it("com proficiência, o ataque não é penalizado", () => {
    const r = faseEquipamento({ equippedArmor: couro, equippedShield: null }, new Set(["light-armor"]));
    expect(r.armorProficient).toBe(true);
    expect(r.attackPenalty).toBe(0);
  });

  it("SEM proficiência, a penalidade também atinge o ataque", () => {
    const r = faseEquipamento({ equippedArmor: brunea, equippedShield: null }, new Set(["light-armor"]));
    expect(r.armorProficient).toBe(false);
    expect(r.attackPenalty).toBe(2);
  });

  it("basta faltar a proficiência de UMA das peças", () => {
    const r = faseEquipamento({ equippedArmor: couro, equippedShield: escudo }, new Set(["light-armor"]));
    expect(r.armorProficient).toBe(false);
  });
});

describe("faseDeslocamento", () => {
  const base = { mods: [], total: emptyResolved(), overloaded: false, armorCategory: undefined };

  it("sem grants, usa o padrão do tamanho", () => {
    expect(faseDeslocamento({ ...base, size: "Médio" }).walk).toBe(9);
  });

  // Este é o teste que o audit citou como exemplo: antes exigia um personagem
  // inteiro para chegar a um `if`.
  it("sobrecarga reduz o deslocamento", () => {
    const r = faseDeslocamento({ ...base, size: "Médio", overloaded: true });
    expect(r.penalty).toBeGreaterThan(0);
    expect(r.walk).toBe(9 - r.penalty);
  });

  it("armadura pesada reduz igual à sobrecarga", () => {
    const r = faseDeslocamento({ ...base, size: "Médio", armorCategory: "pesada" });
    expect(r.walk).toBe(9 - r.penalty);
  });

  it("as duas juntas não penalizam em dobro", () => {
    const so = faseDeslocamento({ ...base, size: "Médio", overloaded: true });
    const ambas = faseDeslocamento({ ...base, size: "Médio", overloaded: true, armorCategory: "pesada" });
    expect(ambas.walk).toBe(so.walk);
  });

  it("quem ignora a penalidade de carga anda solto mesmo sobrecarregado", () => {
    const total = emptyResolved();
    total.movementIgnoresLoad.add("walk");
    const r = faseDeslocamento({ ...base, total, size: "Médio", overloaded: true });
    expect(r.ignoresPenalty).toBe(true);
    expect(r.penalty).toBe(0);
    expect(r.walk).toBe(9);
  });
});
