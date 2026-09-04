// ============================================================
// TESTES — poderes/habilidades ligados à fiação de combate
// ============================================================
// A varredura achou 48 entradas prometendo número de combate com grants
// vazios. Estas são as que o vocabulário atual já expressa. O teste que mais
// importa é o primeiro: poder ATIVO não pode valer sem o toggle — sem o
// marcador `activation`, um poder de 2 PM aplicaria o bônus o tempo todo,
// que é pior que a lacuna que estávamos fechando.

import { describe, it, expect } from "vitest";
import { T, totalFor } from "./modifiers";
import { resolveGrants } from "./grants";
import { ABILITY_DEFS } from "../data/abilities";
import { ALL_POWERS } from "../data/powers";
import { attackModifiers, critProfile, damageDiceFor, damageModifiers, damageStepsFor } from "./weaponBonuses";
import { stepDamage } from "./damageSteps";
import { CREATION_ITEMS } from "../constants/items";

const abilityDefs = {
  ...Object.fromEntries(
    Object.entries(ABILITY_DEFS).map(([id, a]) => [id, { grants: a.grants, type: a.type }])
  ),
  ...Object.fromEntries(ALL_POWERS.map((p) => [p.id, { grants: p.grants, type: p.activation }])),
};

const MODS = { str: 2, dex: 3, con: 1, int: 0, wis: 1, cha: 3 };
const espada = CREATION_ITEMS["Espada Longa"];
const arco = CREATION_ITEMS["Arco Longo"];
const florete = CREATION_ITEMS["Florete"];

function resolver(id: string, ligado: boolean, level = 5) {
  return resolveGrants([{ type: "ability", abilityId: id }], {
    level,
    abilityDefs,
    activeToggles: ligado ? [id] : [],
  });
}

describe("poder ativo respeita o toggle", () => {
  const ativos = [
    "mira-apurada",
    "bucaneiro-en-garde",
    "cavaleiro-investida-destruidora",
    "paladino-julgamento-vindicacao",
    "thwor-furia-divina",
    "arsenal-sangue-de-ferro",
    "azgher-espada-solar",
    "presas-primordiais",
    "arsenal-conjurar-arma",
    "khalmyr-dom-da-verdade",
    "khalmyr-espada-justiceira",
    "sszzaas-presas-venenosas",
    "furia",
    "ladino-ataque-furtivo",
    "ataque-poderoso",
    "disparo-rapido",
    "barbaro-investida-imprudente",
    "lutador-golpe-imprudente",
    "paladino-bloqueio-divino",
    "paladino-investida-sagrada",
  ];

  for (const id of ativos) {
    it(`${id} não age desligado`, () => {
      const r = resolver(id, false);
      expect(r.attackBonuses).toEqual([]);
      expect(r.damageBonuses).toEqual([]);
      expect(r.damageDiceBonuses).toEqual([]);
      expect(r.critModifiers).toEqual([]);
      expect(r.naturalWeapons).toEqual([]);
    });
  }
});

