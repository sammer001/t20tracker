// ============================================================
// TESTES DE CARACTERIZAÇÃO — personagens de referência
// ============================================================
// Rede de segurança para a remoção do motor legado (hooks/useCharacterStats +
// lib/utils/character-calculator). Enquanto os dois motores coexistem, a ficha
// mistura números dos dois; apagar o legado só é seguro se houver algo fixando
// o que os números DEVEM ser.
//
// REGRA DESTE ARQUIVO: todo valor esperado abaixo é calculado À MÃO a partir da
// regra do livro e escrito com a conta à vista. Nenhum foi lido da saída do
// código — o código é exatamente o que está sob suspeita, e um teste de
// caracterização que copia o comportamento atual apenas carimba o bug.
//
// Fontes (livro base, Drive do autor):
//   Classes/README — "Subindo de Nível: PV aumentam conforme classe +
//     Constituição (mínimo 1 PV); PM aumentam conforme classe + atributo-chave"
//   Classes/README — tabela: Arcanista PV 8 / PM 6 · Bárbaro 24 / 3 ·
//     Guerreiro 20 / 3
//   02-criacao-personagens/07-toques-finais — "Defesa = 10 + Destreza +
//     Bônus de Armadura + Bônus de Escudo"; deslocamento padrão 9 metros
//
// Todos os personagens aqui são de tamanho Médio, que o livro define como "não
// recebe modificadores por tamanho" — assim a caracterização não fica refém da
// questão em aberto sobre tamanho afetar (ou não) a Defesa.

import { describe, it, expect } from "vitest";
import { deriveCharacter, type DeriveInput } from "./character";
import type { AttrKey } from "../../types/grants";

type Atributos = Record<AttrKey, number>;

/** Pontuações que dão exatamente os modificadores pedidos (mod = (v−10)/2). */
function pontuacoes(mods: Partial<Atributos>): Atributos {
  const base: Atributos = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
  for (const [k, m] of Object.entries(mods)) base[k as AttrKey] = 10 + 2 * (m as number);
  return base;
}

function ficha(over: Partial<DeriveInput>): DeriveInput {
  return {
    baseScores: pontuacoes({}),
    level: 1,
    pmClasses: [],
    pmAttr: "int",
    grants: [],
    resolvedChoices: {},
    trainedSkills: new Set<string>(),
    inventory: [],
    tibares: 0,
    hasMochila: false,
    equippedArmor: null,
    equippedShield: null,
    size: "Médio",
    ...over,
  } as DeriveInput;
}

describe("caracterização: Arcanista 1º nível, Con +0, Int +3", () => {
  const d = deriveCharacter(ficha({
    baseScores: pontuacoes({ con: 0, int: 3, dex: 1 }),
    level: 1,
    pvClasses: [{ pvBase: 8, pvPerLevel: 2, level: 1 }],
    pmClasses: [{ pmPerLevel: 6, level: 1 }],
    pmAttr: "int",
  }));

  it("PV = 8 (inicial) + 0 (Con) = 8", () => expect(d.maxPv).toBe(8));
  it("PM = 1 × (6 + 3) = 9", () => expect(d.maxPm).toBe(9));
  it("Defesa = 10 + 1 (Des) + 0 (sem armadura) = 11", () => expect(d.defense).toBe(11));
  it("deslocamento padrão = 9 m", () => expect(d.displacement.walk).toBe(9));
});

describe("caracterização: Arcanista 5º nível, Con +2, Int +3", () => {
  const d = deriveCharacter(ficha({
    baseScores: pontuacoes({ con: 2, int: 3, dex: 1 }),
    level: 5,
    pvClasses: [{ pvBase: 8, pvPerLevel: 2, level: 5 }],
    pmClasses: [{ pmPerLevel: 6, level: 5 }],
    pmAttr: "int",
  }));

  // É aqui que a regra antiga e a do livro divergem: valiam 18 e 33.
  it("PV = (8+2) + 4 × (2+2) = 26", () => expect(d.maxPv).toBe(26));
  it("PM = 5 × (6+3) = 45", () => expect(d.maxPm).toBe(45));
  it("Defesa = 10 + 1 (Des) = 11 — nível não entra na Defesa", () =>
    expect(d.defense).toBe(11));
});

describe("caracterização: Bárbaro 10º nível, Con +4, For +4", () => {
  const d = deriveCharacter(ficha({
    baseScores: pontuacoes({ con: 4, str: 4, dex: 1 }),
    level: 10,
    pvClasses: [{ pvBase: 24, pvPerLevel: 6, level: 10 }],
    pmClasses: [{ pmPerLevel: 3, level: 10 }],
    pmAttr: "str",
  }));

  it("PV = (24+4) + 9 × (6+4) = 118", () => expect(d.maxPv).toBe(118));
  it("PM = 10 × (3+4) = 70", () => expect(d.maxPm).toBe(70));
});

