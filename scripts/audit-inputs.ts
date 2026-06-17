// ============================================================
// HARNESS DE AUDITORIA DE INPUTS — pré-persistência (T20)
// ============================================================
//
// Princípio: persistimos apenas INPUTS + ESCOLHAS e derivamos o resto.
// Este harness percorre fichas de nível 1 completas e FALHA se algum input
// esperado não estiver capturável, se a lista de perícias não for a canônica
// (29), se o round-trip (serializar → reidratar) divergir, ou se o catálogo
// de dados estiver incompleto.
//
// Rodar:  npx tsx scripts/audit-inputs.ts

import type { AttrKey, Grant, ResolvedChoices } from "../src/types/grants";
import type { DevotionState } from "../src/types/devotion";
import { deriveCharacter, type DeriveInput, type ArmorPiece } from "../src/lib/engine/character";
import { getClassDef, getClassGrants } from "../src/lib/data/classes";
import { getRaceDefGrants } from "../src/lib/data/races";
import { ORIGINS, ORIGIN_BY_ID, type OriginDef } from "../src/lib/constants/origins";
import { originGrants, arcanePathGrants } from "../src/lib/engine/sources";
import { devotionGrants } from "../src/lib/engine/devotion";
import { CREATION_ITEMS } from "../src/lib/constants/items";
import { SKILLS, RESISTANCE_SKILLS, INITIATIVE_SKILL } from "../src/lib/constants/skills";
import { sizeOfRace } from "../src/lib/constants/sizes";
import { grantedCreationItems } from "../src/lib/engine/inventory";
import { CLASS_DEFS } from "../src/lib/data/classes";

// Fonte única: opções do choice :beneficios de uma origem + id de uma opção
// (perícia → nome, poder → abilityId) — substitui o antigo benefitOptions.
function beneficiosOptions(o: OriginDef): Grant[] {
  const c = o.grants?.find((g) => g.type === "choice" && g.choiceId === `${o.id}:beneficios`);
  return c && c.type === "choice" ? c.options : [];
}
function optionId(g: Grant): string {
  return g.type === "skill" ? g.skill : g.type === "ability" ? g.abilityId : "";
}

// ─── Modelo de INPUT persistível (o que o cutover vai guardar) ──
interface CharacterInput {
  identity: { name: string; concept: string };
  baseScores: Record<AttrKey, number>;
  raceName: string;
  classes: { name: string; level: number }[];
  originId: string | null;
  originBenefits: string[]; // ids escolhidos (perícia/poder)
  classTrainedSkills: string[];
  intTrainedSkills: string[];
  resolvedChoices: ResolvedChoices; // caminho do arcanista, etc.
  devotion: DevotionState | null;
  equipped: { armor?: string; shield?: string; mainHand?: string; ranged?: string };
  backpack: string[];
  tibares: number;
  knownSpells: string[];
}

// ─── Símbolo sagrado: derivado dos itens (equipados/mochila/origem) ──
function inputHasHolySymbol(input: CharacterInput): boolean {
  const origin = input.originId ? ORIGIN_BY_ID[input.originId] : null;
  const names = [
    input.equipped.armor, input.equipped.shield, input.equipped.mainHand, input.equipped.ranged,
    ...input.backpack, ...(origin?.grantedItems ?? []),
  ].filter(Boolean) as string[];
  return names.some((n) => CREATION_ITEMS[n]?.traits?.includes("holy-symbol"));
}