describe("valores de cada poder ligado", () => {
  it("Fúria Divina: +2 ataque e +2 dano, só corpo a corpo", () => {
    const r = resolver("thwor-furia-divina", true);
    expect(attackModifiers(espada, MODS, r.attackBonuses)).toEqual([{ label: "poder", value: 2 }]);
    expect(attackModifiers(arco, MODS, r.attackBonuses)).toEqual([]);
    expect(damageModifiers(arco, MODS, r.damageBonuses)).toEqual([]);
  });

  it("Sangue de Ferro: +2 dano em qualquer arma, mais RD 5", () => {
    const r = resolver("arsenal-sangue-de-ferro", true);
    expect(damageModifiers(arco, MODS, r.damageBonuses)).toEqual([{ label: "poder", value: 2 }]);
    expect(totalFor(r.modifiers, T.resistance("geral"))).toBe(5);
  });

  it("Espada Solar: +1d6 corpo a corpo", () => {
    const r = resolver("azgher-espada-solar", true);
    expect(damageDiceFor(espada, r.damageDiceBonuses)).toEqual(["1d6"]);
    expect(damageDiceFor(arco, r.damageDiceBonuses)).toEqual([]);
  });

  it("Presas Primordiais: vira arma natural rolável", () => {
    const r = resolver("presas-primordiais", true);
    expect(r.naturalWeapons).toHaveLength(1);
    expect(r.naturalWeapons[0].name).toBe("Presas");
  });

  it("Mira Apurada: +2 ataque e margem, só à distância", () => {
    const r = resolver("mira-apurada", true);
    expect(attackModifiers(arco, MODS, r.attackBonuses)).toEqual([{ label: "poder", value: 2 }]);
    expect(attackModifiers(espada, MODS, r.attackBonuses)).toEqual([]);
    // Arco Longo é margem 19 de fábrica; com o poder vai a 17.
    expect(critProfile(arco, r.critModifiers).margin).toBe(18);
    expect(critProfile(espada, r.critModifiers).margin).toBe(espada.critMargin);
  });

  it("En Garde: margem +2 em arma leve/ágil e +2 de Defesa", () => {
    const r = resolver("bucaneiro-en-garde", true);
    expect(critProfile(florete, r.critModifiers).margin).toBe(16); // 18 de fábrica
    expect(critProfile(espada, r.critModifiers).margin).toBe(19);  // fora do grupo
    expect(totalFor(r.modifiers, T.defense)).toBe(2);
  });

  it("Investida Destruidora: +2d8", () => {
    const r = resolver("cavaleiro-investida-destruidora", true);
    expect(damageDiceFor(espada, r.damageDiceBonuses)).toEqual(["2d8"]);
  });

  it("Vindicação: +1 ataque e +1d8 dano", () => {
    const r = resolver("paladino-julgamento-vindicacao", true);
    expect(attackModifiers(espada, MODS, r.attackBonuses)).toEqual([{ label: "poder", value: 1 }]);
    expect(damageDiceFor(espada, r.damageDiceBonuses)).toEqual(["1d8"]);
  });

  it("Conjurar Arma (Arsenal): +1 ataque e dano, corpo a corpo ou arremesso", () => {
    const r = resolver("arsenal-conjurar-arma", true);
    expect(attackModifiers(espada, MODS, r.attackBonuses)).toEqual([{ label: "poder", value: 1 }]);
    // Espada Longa é corpo a corpo: soma Força (MODS.str=2) além do poder.
    expect(damageModifiers(espada, MODS, r.damageBonuses)).toEqual([
      { label: "For", value: 2 },
      { label: "poder", value: 1 },
    ]);
    expect(attackModifiers(arco, MODS, r.attackBonuses)).toEqual([]);
  });

  it("Dom da Verdade (Khalmyr): +5 Intuição e Percepção", () => {
    const r = resolver("khalmyr-dom-da-verdade", true);
    expect(totalFor(r.modifiers, T.skill("Intuição"))).toBe(5);
    expect(totalFor(r.modifiers, T.skill("Percepção"))).toBe(5);
  });

  it("Espada Justiceira (Khalmyr): dano sobe um passo no corpo a corpo", () => {
    const r = resolver("khalmyr-espada-justiceira", true);
    const passos = damageStepsFor(espada, r.damageSteps);
    expect(stepDamage(espada.damage!.split(" ")[0], passos)).toBe("1d10");
    expect(damageStepsFor(arco, r.damageSteps)).toBe(0);
  });

  it("Presas Venenosas (Sszzaas): +1d12 no corpo a corpo", () => {
    const r = resolver("sszzaas-presas-venenosas", true);
    expect(damageDiceFor(espada, r.damageDiceBonuses)).toEqual(["1d12"]);
    expect(damageDiceFor(arco, r.damageDiceBonuses)).toEqual([]);
  });

  it("Fúria (Bárbaro): +2 ataque e dano corpo a corpo", () => {
    const r = resolver("furia", true);
    expect(attackModifiers(espada, MODS, r.attackBonuses)).toEqual([{ label: "poder", value: 2 }]);
    expect(damageModifiers(arco, MODS, r.damageBonuses)).toEqual([]);
  });

  it("Ataque Furtivo (Ladino): progressão de +1d6 a cada 4 níveis", () => {
    expect(damageDiceFor(espada, resolver("ladino-ataque-furtivo", true, 1).damageDiceBonuses)).toEqual(["1d6"]);
    expect(damageDiceFor(espada, resolver("ladino-ataque-furtivo", true, 5).damageDiceBonuses)).toEqual(["2d6"]);
    expect(damageDiceFor(espada, resolver("ladino-ataque-furtivo", true, 17).damageDiceBonuses)).toEqual(["5d6"]);
  });

  it("Ataque Poderoso: -2 ataque, +5 dano, só corpo a corpo", () => {
    const r = resolver("ataque-poderoso", true);
    expect(attackModifiers(espada, MODS, r.attackBonuses)).toEqual([{ label: "poder", value: -2 }]);
    expect(attackModifiers(arco, MODS, r.attackBonuses)).toEqual([]);
    expect(damageModifiers(espada, MODS, r.damageBonuses)).toEqual([
      { label: "For", value: 2 },
      { label: "poder", value: 5 },
    ]);
    expect(damageModifiers(arco, MODS, r.damageBonuses)).toEqual([]);
  });

  it("Disparo Rápido: -2 em todos os testes de ataque", () => {
    const r = resolver("disparo-rapido", true);
    expect(attackModifiers(arco, MODS, r.attackBonuses)).toEqual([{ label: "poder", value: -2 }]);
    expect(attackModifiers(espada, MODS, r.attackBonuses)).toEqual([{ label: "poder", value: -2 }]);
  });

  it("Investida Imprudente (Bárbaro): -5 Defesa, +1d12 dano", () => {
    const r = resolver("barbaro-investida-imprudente", true);
    expect(totalFor(r.modifiers, T.defense)).toBe(-5);
    expect(damageDiceFor(espada, r.damageDiceBonuses)).toEqual(["1d12"]);
  });

  it("Golpe Imprudente (Lutador): -5 Defesa", () => {
    const r = resolver("lutador-golpe-imprudente", true);
    expect(totalFor(r.modifiers, T.defense)).toBe(-5);
  });

  it("Bloqueio Divino (Paladino): +5 Defesa só empunhando escudo", () => {
    const r = resolver("paladino-bloqueio-divino", true);
    expect(totalFor(r.modifiers, T.defense)).toBe(0);
  });

  it("Investida Sagrada (Paladino): +1d8 dano", () => {
    const r = resolver("paladino-investida-sagrada", true);
    expect(damageDiceFor(espada, r.damageDiceBonuses)).toEqual(["1d8"]);
  });
});

