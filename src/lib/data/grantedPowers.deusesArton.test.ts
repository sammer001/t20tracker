// ============================================================
// TESTES — poderes concedidos de Deuses de Arton
// ============================================================
// Três pontas, como nas levas de Heróis de Arton: o poder existe e está
// etiquetado com o suplemento certo; ele aparece na lista do deus certo (o
// picker de devoção só mostra `Divindade.poderesConcedidos`); e o que promete
// um número na descrição entrega esse número na ficha.

import { describe, it, expect } from "vitest";
import { deriveCharacter } from "../engine/character";
import { ALL_POWERS } from "./powers";
import { GRANTED_POWERS, GRANTED_POWER_BY_ID } from "./grantedPowers";
import { ABILITY_DEFS } from "./abilities";
import { DIVINDADES, DIVINDADE_BY_ID } from "./divindades";
import { CREATION_ITEMS } from "../constants/items";
import { damageDiceFor, damageModifiers } from "../engine/weaponBonuses";
import type { Grant } from "../../types/grants";

const LIVRO = "Deuses de Arton";
const novos = GRANTED_POWERS.filter((p) => p.supplementSource === LIVRO);

// Deriva um personagem cujos ÚNICOS grants são os do poder concedido.
function der(powerId: string | null, toggles?: string[]) {
  const level = 5;
  return deriveCharacter({
    baseScores: { str: 14, dex: 14, con: 14, int: 14, wis: 18, cha: 14 },
    level,
    pmClasses: [{ pmPerLevel: 3, level }],
    pmAttr: "wis",
    grants: powerId ? GRANTED_POWER_BY_ID[powerId].grants : ([] as Grant[]),
    resolvedChoices: {},
    trainedSkills: new Set(),
    inventory: [],
    tibares: 0,
    hasMochila: false,
    powerCatalog: ALL_POWERS,
    activeToggles: toggles,
  });
}
const base = der(null);
const delta = (id: string, skill: string, toggles?: string[]) =>
  der(id, toggles).skillModifiers[skill] - base.skillModifiers[skill];