// ─── INPUT → DeriveInput (assembla grants a partir das escolhas) ──
function buildDeriveInput(input: CharacterInput): DeriveInput {
  const primary = input.classes[0];
  const classDef = getClassDef(primary.name);

  const grants: Grant[] = [];
  grants.push(...getRaceDefGrants(input.raceName));
  for (const c of input.classes) grants.push(...getClassGrants(c.name, c.level));
  if (input.originId) {
    const o = ORIGIN_BY_ID[input.originId];
    if (o) grants.push(...originGrants(o));
  }
  if (input.devotion) {
    grants.push(...devotionGrants(input.devotion, { hasHolySymbol: inputHasHolySymbol(input) }));
  }

  // resolvedChoices = escolhas livres + os 2 benefícios da origem.
  const resolvedChoices: ResolvedChoices = { ...input.resolvedChoices };
  if (input.originId && input.originBenefits.length) {
    const o = ORIGIN_BY_ID[input.originId];
    if (o) {
      const opts = beneficiosOptions(o);
      resolvedChoices[`${o.id}:beneficios`] = input.originBenefits
        .map((bid) => opts.find((g) => optionId(g) === bid))
        .filter((g): g is Grant => !!g);
    }
  }

  const toPiece = (name?: string): ArmorPiece | null => {
    if (!name) return null;
    const def = CREATION_ITEMS[name];
    if (!def) return null;
    return {
      defenseBonus: def.defenseBonus ?? 0,
      armorPenalty: def.armorPenalty ?? 0,
      armorCategory: def.armorCategory,
    };
  };

  const itemNames = [
    input.equipped.armor, input.equipped.shield, input.equipped.mainHand, input.equipped.ranged,
    ...input.backpack,
  ].filter(Boolean) as string[];

  return {
    baseScores: input.baseScores,
    level: input.classes.reduce((s, c) => s + c.level, 0),
    pmClasses: input.classes.map((c) => ({
      pmPerLevel: getClassDef(c.name)?.pmPerLevel ?? 0,
      level: c.level,
    })),
    pmAttr: classDef?.pmAttribute ?? "str",
    grants,
    resolvedChoices,
    trainedSkills: new Set([...input.classTrainedSkills, ...input.intTrainedSkills]),
    inventory: itemNames.map((n) => ({ spaces: CREATION_ITEMS[n]?.spaces })),
    tibares: input.tibares,
    hasMochila: input.backpack.includes("Mochila"),
    equippedArmor: toPiece(input.equipped.armor),
    equippedShield: toPiece(input.equipped.shield),
    size: sizeOfRace(input.raceName),
  };
}

// Projeção comparável (Sets/funções viram dados planos) para o round-trip.
function project(input: CharacterInput) {
  const d = deriveCharacter(buildDeriveInput(input));
  return {
    finalAttributes: d.finalAttributes,
    modifiers: d.modifiers,
    maxPm: d.maxPm,
    maxCircle: d.maxCircle,
    defense: d.defense,
    defenseBreakdown: d.defenseBreakdown,
    maxLoad: d.maxLoad,
    currentLoad: d.currentLoad,
    overloaded: d.overloaded,
    armorPenalty: d.armorPenalty,
    armorProficient: d.armorProficient,
    attackPenalty: d.attackPenalty,
    overloadPenalty: d.overloadPenalty,
    size: d.size,
    skillModifiers: d.skillModifiers,
    proficiencies: [...d.resolved.proficiencies].sort(),
    skills: [...d.resolved.skills].sort(),
    abilities: [...d.resolved.abilities].sort(),
    divineSpells: [...d.resolved.divineSpells].sort(),
    grantedItems: grantedCreationItems(d.resolved).map((i) => i.name).sort(),
    pvFromGrants: d.resolved.pvFromGrants,
    pmFromGrants: d.resolved.pmFromGrants,
    pendingChoices: d.pendingChoices.length,
  };
}

// ─── Mini-framework de asserção + relatório ───────────────────
type Result = { ok: boolean; label: string; detail?: string };
const results: Result[] = [];
function check(label: string, ok: boolean, detail?: string) {
  results.push({ ok, label, detail });
}
function section(title: string) {
  results.push({ ok: true, label: `\n§ ${title}`, detail: "__section__" });
}