describe("poder passivo não precisa de toggle", () => {
  it("Lutador de Chão dá +2 em derrubar sem estar ligado", () => {
    const r = resolver("lutador-lutador-de-chao", false);
    expect(r.maneuverBonuses).toEqual([{ maneuver: "derrubar", value: 2 }]);
  });

  // O escudeiro é um NPC, mas os dois números são do CAVALEIRO — mesmo padrão
  // do Pajem (+2 em Diplomacia). O "1 PM para montar sem ação" fica de fora:
  // é economia de ação, não valor de ficha.
  it("Escudeiro (Cavaleiro): +1 de dano sempre, +1 de Defesa só com armadura", () => {
    const r = resolver("cavaleiro-escudeiro", false);
    // Corpo a corpo já traz o mod de Força; o +1 do escudeiro entra ao lado.
    expect(damageModifiers(espada, MODS, r.damageBonuses)).toEqual([
      { label: "For", value: 2 },
      { label: "poder", value: 1 },
    ]);
    // "com suas armas", sem escopo: vale também no arco, que não soma Força.
    expect(damageModifiers(arco, MODS, r.damageBonuses)).toEqual([{ label: "poder", value: 1 }]);
    // O +1 da Defesa não entra solto: fica como condicional, para a fase de
    // condições decidir olhando a armadura equipada.
    expect(totalFor(r.modifiers, T.defense)).toBe(0);
    expect(r.conditionals).toEqual([
      { when: "com-armadura", grants: [{ type: "defense", value: 1 }] },
    ]);
  });
});

// ─── Ofertas de UMA rolagem (Grant 'rollOption') ─────────────
// O contrato que importa aqui é o ESCOPO: a oferta tem de nomear em que
// perícias vale. Uma oferta sem escopo correto vira bônus em teste que o poder
// não alcança — e como ela não passa por `modifiers`, nenhum outro teste
// pegaria isso.
describe("bônus opcional de uma rolagem", () => {
  function opcoes(id: string) {
    return resolver(id, false).rollOptions;
  }

  it("Busca Interior: +Sabedoria em qualquer perícia, 1 PM", () => {
    expect(opcoes("busca-interior")).toEqual([
      { id: "busca-interior", label: "Busca Interior", skills: "*", value: { attr: "wis" }, pmCost: 1 },
    ]);
  });

  it("Corpo Fechado: +Constituição só nas três resistências, 1 PM", () => {
    const [o] = opcoes("lutador-corpo-fechado");
    expect(o.skills).toEqual(["Fortitude", "Reflexos", "Vontade"]);
    expect(o.value).toEqual({ attr: "con" });
    expect(o.pmCost).toBe(1);
  });

  it("Invencível: +Força nas perícias de Carisma, 2 PM", () => {
    const [o] = opcoes("lutador-invencivel");
    expect(o.value).toEqual({ attr: "str" });
    expect(o.pmCost).toBe(2);
    // O escopo vem de porAtributo("cha"): tem de conter as de Carisma e
    // NENHUMA de outro atributo — é o que impede o +Força de vazar para
    // Fortitude (con) ou Furtividade (dex).
    expect(o.skills).toContain("Diplomacia");
    expect(o.skills).toContain("Enganação");
    expect(o.skills).not.toContain("Fortitude");
    expect(o.skills).not.toContain("Furtividade");
  });

  it("Força Indomável: +nível nas perícias de Força", () => {
    const [o] = opcoes("barbaro-forca-indomavel");
    expect(o.value).toEqual({ porNivel: 1 });
    expect(o.skills).toContain("Atletismo");
    expect(o.skills).not.toContain("Acrobacia"); // dex, não str
  });

  it("uma oferta NÃO vira modificador da ficha", () => {
    // O ponto central do desenho: se ela entrasse em `modifiers`, o bônus
    // valeria sempre — que é exatamente o poder que o jogador não comprou.
    const r = resolver("busca-interior", false);
    expect(totalFor(r.modifiers, T.skill("Diplomacia"))).toBe(0);
    expect(r.modifiers).toEqual([]);
  });
});
