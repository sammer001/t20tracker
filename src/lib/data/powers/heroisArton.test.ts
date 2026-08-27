// ============================================================
// TESTES — poderes novos de Heróis de Arton
// ============================================================
// Não basta o poder existir no catálogo: ele precisa aparecer no picker certo,
// ser gated pelo pré-requisito certo e mexer nos números da ficha. Estes
// testes cobrem as três pontas para a leva de Heróis de Arton (raça, combate,
// arcanista, bucaneiro e ladino).

import { describe, it, expect } from "vitest";
import { deriveCharacter } from "../../engine/character";
import { ALL_POWERS, POWER_BY_ID } from "./index";
import { RACE_POWERS } from "./race";
import { GROUP_POWERS } from "./group";
import { validatePrerequisites, describePrerequisites, type ValidatorContext } from "../../utils/prerequisites";
import { resolveEntityQuery } from "../../engine/queryResolver";
import { buildPickerOptions } from "../../ui/pickerOptions";
import { CREATION_ITEMS } from "../../constants/items";
import { SKILL_BY_NAME } from "../../constants/skills";
import { SPELLS } from "../../constants/spells";
import { damageModifiers, attackModifiers } from "../../engine/weaponBonuses";
import type { Grant } from "../../../types/grants";

const CHOICE = "classe-poder-nivel-2";

function derive(powerId: string, opts: { level?: number; extra?: Record<string, Grant[]> } = {}) {
  const level = opts.level ?? 5;
  return deriveCharacter({
    baseScores: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 },
    level,
    pmClasses: [{ pmPerLevel: 3, level }],
    pmAttr: "int",
    grants: [
      { type: "choice", choiceId: CHOICE, pick: 1, options: [], query: { entity: "power" } } as Grant,
    ],
    resolvedChoices: { [CHOICE]: [{ type: "ability", abilityId: powerId }], ...(opts.extra ?? {}) },
    trainedSkills: new Set(),
    inventory: [],
    tibares: 0,
    hasMochila: false,
    powerCatalog: ALL_POWERS,
  });
}

function base(level = 5) {
  return derive("__nenhum__", { level });
}

// Variante multi-poder: a 4ª leva tem escalas que dependem de OUTROS poderes
// da mesma categoria (Bolsões Insanos, Carapaça Corrompida, Simetria Radial),
// então o helper precisa aceitar uma lista — e toggles, para os ativos.
function deriveWith(
  powerIds: string[],
  opts: {
    level?: number;
    trainedSkills?: Set<string>;
    activeToggles?: string[];
    equippedShield?: { defenseBonus: number; armorPenalty: number } | null;
  } = {}
) {
  const level = opts.level ?? 5;
  const choiceId = "leva4-poderes";
  return deriveCharacter({
    baseScores: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 },
    level,
    pmClasses: [{ pmPerLevel: 3, level }],
    pmAttr: "int",
    grants: [
      {
        type: "choice",
        choiceId,
        pick: Math.max(1, powerIds.length),
        options: [],
        query: { entity: "power" },
      } as Grant,
    ],
    resolvedChoices: {
      [choiceId]: powerIds.map((id) => ({ type: "ability", abilityId: id }) as Grant),
    },
    trainedSkills: opts.trainedSkills ?? new Set(),
    inventory: [],
    tibares: 0,
    hasMochila: false,
    powerCatalog: ALL_POWERS,
    activeToggles: opts.activeToggles,
    equippedShield: opts.equippedShield ?? null,
  });
}

const ctx = (over: Partial<ValidatorContext> = {}): ValidatorContext => ({
  level: 20,
  finalAttributes: { str: 4, dex: 4, con: 4, int: 4, wis: 4, cha: 4 },
  trainedSkills: [],
  acquiredPowerIds: [],
  proficiencies: [],
  ...over,
});

// ─── Catálogo ─────────────────────────────────────────────────