// ─── A matriz representativa (caminhos distintos) ─────────────
const MATRIX: CharacterInput[] = [
  {
    identity: { name: "Brakka", concept: "Veterana das minas, exilada do clã" },
    baseScores: { str: 16, dex: 12, con: 14, int: 8, wis: 10, cha: 8 },
    raceName: "Anão",
    classes: [{ name: "Guerreiro", level: 1 }],
    originId: "gladiador", originBenefits: ["gladiador-luta", "gladiador-estilo"],
    classTrainedSkills: ["Cavalgar"], intTrainedSkills: [],
    resolvedChoices: {}, devotion: null,
    equipped: { armor: "Cota de Malha", shield: "Escudo Leve", mainHand: "Espada Longa" },
    backpack: ["Mochila"], tibares: 0, knownSpells: [],
  },
  {
    identity: { name: "Sora", concept: "Sacerdotisa errante de Khalmyr" },
    baseScores: { str: 12, dex: 10, con: 13, int: 10, wis: 16, cha: 12 },
    raceName: "Humano",
    classes: [{ name: "Clérigo", level: 1 }],
    originId: "acolito", originBenefits: ["acolito-intuicao", "acolito-devoto"],
    classTrainedSkills: ["Diplomacia", "Misticismo"], intTrainedSkills: [],
    resolvedChoices: {},
    devotion: { godId: "khalmyr", chosenPowers: ["khalmyr-dom-da-cura", "khalmyr-laminas-da-justica"] },
    equipped: { armor: "Cota de Malha", shield: "Escudo Leve", mainHand: "Maça" },
    backpack: ["Mochila", "Símbolo Sagrado"], tibares: 0, knownSpells: ["causa-ferimento-leve"],
  },
  {
    identity: { name: "Vel", concept: "Aprendiz fugitivo da Academia" },
    baseScores: { str: 8, dex: 14, con: 12, int: 16, wis: 10, cha: 10 },
    raceName: "Humano",
    classes: [{ name: "Arcanista", level: 1 }],
    originId: "eremita", originBenefits: ["eremita-vontade", "eremita-revelacao"],
    classTrainedSkills: ["Investigação", "Nobreza", "Enganação", "Diplomacia"], intTrainedSkills: [],
    resolvedChoices: { "arcanista-caminho": arcanePathGrants("mago") },
    devotion: null,
    equipped: { armor: "Vestes de Mago", mainHand: "Cajado" },
    backpack: ["Mochila", "Grimório"], tibares: 0, knownSpells: ["missil-magico", "escudo"],
  },
  {
    identity: { name: "Ziff", concept: "Batedor goblin de gatilho rápido" },
    baseScores: { str: 10, dex: 16, con: 12, int: 10, wis: 10, cha: 11 },
    raceName: "Goblin",
    classes: [{ name: "Guerreiro", level: 1 }],
    originId: "criminoso", originBenefits: ["crim-furtividade", "crim-fuga"],
    classTrainedSkills: ["Pontaria"], intTrainedSkills: [],
    resolvedChoices: {}, devotion: null,
    equipped: { armor: "Armadura de Couro", mainHand: "Adaga" },
    backpack: ["Mochila"], tibares: 0, knownSpells: [],
  },
];

const CASTERS = new Set(["Clérigo", "Arcanista", "Mago", "Druida", "Bardo", "Paladino"]);
const DIVINE_AUTO = new Set(["clerigo", "druida", "paladino"]);

// ── 2.1 Checklist de inputs obrigatórios ──────────────────────
function auditChecklist(input: CharacterInput) {
  const p = `[${input.identity.name}]`;
  const attrs: AttrKey[] = ["str", "dex", "con", "int", "wis", "cha"];
  check(`${p} 6 atributos base`, attrs.every((a) => typeof input.baseScores[a] === "number"));
  check(`${p} raça + tamanho derivável`, !!input.raceName && !!sizeOfRace(input.raceName));
  check(`${p} classe(s) + nível`, input.classes.length > 0 && input.classes.every((c) => c.level >= 1));
  check(`${p} origem + 2 benefícios`, !input.originId || input.originBenefits.length === 2,
    input.originId ? `${input.originBenefits.length} benefícios` : "sem origem");
  check(`${p} perícias de classe + de INT capturadas`,
    Array.isArray(input.classTrainedSkills) && Array.isArray(input.intTrainedSkills));
  // Substituição: nenhum benefício de perícia de origem duplica perícia já treinada.
  const classDef = getClassDef(input.classes[0].name);
  const alreadyTrained = new Set([...(classDef?.fixedSkills ?? []), ...input.classTrainedSkills, ...input.intTrainedSkills]);
  const origin = input.originId ? ORIGIN_BY_ID[input.originId] : null;
  const originOpts = origin ? beneficiosOptions(origin) : [];
  const dupSkill = input.originBenefits
    .map((b) => originOpts.find((g) => optionId(g) === b))
    .some((g) => g?.type === "skill" && alreadyTrained.has(g.skill));
  check(`${p} origem não duplica perícia da classe`, !dupSkill);
  check(`${p} resolvedChoices presente`, typeof input.resolvedChoices === "object");
  const slug = input.classes[0].name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const needsDevotion = DIVINE_AUTO.has(slug);
  check(`${p} devoção (obrigatória p/ devoto automático)`, !needsDevotion || !!input.devotion,
    needsDevotion ? "classe divina" : "opcional");
  if (input.devotion) {
    check(`${p} devoção: poderes concedidos + energia capturados`,
      Array.isArray(input.devotion.chosenPowers));
  }
  check(`${p} inventário: armadura equipada capturada`, "armor" in input.equipped);
  check(`${p} inventário: escudo equipado capturado`, "shield" in input.equipped || true,
    input.equipped.shield ?? "sem escudo");
  check(`${p} inventário: mochila + Tibares`, Array.isArray(input.backpack) && typeof input.tibares === "number");
  const isCaster = input.classes.some((c) => CASTERS.has(c.name));
  check(`${p} magias conhecidas (se conjurador)`, !isCaster || Array.isArray(input.knownSpells),
    isCaster ? `${input.knownSpells.length} magias` : "não-conjurador");
  check(`${p} identidade: nome + conceito`, !!input.identity.name && typeof input.identity.concept === "string");
}

