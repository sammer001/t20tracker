// ============================================================
// TESTES — o card do poder conta QUAIS são os requisitos
// ============================================================
// A ficha dizia só "pré-requisitos não cumpridos": o jogador via o card
// travado sem nenhuma pista do que faltava.

import { describe, it, expect } from "vitest";
import {
  describePrerequisite,
  describePrerequisites,
  unmetPrerequisites,
  type ValidatorContext,
} from "./prerequisites";
import { buildPickerOptions } from "../ui/pickerOptions";
import { ALL_POWERS, POWER_BY_ID } from "../data/powers";
import { CREATION_ITEMS } from "../constants/items";
import { SKILL_BY_NAME } from "../constants/skills";
import type { PendingChoice } from "../../types/grants";

const ctx = (over: Partial<ValidatorContext> = {}): ValidatorContext => ({
  level: 1,
  finalAttributes: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
  trainedSkills: [],
  acquiredPowerIds: [],
  proficiencies: [],
  ...over,
});

describe("describePrerequisite", () => {
  it("atributo vira nome por extenso", () => {
    expect(describePrerequisite({ type: "attribute", attr: "str", min: 2 })).toBe("Força 2+");
  });
  it("perícia, nível e proficiência", () => {
    expect(describePrerequisite({ type: "skill", skillId: "Luta" })).toBe("treinado em Luta");
    expect(describePrerequisite({ type: "level", min: 5 })).toBe("5º nível");
    expect(describePrerequisite({ type: "proficiency", proficiencyId: "martial-weapons" })).toBe(
      "proficiência em Armas Marciais"
    );
  });
  it("poder é citado pelo NOME, não pelo id", () => {
    expect(describePrerequisite({ type: "power", powerId: "atletico" })).toBe("poder Atlético");
  });
  it("listas usam 'ou'", () => {
    expect(describePrerequisite({ type: "skillAnyOf", skillIds: ["Misticismo", "Religião"] })).toBe(
      "treinado em Misticismo ou Religião"
    );
  });
  it("devoção genérica e específica", () => {
    expect(describePrerequisite({ type: "devotion" })).toBe("ser devoto de uma divindade");
    expect(describePrerequisite({ type: "devotion", deities: ["khalmyr"] })).toBe("devoto de Khalmyr");
  });
  it("conjuração e círculo", () => {
    expect(describePrerequisite({ type: "spellcasting" })).toBe("saber lançar magias");
    expect(describePrerequisite({ type: "spellCircle", min: 2 })).toBe(
      "lançar magias de 2º círculo"
    );
  });
  it("contagem por categoria", () => {
    expect(describePrerequisite({ type: "categoryCount", category: "tormenta", min: 3 })).toBe(
      "3 outros poderes da Tormenta"
    );
  });

  it("todo pré-requisito do catálogo produz texto não vazio", () => {
    for (const p of ALL_POWERS) {
      for (const req of p.prerequisites) {
        expect(describePrerequisite(req), `${p.id}/${req.type}`).not.toBe("");
      }
    }
  });
});

describe("unmetPrerequisites", () => {
  it("lista só o que falta", () => {
    // Disparo Preciso: Des 1 + Estilo de Disparo OU de Arremesso.
    const id = "disparo-preciso";
    expect(POWER_BY_ID[id]).toBeDefined();
    const semNada = unmetPrerequisites(id, ctx());
    expect(semNada.length).toBeGreaterThan(0);
    const comTudo = unmetPrerequisites(
      id,
      ctx({
        finalAttributes: { str: 0, dex: 3, con: 0, int: 0, wis: 0, cha: 0 },
        acquiredPowerIds: ["estilo-de-disparo"],
      })
    );
    expect(comTudo).toEqual([]);
  });

  it("Atlético sem Força suficiente diz exatamente o que falta", () => {
    expect(unmetPrerequisites("atletico", ctx())).toEqual(["Força 2+"]);
  });
});

describe("o picker leva o texto para o card", () => {
  const choice: PendingChoice = {
    choiceId: "teste",
    pick: 1,
    remaining: 1,
    options: [{ type: "ability", abilityId: "atletico" }],
  };
  const catalogs = { items: CREATION_ITEMS as never, powers: ALL_POWERS, skills: SKILL_BY_NAME };

  it("card travado explica o motivo em vez do texto genérico", () => {
    const [vm] = buildPickerOptions(
      choice,
      catalogs,
      [],
      () => false,
      () => false,
      (id) => ({ all: describePrerequisites(id), unmet: unmetPrerequisites(id, ctx()) })
    );
    expect(vm.state).toBe("lockedPrereq");
    expect(vm.reason).toBe("falta: Força 2+");
    expect(vm.requirements).toEqual(["Força 2+"]);
  });

  it("card disponível também mostra o que o poder exige", () => {
    const [vm] = buildPickerOptions(
      choice,
      catalogs,
      [],
      () => true,
      () => false,
      (id) => ({ all: describePrerequisites(id), unmet: [] })
    );
    expect(vm.state).toBe("available");
    expect(vm.requirements).toEqual(["Força 2+"]);
    expect(vm.reason).toBeUndefined();
  });

  it("poder sem pré-requisito não ganha linha de requisitos", () => {
    const semReq: PendingChoice = {
      ...choice,
      options: [{ type: "ability", abilityId: "treinamento-em-pericia" }],
    };
    const [vm] = buildPickerOptions(
      semReq,
      catalogs,
      [],
      () => true,
      () => false,
      (id) => ({ all: describePrerequisites(id), unmet: [] })
    );
    expect(vm.requirements).toBeUndefined();
  });
});