describe("catálogo", () => {
  it("ids são únicos em todo o catálogo", () => {
    const ids = ALL_POWERS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("todo poder de raça é category `race` e exige uma raça", () => {
    for (const p of RACE_POWERS) {
      expect(p.category, p.id).toBe("race");
      expect(p.prerequisites.some((r) => r.type === "race"), p.id).toBe(true);
    }
  });

  it("nenhum pré-requisito aponta para poder/habilidade inexistente", () => {
    // Um id que não resolve para nome é sinal de pré-requisito impossível de
    // cumprir: foi assim que Contramágica Aprimorada exigia a MAGIA Dissipar
    // Magia como se fosse poder, travando o poder para sempre.
    for (const p of ALL_POWERS) {
      for (const req of p.prerequisites) {
        const ids =
          req.type === "power" ? [req.powerId] : req.type === "powerAnyOf" ? req.powerIds : [];
        for (const id of ids) {
          // Pode ser um Power do catálogo OU uma habilidade de classe/raça —
          // describePrerequisites resolve os dois; o que não pode é sobrar o id cru.
          const [texto] = describePrerequisites(p.id).filter((t) => t.includes(id));
          expect(texto, `${p.id} → ${id} não resolve para um nome`).toBeUndefined();
        }
      }
    }
  });
});

// ─── Poderes de raça: gating ──────────────────────────────────

describe("pré-requisito de raça", () => {
  it("Arquearia Élfica só para elfo", () => {
    expect(validatePrerequisites("raca-arquearia-elfica", ctx({ raceSlug: "elfo" }))).toBe(true);
    expect(validatePrerequisites("raca-arquearia-elfica", ctx({ raceSlug: "anao" }))).toBe(false);
    expect(validatePrerequisites("raca-arquearia-elfica", ctx())).toBe(false);
  });

  it("slug da raça-mãe cobre as sublinhagens do Suraggel", () => {
    expect(validatePrerequisites("raca-asas-de-aco", ctx({ raceSlug: "suraggel aggelus" }))).toBe(true);
    expect(validatePrerequisites("raca-asas-de-aco", ctx({ raceSlug: "suraggel sulfure" }))).toBe(true);
  });

  it("sublinhagem específica não vale para a outra", () => {
    expect(validatePrerequisites("raca-crianca-da-luz", ctx({ raceSlug: "suraggel aggelus" }))).toBe(true);
    expect(validatePrerequisites("raca-crianca-da-luz", ctx({ raceSlug: "suraggel sulfure" }))).toBe(false);
  });

  it("slug normalizado volta a exibir o acento do nome da raça", () => {
    expect(describePrerequisites("raca-conforto-do-aco")[0]).toBe("raça Anão");
    expect(describePrerequisites("raca-camuflagem-mimetica")[0]).toBe("raça Sereia/Tritão ou Trog");
  });

  it("o card mostra a raça exigida por extenso", () => {
    expect(describePrerequisites("raca-citadino")[0]).toBe("raça Humano, Hynne, Kliren ou Meio-Elfo");
  });

  it("poder de raça entra no pool de poder geral do level-up", () => {
    const opcoes = resolveEntityQuery(
      { entity: "power", category: ["combat", "destiny", "magic", "tormenta", "race"] },
      { items: CREATION_ITEMS as never, powers: ALL_POWERS, skills: SKILL_BY_NAME }
    );
    const ids = opcoes.map((g) => (g as { abilityId: string }).abilityId);
    expect(ids).toContain("raca-citadino");
    expect(ids).toContain("precisao-letal");
  });
});

// ─── Poderes de raça: efeito real na ficha ────────────────────

describe("poderes de raça mexem na ficha", () => {
  it("Citadino: +2 nas cinco perícias de Carisma", () => {
    const com = derive("raca-citadino");
    const sem = base();
    for (const skill of ["Atuação", "Diplomacia", "Enganação", "Intimidação", "Jogatina"]) {
      expect(com.skillModifiers[skill] - sem.skillModifiers[skill], skill).toBe(2);
    }
    // Adestramento é a exceção que o livro faz.
    expect(com.skillModifiers["Adestramento"]).toBe(sem.skillModifiers["Adestramento"]);
  });

  it("Estirpe Arcana: +2 PM por patamar e +2 em Misticismo", () => {
    const com = derive("raca-estirpe-arcana", { level: 11 });
    const sem = base(11);
    // 11º nível = patamar campeão (3º) → +6 PM.
    expect(com.maxPm - sem.maxPm).toBe(6);
    expect(com.skillModifiers["Misticismo"] - sem.skillModifiers["Misticismo"]).toBe(2);
  });

  it("Coração de Pedra: +1 PV por nível", () => {
    expect(derive("raca-coracao-de-pedra", { level: 8 }).maxPv - base(8).maxPv).toBe(8);
  });

  it("Vitalidade das Fadas: Carisma nos PV e em Fortitude", () => {
    const com = derive("raca-vitalidade-das-fadas", { level: 4 });
    const sem = base(4);
    // +Car (4) nos PV iniciais e +1 PV por nível a partir do 2º (3 níveis).
    expect(com.maxPv - sem.maxPv).toBe(com.modifiers.cha + 3);
    expect(com.skillModifiers["Fortitude"] - sem.skillModifiers["Fortitude"]).toBe(com.modifiers.cha);
  });

  it("Criança da Luz: resistências e o delta do bônus racial", () => {
    const com = derive("raca-crianca-da-luz");
    expect(com.resistances["eletricidade"]).toBe(5);
    expect(com.resistances["frio"]).toBe(5);
    expect(com.skillModifiers["Diplomacia"] - base().skillModifiers["Diplomacia"]).toBe(3);
  });

  it("Asas de Aço: +2 de Defesa e arma natural rolável", () => {
    const com = derive("raca-asas-de-aco");
    expect(com.defense - base().defense).toBe(2);
    expect(com.resolved.naturalWeapons.map((w) => w.name)).toContain("Asas");
  });

  it("Arquearia Élfica: +2 de dano com arco, nada com espada", () => {
    const r = derive("raca-arquearia-elfica").resolved;
    const arco = CREATION_ITEMS["Arco Longo"];
    const espada = CREATION_ITEMS["Espada Longa"];
    expect(damageModifiers(arco, { str: 2 }, r.damageBonuses)).toContainEqual({ label: "poder", value: 2 });
    expect(damageModifiers(espada, { str: 2 }, r.damageBonuses)).not.toContainEqual({ label: "poder", value: 2 });
  });

  it("Atração pela Pólvora: +1 ataque e +2 dano só com armas de fogo", () => {
    const r = derive("raca-atracao-pela-polvora").resolved;
    const pistola = CREATION_ITEMS["Pistola"];
    const arco = CREATION_ITEMS["Arco Longo"];
    expect(attackModifiers(pistola, {}, r.attackBonuses)).toEqual([{ label: "poder", value: 1 }]);
    expect(attackModifiers(arco, {}, r.attackBonuses)).toEqual([]);
    expect(damageModifiers(pistola, {}, r.damageBonuses)).toContainEqual({ label: "poder", value: 2 });
  });

  it("Herança Erudita cobra a perícia que vai somar Carisma", () => {
    const pendentes = derive("raca-heranca-erudita").pendingChoices.map((c) => c.choiceId);
    expect(pendentes.some((id) => id.endsWith("raca-heranca-erudita:pericia"))).toBe(true);
  });

  it("Glamour cobra três magias de 1º círculo", () => {
    const escolha = derive("raca-glamour").pendingChoices.find((c) =>
      c.choiceId.endsWith("raca-glamour:magias")
    )!;
    expect(escolha.pick).toBe(3);
    for (const opt of escolha.options) {
      const sp = SPELLS.find((s) => s.id === (opt as { spellId: string }).spellId)!;
      expect(sp.circle).toBe(1);
    }
  });

  it("Conforto do Aço: +2 de Defesa só com armadura pesada", () => {
    const semArmadura = derive("raca-conforto-do-aco");
    const comum = base();
    expect(semArmadura.defense).toBe(comum.defense);
  });
});

// ─── Poderes de combate ───────────────────────────────────────

describe("poderes de combate novos", () => {
  it("Precisão Letal: margem de ameaça +1 em qualquer arma", () => {
    expect(derive("precisao-letal", { level: 11 }).resolved.critModifiers).toEqual([
      { rangeBonus: 1, multiplierBonus: undefined, weaponGroup: undefined, weaponNames: undefined },
    ]);
  });

  it("Precisão Letal exige 11º nível", () => {
    expect(validatePrerequisites("precisao-letal", ctx({ level: 10 }))).toBe(false);
    expect(validatePrerequisites("precisao-letal", ctx({ level: 11 }))).toBe(true);
  });

  it("Coragem Aguerrida vira bônus situacional de ferido", () => {
    const situacionais = derive("coragem-aguerrida").situationalBonuses.map((s) => s.when);
    expect(situacionais).toContain("ferido");
  });

  it("Encastelado: RD 2 só com armadura pesada", () => {
    const semArmadura = derive("encastelado", { level: 5 });
    expect(semArmadura.resistances["geral"]).toBeUndefined();
  });

  it("Mobilidade exige Esquiva", () => {
    expect(validatePrerequisites("mobilidade", ctx())).toBe(false);
    expect(validatePrerequisites("mobilidade", ctx({ acquiredPowerIds: ["esquiva"] }))).toBe(true);
  });

  it("Matador de Monstros: dado extra vs. alvo Grande", () => {
    const linha = derive("matador-de-monstros", { level: 5 }).situationalBonuses.find(
      (s) => s.when === "alvo-muito-maior"
    );
    expect(linha).toBeDefined();
    expect(linha!.grants[0].type).toBe("damageDice");
  });
});

// ─── Poderes de classe novos ──────────────────────────────────

describe("pré-requisito de MAGIA conhecida", () => {
  it("Contramágica Aprimorada exige conhecer Dissipar Magia", () => {
    expect(validatePrerequisites("arcanista-contramagica-aprimorada", ctx())).toBe(false);
    expect(
      validatePrerequisites("arcanista-contramagica-aprimorada", ctx({ knownSpells: ["dissipar-magia"] }))
    ).toBe(true);
  });

  it("o card diz o nome da magia, não o id", () => {
    expect(describePrerequisites("arcanista-contramagica-aprimorada")).toEqual([
      "magia Dissipar Magia",
    ]);
  });
});

describe("poderes de classe novos", () => {
  it("Apoteose Celestial mexe nos atributos nos dois sentidos", () => {
    const com = derive("arcanista-apoteose-celestial", { level: 17 });
    const sem = base(17);
    expect(com.finalAttributes.wis - sem.finalAttributes.wis).toBe(1);
    expect(com.finalAttributes.con - sem.finalAttributes.con).toBe(-1);
  });

  it("Senhor do Submundo: +5 em Intimidação", () => {
    expect(
      derive("ladino-senhor-do-submundo", { level: 17 }).skillModifiers["Intimidação"] -
        base(17).skillModifiers["Intimidação"]
    ).toBe(5);
  });

  it("Truque de Palco cobra três magias arcanas de 1º círculo", () => {
    const escolha = derive("ladino-truque-de-palco").pendingChoices.find((c) =>
      c.choiceId.endsWith("ladino-truque-de-palco:magias")
    )!;
    expect(escolha.pick).toBe(3);
    for (const opt of escolha.options) {
      const sp = SPELLS.find((s) => s.id === (opt as { spellId: string }).spellId)!;
      expect(sp.circle).toBe(1);
      expect(["arcana", "ambas"]).toContain(sp.tradition);
    }
  });

  it("Mestre Assassino exige a cadeia inteira", () => {
    const quase = ctx({
      trainedSkills: ["Cura", "Percepção"],
      acquiredPowerIds: ["ladino-assassinar"],
    });
    expect(validatePrerequisites("ladino-mestre-assassino", quase)).toBe(false);
    expect(
      validatePrerequisites("ladino-mestre-assassino", {
        ...quase,
        acquiredPowerIds: ["ladino-assassinar", "ladino-ataque-furtivo-letal"],
      })
    ).toBe(true);
  });

  it("sourceClasses mantém o poder na lista da classe certa", () => {
    const soLadino = resolveEntityQuery(
      { entity: "power", category: ["class"], sourceClasses: ["ladino"] },
      { items: CREATION_ITEMS as never, powers: ALL_POWERS, skills: SKILL_BY_NAME }
    ).map((g) => (g as { abilityId: string }).abilityId);
    expect(soLadino).toContain("ladino-senhor-do-submundo");
    expect(soLadino).not.toContain("arcanista-sifao-de-mana");
  });

  it("Armas da Cavalaria: +2 ataque e dano só nas armas da lista", () => {
    const r = derive("cavaleiro-armas-da-cavalaria").resolved;
    const espada = CREATION_ITEMS["Espada Longa"];
    const machado = CREATION_ITEMS["Machado de Guerra"];
    expect(attackModifiers(espada, {}, r.attackBonuses)).toEqual([{ label: "poder", value: 2 }]);
    expect(attackModifiers(machado, {}, r.attackBonuses)).toEqual([]);
    expect(damageModifiers(espada, {}, r.damageBonuses)).toContainEqual({ label: "poder", value: 2 });
  });

  it("Grão-Mestre: +5 em Diplomacia e Nobreza", () => {
    const com = derive("cavaleiro-grao-mestre", { level: 17 });
    const sem = base(17);
    expect(com.skillModifiers["Diplomacia"] - sem.skillModifiers["Diplomacia"]).toBe(5);
    expect(com.skillModifiers["Nobreza"] - sem.skillModifiers["Nobreza"]).toBe(5);
  });

  it("Herói do Povo: +2 na Defesa e nas três resistências", () => {
    const com = derive("cacador-heroi-do-povo");
    const sem = base();
    expect(com.defense - sem.defense).toBe(2);
    for (const skill of ["Fortitude", "Reflexos", "Vontade"]) {
      expect(com.skillModifiers[skill] - sem.skillModifiers[skill], skill).toBe(2);
    }
  });

  it("Lanceiro: +2 ataque e dano só com lança", () => {
    const r = derive("cacador-lanceiro").resolved;
    expect(attackModifiers(CREATION_ITEMS["Lança"], {}, r.attackBonuses)).toEqual([
      { label: "poder", value: 2 },
    ]);
    expect(attackModifiers(CREATION_ITEMS["Espada Longa"], {}, r.attackBonuses)).toEqual([]);
  });

  it("Acólito Escudeiro: +2 em Religião", () => {
    expect(
      derive("clerigo-acolito-escudeiro").skillModifiers["Religião"] -
        base().skillModifiers["Religião"]
    ).toBe(2);
  });

  it("Espiritualista cobra a magia do totem, todas divinas e existentes", () => {
    const escolha = derive("barbaro-espiritualista", { level: 6 }).pendingChoices.find((c) =>
      c.choiceId.endsWith("barbaro-espiritualista:magia")
    )!;
    expect(escolha.pick).toBe(1);
    for (const opt of escolha.options) {
      const sp = SPELLS.find((s) => s.id === (opt as { spellId: string }).spellId);
      expect(sp, JSON.stringify(opt)).toBeDefined();
    }
  });

  it("Elo Com a Natureza Maior cobra duas magias", () => {
    const escolha = derive("cacador-elo-com-a-natureza-maior").pendingChoices.find((c) =>
      c.choiceId.endsWith("cacador-elo-com-a-natureza-maior:magias")
    )!;
    expect(escolha.pick).toBe(2);
    expect(escolha.options.length).toBeGreaterThanOrEqual(7);
  });

  it("Cavaleiro Sagrado abre a escolha de um poder de paladino", () => {
    const escolha = derive("cavaleiro-sagrado").pendingChoices.find((c) =>
      c.choiceId.endsWith("cavaleiro-sagrado:poder")
    )!;
    expect(escolha).toBeDefined();
    const ids = escolha.options.map((o) => (o as { abilityId: string }).abilityId);
    expect(ids.some((id) => id.startsWith("paladino-"))).toBe(true);
    expect(ids.some((id) => id.startsWith("ladino-"))).toBe(false);
  });

  it("poderes ativos novos entregam número quando ligados", () => {
    const casos: [string, string][] = [
      ["barbaro-furia-bestial", "damageStep"],
      ["barbaro-furia-elemental", "damageDice"],
      ["cacador-tiro-de-abate", "attackBonus"],
      ["clerigo-liturgia-marcial", "attackBonus"],
      ["cavaleiro-postura-armamento-pesado", "damageBonus"],
    ];
    for (const [id, tipo] of casos) {
      const p = POWER_BY_ID[id]!;
      expect(p.activation, id).toBe("active");
      expect(p.grants.some((g) => g.type === tipo), `${id} → ${tipo}`).toBe(true);
    }
  });

  it("Defesa Estratégica: Inteligência na Defesa, limitada pelo nível", () => {
    // Int 14 → modificador 2; no 1º nível o teto do nível corta para 1.
    const nivel1 = derive("guerreiro-defesa-estrategica", { level: 1 });
    const nivel5 = derive("guerreiro-defesa-estrategica", { level: 5 });
    expect(nivel1.defense - base(1).defense).toBe(1);
    expect(nivel5.defense - base(5).defense).toBe(nivel5.modifiers.int);
  });

  it("Soldado de Infantaria: +3m de deslocamento e +6 espaços de carga", () => {
    const com = derive("guerreiro-soldado-de-infantaria");
    const sem = base();
    expect(com.displacement.walk - sem.displacement.walk).toBe(3);
    expect(com.displacement.bonus).toBe(3);
    expect(com.maxLoad - sem.maxLoad).toBe(6);
  });

  it("Executor: dado extra escala por nível na linha situacional", () => {
    const linha = (level: number) =>
      derive("guerreiro-executor", { level }).situationalBonuses.find((x) => x.when === "alvo-ferido")!
        .grants[0];
    expect(linha(1)).toBeDefined();
    // A tabela por nível é resolvida no motor: 1d6 no 1º, 1d10 no 9º.
    const r9 = derive("guerreiro-executor", { level: 9 }).resolved;
    expect(r9.conditionals.some((c) => c.when === "alvo-ferido")).toBe(true);
  });

  it("Xamã Místico: +1 PM por nível de druida", () => {
    expect(derive("druida-xama-mistico", { level: 10 }).maxPm - base(10).maxPm).toBe(10);
  });

  it("Forma Esquelética é ativa e dá as três reduções quando ligada", () => {
    const p = POWER_BY_ID["druida-forma-esqueletica"]!;
    expect(p.activation).toBe("active");
    const tipos = p.grants.filter((g) => g.type === "resistance");
    expect(tipos).toHaveLength(3);
  });

  it("Auspícios exigem devoção a Tenebra", () => {
    for (const id of ["druida-auspicio-do-crepusculo", "druida-auspicio-da-madrugada", "druida-auspicio-da-meia-noite"]) {
      expect(validatePrerequisites(id, ctx({ deity: "tenebra" })), id).toBe(true);
      expect(validatePrerequisites(id, ctx({ deity: "khalmyr" })), id).toBe(false);
      expect(validatePrerequisites(id, ctx()), id).toBe(false);
      expect(describePrerequisites(id)).toContain("devoto de Tenebra");
    }
  });

  it("Manto de Batalha e Redenção concedem magias divinas de verdade", () => {
    expect(derive("paladino-manto-de-batalha").resolved.grantedSpells).toContain("vestimenta-da-fe");
    const redencao = derive("paladino-julgamento-redencao");
    expect(redencao.resolved.grantedSpells).toContain("escudo-da-fe");
    expect(redencao.hasDivineSpellcasting).toBe(true);
  });

  it("Paladino do Reino abre a escolha de um poder de cavaleiro", () => {
    const escolha = derive("paladino-do-reino").pendingChoices.find((c) =>
      c.choiceId.endsWith("paladino-do-reino:poder")
    )!;
    const ids = escolha.options.map((o) => (o as { abilityId: string }).abilityId);
    expect(ids.some((id) => id.startsWith("cavaleiro-"))).toBe(true);
    expect(ids.some((id) => id.startsWith("barbaro-"))).toBe(false);
  });

  it("Gênio Inovador cobra duas perícias que passam a usar Inteligência", () => {
    const escolha = derive("inventor-genio-inovador", { level: 17 }).pendingChoices.find((c) =>
      c.choiceId.endsWith("inventor-genio-inovador:pericias")
    )!;
    expect(escolha.pick).toBe(2);
    expect(escolha.options.every((o) => o.type === "attributeSwap")).toBe(true);
  });

  it("Análise Tática e Velho de Guerra somam nas perícias certas", () => {
    expect(
      derive("guerreiro-analise-tatica").skillModifiers["Guerra"] - base().skillModifiers["Guerra"]
    ).toBe(2);
    expect(
      derive("guerreiro-velho-de-guerra", { level: 17 }).skillModifiers["Intimidação"] -
        base(17).skillModifiers["Intimidação"]
    ).toBe(5);
  });

  it("todo poder ATIVO tem pelo menos um grant (senão o toggle não liga nada)", () => {
    for (const p of ALL_POWERS.filter((x) => x.activation === "active")) {
      expect(p.grants.length, p.id).toBeGreaterThan(0);
    }
  });

  it("Pirouette e Remise dependem de En Garde", () => {
    for (const id of ["bucaneiro-pirouette", "bucaneiro-remise"]) {
      expect(POWER_BY_ID[id]?.prerequisites.some(
        (r) => r.type === "power" && r.powerId === "bucaneiro-en-garde"
      ), id).toBe(true);
    }
  });
});

// ─── 4ª leva: destino, magia, nobre e Tormenta ────────────────

describe("Heróis de Arton — destino/magia/tormenta/nobre", () => {
  it("Herói dos Sete Instrumentos só soma nas perícias NÃO treinadas", () => {
    const treinada = new Set(["Atletismo"]);
    const comum = { trainedSkills: treinada };
    const b = deriveWith([], comum);
    const h = deriveWith(["heroi-dos-sete-instrumentos"], comum);
    expect(h.skillModifiers["Atletismo"] - b.skillModifiers["Atletismo"]).toBe(0);
    expect(h.skillModifiers["Furtividade"] - b.skillModifiers["Furtividade"]).toBe(1);
  });

  it("Herói dos Sete Instrumentos escala em degraus (1 → 7º → 15º)", () => {
    const delta = (level: number) =>
      deriveWith(["heroi-dos-sete-instrumentos"], { level }).skillModifiers["Furtividade"] -
      deriveWith([], { level }).skillModifiers["Furtividade"];
    expect(delta(6)).toBe(1);
    expect(delta(7)).toBe(2);
    expect(delta(15)).toBe(3);
  });

  it("Andarilho Urbano vira bônus SITUACIONAL, não fixo", () => {
    const d = deriveWith(["andarilho-urbano"]);
    expect(d.defense - deriveWith([]).defense).toBe(0);
    const linha = d.situationalBonuses.find((s) => s.when === "em-cidade");
    expect(linha, "faltou a linha situacional").toBeDefined();
    expect(linha!.grants.map((g) => g.type).sort()).toEqual(["defense", "skillBonus", "skillBonus"]);
  });

  it("Grandão e Bolsões Insanos aumentam a carga de verdade", () => {
    const b = deriveWith([]);
    expect(deriveWith(["grandao"]).maxLoad - b.maxLoad).toBe(5);
    // Bolsões: 2 espaços + 1 por OUTRO poder da Tormenta.
    expect(deriveWith(["bolsoes-insanos"]).maxLoad - b.maxLoad).toBe(2);
    expect(deriveWith(["bolsoes-insanos", "antenas", "carapaca"]).maxLoad - b.maxLoad).toBe(4);
  });

  it("Carapaça Corrompida dá RD que escala a cada dois outros poderes da Tormenta", () => {
    expect(deriveWith(["carapaca", "carapaca-corrompida"]).resistances["geral"]).toBe(1);
    expect(
      deriveWith(["carapaca", "carapaca-corrompida", "antenas", "dentes-afiados"]).resistances["geral"]
    ).toBe(2);
    expect(describePrerequisites("carapaca-corrompida")).toContain("poder Carapaça");
  });

  it("Repulsivo usa pré-requisito INVERTIDO (Car –1 ou menor)", () => {
    const baixo = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: -1 } as const;
    expect(validatePrerequisites("repulsivo", ctx())).toBe(false);
    expect(validatePrerequisites("repulsivo", ctx({ finalAttributes: { ...baixo } }))).toBe(true);
    expect(describePrerequisites("repulsivo")).toContain("Carisma -1 ou menor");
  });

  it("Simetria Radial exige 4 outros poderes da Tormenta e dá +5 contra agarrar", () => {
    const quatro = ["antenas", "carapaca", "dentes-afiados", "sangue-acido"];
    expect(validatePrerequisites("simetria-radial", ctx({ acquiredPowerIds: quatro }))).toBe(true);
    expect(validatePrerequisites("simetria-radial", ctx({ acquiredPowerIds: quatro.slice(0, 3) }))).toBe(false);
    const d = deriveWith([...quatro, "simetria-radial"]);
    expect(d.resolved.maneuverBonuses).toContainEqual({ maneuver: "agarrar", value: 5 });
  });

  it("Barreira Mística só dá os +4 na Defesa com o toggle ligado", () => {
    const b = deriveWith([]);
    expect(deriveWith(["barreira-mistica"]).defense - b.defense).toBe(0);
    expect(
      deriveWith(["barreira-mistica"], { activeToggles: ["barreira-mistica"] }).defense - b.defense
    ).toBe(4);
  });

  it("Pose Assustadora e Líder Enérgico somam nas perícias certas", () => {
    const b = deriveWith([]);
    expect(deriveWith(["pose-assustadora"]).skillModifiers["Intimidação"] - b.skillModifiers["Intimidação"]).toBe(2);
    // Líder Enérgico soma o CARISMA (mod +2 na ficha-base dos testes).
    expect(deriveWith(["nobre-lider-energico"]).skillModifiers["Iniciativa"] - b.skillModifiers["Iniciativa"]).toBe(2);
  });

  it("Especialização em Magia cobra a magia alvo", () => {
    const ids = deriveWith(["especializacao-em-magia"]).pendingChoices.map((c) => c.choiceId);
    expect(ids.some((id) => id.endsWith("especializacao-em-magia:alvo"))).toBe(true);
  });

  it("a cadeia de Encantar Itens é escalonada por círculo e pelo poder anterior", () => {
    for (const [id, circulo, anterior] of [
      ["encantar-itens-menores", 3, null],
      ["encantar-itens-medios", 4, "encantar-itens-menores"],
      ["encantar-itens-maiores", 5, "encantar-itens-medios"],
    ] as const) {
      const reqs = POWER_BY_ID[id]!.prerequisites;
      expect(reqs.some((r) => r.type === "spellCircle" && r.min === circulo), id).toBe(true);
      if (anterior) {
        expect(reqs.some((r) => r.type === "power" && r.powerId === anterior), id).toBe(true);
      }
    }
  });

  it("os poderes de nobre novos são exclusivos da classe e escolhíveis", () => {
    const novos = [
      "nobre-agente-de-elite", "nobre-comitiva", "nobre-fofocas-da-corte",
      "nobre-lider-energico", "nobre-senescal", "nobre-voz-limpida",
    ];
    for (const id of novos) {
      const p = POWER_BY_ID[id];
      expect(p, id).toBeDefined();
      expect(p!.sourceClasses, id).toEqual(["nobre"]);
      // Nenhum pré-requisito pode apontar para um poder que não existe: era
      // isso que travava o card em "requisitos não atingidos" para sempre.
      for (const r of p!.prerequisites) {
        if (r.type === "power") expect(POWER_BY_ID[r.powerId], `${id} → ${r.powerId}`).toBeDefined();
      }
    }
  });

  it("nenhum pré-requisito exibe um id cru no card", () => {
    // O validador casa contra `derived.resolved.abilities`, que junta poderes,
    // habilidades de classe/raça (Briga) e opções sintéticas de escolha
    // ("arcanista-caminho:mago"). Se o id não estiver em NENHUM desses
    // catálogos, ele é impossível de cumprir E aparece cru na tela — foi
    // assim que o card ficava travado em "requisitos não atingidos" sem dizer
    // do quê. A descrição legível é a prova de que o id é conhecido.
    for (const p of ALL_POWERS) {
      const textos = describePrerequisites(p.id);
      for (const [i, r] of p.prerequisites.entries()) {
        if (r.type !== "power" && r.type !== "powerAnyOf") continue;
        const ids = r.type === "power" ? [r.powerId] : r.powerIds;
        for (const id of ids) {
          expect(textos[i]?.includes(id), `${p.id} → ${id} sem nome`).toBe(false);
        }
      }
    }
  });
});

// ─── 5ª leva: poderes de grupo ────────────────────────────────

describe("Heróis de Arton — poderes de grupo", () => {
  it("os 20 poderes do capítulo estão no catálogo, todos na categoria própria", () => {
    expect(GROUP_POWERS).toHaveLength(20);
    for (const p of GROUP_POWERS) {
      expect(p.category, p.id).toBe("group");
      expect(POWER_BY_ID[p.id], p.id).toBeDefined();
    }
  });

  it("poder de grupo nunca soma fixo — vira linha situacional", () => {
    // A trava da categoria ("só funciona se outro JOGADOR tiver o mesmo
    // poder") é justamente o que a ficha não pode conferir: ela conhece um
    // personagem só. Somar fixo seria mentir na ficha.
    for (const p of GROUP_POWERS) {
      // Um poder ATIVO só expande grants com o toggle ligado — inclusive a
      // linha situacional. Ligar o toggle já é o jogador afirmando a situação.
      const d = deriveWith([p.id], p.activation === "active" ? { activeToggles: [p.id] } : {});
      const linha = d.situationalBonuses.find((x) => x.when === "aliado-com-o-mesmo-poder");
      expect(linha, `${p.id} sem a linha situacional da categoria`).toBeDefined();
    }
  });

  it("entram no picker de poderes gerais, com badge de grupo", () => {
    const escolha = derive("grupo-mao-amiga");
    expect(escolha.resolved.abilities).toContain("grupo-mao-amiga");
    const vms = buildPickerOptions(
      { choiceId: "p", pick: 1, options: [], query: { entity: "power" } } as never,
      { powers: ALL_POWERS, items: CREATION_ITEMS, skills: Object.keys(SKILL_BY_NAME), spells: SPELLS } as never,
      []
    );
    const vm = vms.find((o) => o.id.includes("grupo-exercito-de-um-grupo-so"));
    expect(vm?.group).toBe("grupo");
  });

  it("Espírito de União exige Exército de Um Grupo Só MAIS outro poder de grupo", () => {
    const comOsDois = ctx({ acquiredPowerIds: ["grupo-exercito-de-um-grupo-so", "grupo-mao-amiga"] });
    const sóExercito = ctx({ acquiredPowerIds: ["grupo-exercito-de-um-grupo-so"] });
    expect(validatePrerequisites("grupo-espirito-de-uniao", comOsDois)).toBe(true);
    expect(validatePrerequisites("grupo-espirito-de-uniao", sóExercito)).toBe(false);
    expect(describePrerequisites("grupo-espirito-de-uniao")).toEqual([
      "poder Exército de Um Grupo Só",
      "2 outros poderes de grupo",
    ]);
  });

  it("Uma Mão Lava a Outra depende de Mão Amiga", () => {
    expect(validatePrerequisites("grupo-uma-mao-lava-a-outra", ctx())).toBe(false);
    expect(
      validatePrerequisites("grupo-uma-mao-lava-a-outra", ctx({ acquiredPowerIds: ["grupo-mao-amiga"] }))
    ).toBe(true);
  });

  it("Parede de Escudos só entrega os números com escudo E com o toggle ligado", () => {
    const escudo = { defenseBonus: 0, armorPenalty: 0 };
    const base = deriveWith([], { equippedShield: escudo });
    // Sem o toggle: o poder está na ficha, mas a parede não foi formada.
    const desligado = deriveWith(["grupo-parede-de-escudos"], { equippedShield: escudo });
    expect(desligado.defense - base.defense).toBe(0);
    expect(desligado.resistances["geral"] ?? 0).toBe(0);
    // Ligado e de escudo: +5 na Defesa e RD 5.
    const ligado = deriveWith(["grupo-parede-de-escudos"], {
      equippedShield: escudo,
      activeToggles: ["grupo-parede-de-escudos"],
    });
    expect(ligado.defense - base.defense).toBe(5);
    expect(ligado.resistances["geral"]).toBe(5);
    // Ligado SEM escudo: o conditional intrínseco é falso, nada entra.
    const semEscudo = deriveWith(["grupo-parede-de-escudos"], {
      activeToggles: ["grupo-parede-de-escudos"],
    });
    expect(semEscudo.defense - deriveWith([]).defense).toBe(0);
    expect(semEscudo.resistances["geral"] ?? 0).toBe(0);
  });
});