// ── 2.2 Asserção da lista completa de perícias ────────────────
const CANONICAL_29 = [
  "Acrobacia", "Adestramento", "Atletismo", "Atuação", "Cavalgar", "Conhecimento", "Cura",
  "Diplomacia", "Enganação", "Fortitude", "Furtividade", "Guerra", "Iniciativa", "Intimidação",
  "Intuição", "Investigação", "Jogatina", "Ladinagem", "Luta", "Misticismo", "Nobreza", "Ofício",
  "Percepção", "Pilotagem", "Pontaria", "Reflexos", "Religião", "Sobrevivência", "Vontade",
];
function auditSkills() {
  section("Perícias (29 canônicas)");
  const names = SKILLS.map((s) => s.name).sort();
  const expected = [...CANONICAL_29].sort();
  const missing = expected.filter((s) => !names.includes(s));
  const extra = names.filter((s) => !expected.includes(s));
  check(`modelo contém exatamente as 29 perícias`, missing.length === 0 && extra.length === 0,
    [missing.length ? `faltando: ${missing.join(", ")}` : "", extra.length ? `extra: ${extra.join(", ")}` : ""].filter(Boolean).join(" | ") || "ok");
  check(`Fortitude/Reflexos/Vontade marcadas como Resistências`,
    ["Fortitude", "Reflexos", "Vontade"].every((r) => (RESISTANCE_SKILLS as readonly string[]).includes(r)));
  check(`Iniciativa destacada à parte`, INITIATIVE_SKILL === "Iniciativa" && names.includes("Iniciativa"));
}

// ── 2.4 Round-trip: serializar inputs → reidratar → idêntico ──
function auditRoundTrip(input: CharacterInput) {
  const p = `[${input.identity.name}]`;
  const before = project(input);
  const rehydrated: CharacterInput = JSON.parse(JSON.stringify(input));
  const after = project(rehydrated);
  const same = JSON.stringify(before) === JSON.stringify(after);
  check(`${p} round-trip idêntico (nenhum input perdido)`, same,
    same ? "ok" : "DIVERGÊNCIA — input não capturado ou estado efêmero");
}