describe("Deuses de Arton — catálogo", () => {
  it("os 75 poderes do capítulo entraram, todos etiquetados com o suplemento", () => {
    expect(novos).toHaveLength(75);
    for (const p of novos) expect(p.supplementSource, p.id).toBe(LIVRO);
  });

  it("o Livro Básico continua sem etiqueta (ausente = core)", () => {
    const core = GRANTED_POWERS.filter((p) => p.supplementSource === undefined);
    expect(core.length).toBeGreaterThan(50);
  });

  it("ids são únicos em todo o catálogo de concedidos", () => {
    const ids = GRANTED_POWERS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("todo abilityId citado tem definição — senão o grant não resolve nada", () => {
    for (const p of novos) {
      for (const g of p.grants) {
        if (g.type === "ability") expect(ABILITY_DEFS[g.abilityId], `${p.id} → ${g.abilityId}`).toBeDefined();
      }
    }
  });
});

describe("Deuses de Arton — ligação com o panteão", () => {
  // O picker de devoção itera `Divindade.poderesConcedidos`: um poder que não
  // esteja nessa lista existe no catálogo e é inescolhível para sempre.
  it("todo poder novo está na lista de pelo menos um deus", () => {
    const listados = new Set(DIVINDADES.flatMap((d) => d.poderesConcedidos));
    for (const p of novos) expect(listados.has(p.id), `${p.id} fora do panteão`).toBe(true);
  });

  it("nenhum deus aponta para um id órfão", () => {
    for (const d of DIVINDADES) {
      for (const id of d.poderesConcedidos) {
        expect(GRANTED_POWER_BY_ID[id], `${d.id} → ${id}`).toBeDefined();
      }
    }
  });

  it("os 20 deuses maiores receberam a leva", () => {
    for (const d of DIVINDADES) {
      const daLeva = d.poderesConcedidos.filter(
        (id) => GRANTED_POWER_BY_ID[id]?.supplementSource === LIVRO
      );
      expect(daLeva.length, `${d.id} não recebeu poder nenhum da leva`).toBeGreaterThanOrEqual(4);
    }
    expect(DIVINDADES).toHaveLength(20);
  });

  it("poder compartilhado aparece em TODOS os deuses da tabela", () => {
    const esperado: Record<string, string[]> = {
      "alimentar-se-do-pavor": ["kallyadranoch", "megalokk"],
      "alma-de-mudanca": ["thwor", "valkaria"],
      "companheiro-celeste": ["lena", "marah"],
      "imolacao-sagrada": ["azgher", "thyatis"],
      "jurista-divino": ["khalmyr", "lin-wu"],
      "magia-piedosa": ["lena", "thyatis"],
      "o-dobro-ou-nada": ["hyninn", "nimb"],
      "o-sol-que-nos-aquece": ["allihanna", "azgher"],
      "terror-profundo": ["kallyadranoch", "megalokk", "thwor"],
    };
    for (const [pid, deuses] of Object.entries(esperado)) {
      expect(GRANTED_POWER_BY_ID[pid]?.godId, pid).toBe("shared");
      for (const gid of deuses) {
        expect(DIVINDADE_BY_ID[gid]?.poderesConcedidos, `${pid} em ${gid}`).toContain(pid);
      }
    }
  });
});

describe("Deuses de Arton — os números chegam na ficha", () => {
  it("bônus fixos de perícia", () => {
    expect(delta("khalmyr-dom-da-vontade", "Vontade")).toBe(2);
    expect(delta("tanna-toh-perceber-farsas", "Intuição")).toBe(5);
    expect(delta("terror-profundo", "Intimidação")).toBe(2);
  });

  it("Dom da Furtividade soma a SABEDORIA em Furtividade", () => {
    // Sab 18 → +4 na ficha-base destes testes.
    expect(delta("hyninn-dom-da-furtividade", "Furtividade")).toBe(4);
  });

  it("Jurista Divino e Navegador Sagrado trocam o atributo da perícia", () => {
    // Nobreza sai de Int (+2) para Sab (+4); Pilotagem sai de Des (+2) para Sab.
    expect(delta("jurista-divino", "Nobreza")).toBe(2);
    expect(delta("oceano-navegador-sagrado", "Pilotagem")).toBe(2);
  });

  it("Mordida de Víbora entrega a arma natural", () => {
    expect(der("sszzaas-mordida-de-vibora").resolved.naturalWeapons).toContainEqual({
      name: "Mordida",
      damage: "1d6 perf",
      critMultiplier: 2,
    });
  });

  it("Quebrar Encanto entra como bônus de manobra", () => {
    expect(der("khalmyr-quebrar-encanto").resolved.maneuverBonuses).toContainEqual({
      maneuver: "quebrar",
      value: 2,
    });
  });

  it("Armas da Destruição soma no dano e no multiplicador de crítico", () => {
    const d = der("arsenal-armas-da-destruicao");
    const partes = damageModifiers(
      CREATION_ITEMS["Espada Longa"] as never,
      d.modifiers,
      d.resolved.damageBonuses
    );
    expect(partes.some((p) => p.value === 1)).toBe(true);
    expect(d.resolved.critModifiers).toContainEqual({ multiplierBonus: 1 });
  });

  it("os quatro poderes que ensinam magia concedem a magia de verdade", () => {
    const casos: [string, string][] = [
      ["tanna-toh-palavra-de-poder", "comando"],
      ["allihanna-trilha-desimpedida", "caminhos-da-natureza"],
      ["megalokk-chamado-monstruoso", "conjurar-monstro"],
      ["sszzaas-manto-ardiloso", "disfarce-ilusorio"],
    ];
    for (const [pid, spellId] of casos) {
      expect(der(pid).resolved.grantedSpells, pid).toContain(spellId);
    }
  });

  it("Biblioteca Divina abre a escolha de perícia", () => {
    expect(der("tanna-toh-biblioteca-divina").pendingChoices.map((c) => c.choiceId)).toContain(
      "tanna-toh-biblioteca-divina"
    );
  });
});

describe("Deuses de Arton — poderes ATIVOS só valem com o toggle", () => {
  it("Armadura de Ossos: Defesa, Intimidação e RD só com o toggle ligado", () => {
    const off = der("tenebra-armadura-de-ossos");
    const on = der("tenebra-armadura-de-ossos", ["tenebra-armadura-de-ossos"]);
    expect(off.defense - base.defense).toBe(0);
    expect(off.resistances["corte"] ?? 0).toBe(0);
    expect(on.defense - base.defense).toBe(2);
    expect(delta("tenebra-armadura-de-ossos", "Intimidação", ["tenebra-armadura-de-ossos"])).toBe(2);
    expect(on.resistances).toMatchObject({ corte: 5, frio: 5, trevas: 5 });
  });

  it("Pilar de Heredrimm e Barreira de Coral entregam Defesa e RD ligados", () => {
    const pilar = der("khalmyr-pilar-de-heredrimm", ["khalmyr-pilar-de-heredrimm"]);
    expect(pilar.defense - base.defense).toBe(2);
    expect(pilar.resistances["geral"]).toBe(5);
    expect(
      der("oceano-barreira-de-coral", ["oceano-barreira-de-coral"]).defense - base.defense
    ).toBe(5);
  });

  it("Adaga Noturna só vale em arma de PERFURAÇÃO", () => {
    const d = der("tenebra-adaga-noturna", ["tenebra-adaga-noturna"]);
    const dados = (nome: string) =>
      damageDiceFor(
        CREATION_ITEMS[nome] as never,
        d.resolved.damageDiceBonuses,
        d.resolved.damageDiceUpgrades ?? []
      );
    expect(dados("Adaga")).toEqual(["1d6"]);       // 1d4 perf
    expect(dados("Espada Longa")).toEqual([]);     // 1d8 cort
    expect(dados("Clava")).toEqual([]);            // 1d6 cont
  });

  it("Imolação Sagrada só soma o d6 em arma corpo a corpo, e só ligada", () => {
    const off = der("imolacao-sagrada");
    const on = der("imolacao-sagrada", ["imolacao-sagrada"]);
    const dados = (d: typeof on, nome: string) =>
      damageDiceFor(
        CREATION_ITEMS[nome] as never,
        d.resolved.damageDiceBonuses,
        d.resolved.damageDiceUpgrades ?? []
      );
    expect(dados(off, "Espada Longa")).toEqual([]);
    expect(dados(on, "Espada Longa")).toEqual(["1d6"]);
    expect(dados(on, "Arco Longo")).toEqual([]);
  });
});

describe("Deuses de Arton — bônus situacionais", () => {
  it("Mediador da Tempestade e Convicção Ambiciosa não somam fixo", () => {
    const mediador = der("aharadak-mediador-da-tempestade");
    expect(mediador.skillModifiers["Diplomacia"] - base.skillModifiers["Diplomacia"]).toBe(0);
    expect(mediador.situationalBonuses.find((s) => s.when === "alvo-da-tormenta")).toBeDefined();

    const conviccao = der("valkaria-conviccao-ambiciosa");
    expect(conviccao.skillModifiers["Atletismo"] - base.skillModifiers["Atletismo"]).toBe(0);
    expect(
      conviccao.situationalBonuses.find((s) => s.when === "lutando-em-desvantagem")
    ).toBeDefined();
  });
});