describe("caracterização: Guerreiro 3º nível, Con +3, armadura e escudo", () => {
  const d = deriveCharacter(ficha({
    baseScores: pontuacoes({ con: 3, str: 3, dex: 2 }),
    level: 3,
    pvClasses: [{ pvBase: 20, pvPerLevel: 5, level: 3 }],
    pmClasses: [{ pmPerLevel: 3, level: 3 }],
    pmAttr: "str",
    // Couro batido (+2) e escudo leve (+1): a conta da Defesa é do livro —
    // 10 + Destreza + armadura + escudo. Sem proficiência no meio.
    equippedArmor: { defenseBonus: 2, armorPenalty: 0, armorCategory: "leve" },
    equippedShield: { defenseBonus: 1, armorPenalty: 0, armorCategory: "escudo" },
  }));

  it("PV = (20+3) + 2 × (5+3) = 39", () => expect(d.maxPv).toBe(39));
  it("PM = 3 × (3+3) = 18", () => expect(d.maxPm).toBe(18));
  it("Defesa = 10 + 2 (Des) + 2 (armadura) + 1 (escudo) = 15", () =>
    expect(d.defense).toBe(15));
});

describe("caracterização: perícias seguem meio nível + atributo + treino", () => {
  // Livro, tabela de progressão: 1º nível +2/+0 (treinada/não treinada),
  // 2º +3/+1, 4º +4/+2, 6º +5/+3 — ou seja, +2 de treino mais metade do nível.
  const d = deriveCharacter(ficha({
    baseScores: pontuacoes({ str: 3, dex: 1 }),
    level: 6,
    pvClasses: [{ pvBase: 20, pvPerLevel: 5, level: 6 }],
    pmClasses: [{ pmPerLevel: 3, level: 6 }],
    pmAttr: "str",
    trainedSkills: new Set(["Luta"]),
  }));

  it("treinada: 3 (meio nível) + 2 (treino) + 3 (For) = 8", () =>
    expect(d.skillModifiers["Luta"]).toBe(8));
  it("não treinada: 3 (meio nível) + 1 (Des) + 0 = 4", () =>
    expect(d.skillModifiers["Pontaria"]).toBe(4));
});

describe("caracterização: penalidade de armadura atinge só as perícias do livro", () => {
  // "As perícias que sofrem penalidade de armadura são: Acrobacia, Atletismo
  // (apenas para nadar), Furtividade, Ladinagem." — Capítulo 2: Perícias.
  //
  // Guerreiro 8º nível, For +1, Des +1, de brunea (penalidade 2) e escudo
  // leve (1) — penalidade combinada de 3. Meio nível = 4.
  const d = deriveCharacter(ficha({
    baseScores: pontuacoes({ str: 1, dex: 1, con: 2 }),
    level: 8,
    pvClasses: [{ pvBase: 20, pvPerLevel: 5, level: 8 }],
    pmClasses: [{ pmPerLevel: 3, level: 8 }],
    pmAttr: "str",
    equippedArmor: { defenseBonus: 5, armorPenalty: 2, armorCategory: "pesada" },
    equippedShield: { defenseBonus: 1, armorPenalty: 1, armorCategory: "escudo" },
  }));

  it("Furtividade SOFRE: 4 + 1 (Des) − 3 = 2", () =>
    expect(d.skillModifiers["Furtividade"]).toBe(2));
  it("Acrobacia SOFRE: 4 + 1 (Des) − 3 = 2", () =>
    expect(d.skillModifiers["Acrobacia"]).toBe(2));

  // Estas cinco eram penalizadas indevidamente: o código usava "é perícia de
  // Força ou Destreza?" no lugar da lista do livro. Um guerreiro de armadura
  // tinha ataque e iniciativa reduzidos sem que a regra mandasse.
  it("Luta NÃO sofre: 4 + 1 (For) = 5", () =>
    expect(d.skillModifiers["Luta"]).toBe(5));
  it("Pontaria NÃO sofre: 4 + 1 (Des) = 5", () =>
    expect(d.skillModifiers["Pontaria"]).toBe(5));
  it("Iniciativa NÃO sofre: 4 + 1 (Des) = 5", () =>
    expect(d.skillModifiers["Iniciativa"]).toBe(5));
  it("Cavalgar NÃO sofre: 4 + 1 (Des) = 5", () =>
    expect(d.skillModifiers["Cavalgar"]).toBe(5));
  it("Atletismo NÃO sofre — o livro só o penaliza para nadar, e o motor não " +
     "tem granularidade de uso (ver skills.ts)", () =>
    expect(d.skillModifiers["Atletismo"]).toBe(5));
});