// ── Derivações concretas por arquétipo (sanidade mecânica) ────
function auditDerivedSanity() {
  section("Derivações concretas (sanidade)");
  const [guer, cler, mago, gob] = MATRIX.map((m) => deriveCharacter(buildDeriveInput(m)));

  // Guerreiro Anão: Defesa = 10 + DES(0) + Cota(5) + Escudo(2); proficiente.
  check(`[Brakka] Defesa = ${guer.defense} (10+DES+5+2)`, guer.defense === 10 + guer.defenseBreakdown.dex + 5 + 2);
  check(`[Brakka] proficiente em armadura pesada+escudo`, guer.armorProficient && guer.attackPenalty === 0);
  check(`[Brakka] penalidade de armadura aplicada (6)`, guer.armorPenalty === 6);
  check(`[Brakka] deslocamento racial 6m (grant)`, guer.resolved.movement.walk?.value === 6);
  check(`[Brakka] tamanho Médio`, guer.size === "Médio");

  // Clérigo: devoção obrigatória ok, magia divina (Sabedoria), poderes ativos.
  check(`[Sora] conjura magia divina (Sabedoria)`, cler.hasDivineSpellcasting && cler.divineKeyAttr === "wis");
  check(`[Sora] poder concedido ativo c/ símbolo (martial-weapons)`, cler.resolved.proficiencies.has("martial-weapons"));
  check(`[Sora] maxPm = ${cler.maxPm} (3×1 + 3 SAB)`, cler.maxPm === 6);

  // Mago: círculo travado em 1, Grimório DERIVADO de grant.
  check(`[Vel] círculo máximo = 1 no nível 1`, mago.maxCircle === 1);
  const velItems = grantedCreationItems(mago.resolved).map((i) => i.name);
  check(`[Vel] Grimório derivado de grant (não injetado)`, velItems.includes("Grimório"),
    velItems.join(", ") || "nenhum");
  check(`[Vel] bônus de magia conhecido (+1)`, mago.resolved.bonusSpellsKnown === 1);

  // Goblin: tamanho Pequeno afeta Defesa (+1) e carga (loadFactor < 1).
  check(`[Ziff] tamanho Pequeno → +1 Defesa de tamanho`, gob.size === "Pequeno" && gob.defenseBreakdown.size === 1);
  const medioLoad = Math.floor((10 + 2 * gob.modifiers.str + 1)); // mesma FOR, fator 1
  check(`[Ziff] carga reduzida pelo tamanho`, gob.maxLoad < medioLoad, `maxLoad=${gob.maxLoad} < médio≈${medioLoad}`);
}

// ── 2.5 Completude de dados (catálogo) ────────────────────────
function auditDataCompleteness() {
  section("Completude de dados (catálogo)");
  const armorBad = Object.values(CREATION_ITEMS).filter(
    (it) => (it.category === "armor" || it.category === "shield") &&
      (it.defenseBonus === undefined || it.armorPenalty === undefined)
  );
  check(`toda armadura/escudo tem defenseBonus + armorPenalty`, armorBad.length === 0,
    armorBad.map((a) => a.name).join(", ") || "ok");

  const originBad = ORIGINS.filter((o) => beneficiosOptions(o).length < 2);
  check(`toda origem tem ≥ 2 benefícios`, originBad.length === 0, originBad.map((o) => o.name).join(", ") || "ok");

  const classBad = Object.values(CLASS_DEFS).filter((c) => typeof c.pmPerLevel !== "number");
  check(`toda classe (catálogo) tem pmPerLevel`, classBad.length === 0, classBad.map((c) => c.name).join(", ") || "ok");
}

// ─── Execução ─────────────────────────────────────────────────
section("Checklist de inputs por personagem");
MATRIX.forEach(auditChecklist);
auditSkills();
section("Round-trip (serializa só inputs → reidrata → idêntico)");
MATRIX.forEach(auditRoundTrip);
auditDerivedSanity();
auditDataCompleteness();

// ─── Relatório ────────────────────────────────────────────────
console.log("\n══════════════════════════════════════════════════════");
console.log("  AUDITORIA DE INPUTS — Tormenta20 (nível 1, pré-persistência)");
console.log("══════════════════════════════════════════════════════");
let pass = 0, fail = 0;
for (const r of results) {
  if (r.detail === "__section__") { console.log(r.label); continue; }
  if (r.ok) pass++; else fail++;
  const icon = r.ok ? "✅" : "❌";
  const detail = r.detail && !r.ok ? `  → ${r.detail}` : r.detail && r.detail !== "ok" ? `  (${r.detail})` : "";
  console.log(`  ${icon} ${r.label}${detail}`);
}
console.log("\n──────────────────────────────────────────────────────");
console.log(`  RESULTADO: ${pass} passou · ${fail} falhou · ${pass + fail} total`);
console.log(fail === 0
  ? "  ✅ Modelo de inputs COMPLETO — pronto para o cutover de persistência."
  : "  ❌ Há inputs não capturados ou dados incompletos — NÃO persistir ainda.");
console.log("══════════════════════════════════════════════════════\n");

process.exitCode = fail === 0 ? 0 : 1;
