// ============================================================
// TESTE DAS ADIÇÕES DO MOTOR (A–F) — porta de qualidade
// ============================================================
//   npx tsx scripts/test-engine-additions.ts
// Exercita os seis padrões novos que o harness de inputs não cobre.

import type { Grant } from "../src/types/grants";
import {
  resolveGrants,
  resolveScaled,
  classMaxCircle,
  classSpellsKnown,
  resolveChoiceGrants,
  type SpellProgression,
} from "../src/lib/engine/grants";
import { deriveCharacter, type DeriveInput, type ArmorPiece } from "../src/lib/engine/character";
import { ABILITY_DEFS } from "../src/lib/data/abilities";
import { spellKeyAttribute } from "../src/lib/constants/spells";
import { STARTING_KIT_GRANTS, KIT_CHOICE } from "../src/lib/data/startingKit";

// ── mini-assert ────────────────────────────────────────────────
let pass = 0, fail = 0;
function check(label: string, ok: boolean, detail = "") {
  if (ok) pass++; else fail++;
  console.log(`  ${ok ? "✅" : "❌"} ${label}${!ok && detail ? `  → ${detail}` : ""}`);
}
function section(t: string) { console.log(`\n§ ${t}`); }

// DeriveInput mínimo (tudo neutro salvo o que o teste injeta).
function makeInput(p: Partial<DeriveInput>): DeriveInput {
  return {
    baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    level: 1,
    pmClasses: [],
    pmAttr: "int",
    grants: [],
    resolvedChoices: {},
    trainedSkills: new Set(),
    inventory: [],
    tibares: 0,
    hasMochila: false,
    equippedArmor: null,
    equippedShield: null,
    size: "Médio",
    ...p,
  };
}
const SHIELD: ArmorPiece = { defenseBonus: 0, armorPenalty: 0, armorCategory: "escudo" };
const HEAVY: ArmorPiece = { defenseBonus: 5, armorPenalty: 5, armorCategory: "pesada" };

console.log("══════════════════════════════════════════════════════");
console.log("  ADIÇÕES DO MOTOR — A·B·C·D·E·F");
console.log("══════════════════════════════════════════════════════");

// ── A. Expansão recursiva de `ability` → AbilityDef.grants ──────
section("A. Ability recursiva (ability → AbilityDef.grants)");
{
  // couraca-natural: defense {porPatamar:1} + conditional(empunhando-escudo:+1)
  const g: Grant[] = [{ type: "ability", abilityId: "couraca-natural" }];
  const semEscudo = deriveCharacter(makeInput({ grants: g }));
  check("habilidade registrada em resolved.abilities", semEscudo.resolved.abilities.has("couraca-natural"));
  check("grant interno aplicado: +1 Defesa (Scaled porPatamar, patamar 1)", semEscudo.defenseBreakdown.other === 1,
    `other=${semEscudo.defenseBreakdown.other}`);

  // instinto-selvagem: skill Sobrevivência + sense lowlight (recursão de skill/sense)
  const g2: Grant[] = [{ type: "ability", abilityId: "instinto-selvagem" }];
  const r2 = resolveGrants(g2, { level: 1, abilityDefs: ABILITY_DEFS });
  check("grant interno aplicado: perícia Sobrevivência", r2.skills.has("Sobrevivência"));
  check("grant interno aplicado: sentido lowlight", r2.senses.some((s) => s.sense === "lowlight"));

  // Sem catálogo injetado → NÃO expande (só registra o id) — não-regressão.
  const r3 = resolveGrants(g2, { level: 1 });
  check("sem abilityDefs: não expande (id apenas)", r3.abilities.has("instinto-selvagem") && !r3.skills.has("Sobrevivência"));

  // SpellDef.tipo dirige a chave da CD: divina → Sabedoria; senão chave da classe.
  check("magia divina força chave = Sabedoria", spellKeyAttribute({ type: "divina" }, "int") === "wis");
  check("magia arcana usa a chave da classe", spellKeyAttribute({ type: "arcana" }, "int") === "int");
}

// ── B. Grant condicional (intrínseco fixo vs situacional) ───────
section("B. Conditional (intrínseco fixo · situacional exposto)");
{
  // Intrínseco: +1 Defesa empunhando escudo — ativo só com escudo.
  const g: Grant[] = [
    { type: "proficiency", proficiencyId: "shields" },
    { type: "conditional", when: "empunhando-escudo", grants: [{ type: "defense", value: 1 }] },
  ];
  const off = deriveCharacter(makeInput({ grants: g }));
  const on = deriveCharacter(makeInput({ grants: g, equippedShield: SHIELD }));
  check("condicional intrínseco INATIVO sem escudo (+0)", off.defenseBreakdown.other === 0, `other=${off.defenseBreakdown.other}`);
  check("condicional intrínseco ATIVO com escudo (+1 fixo)", on.defenseBreakdown.other === 1, `other=${on.defenseBreakdown.other}`);

  // Intrínseco por categoria de armadura.
  const gh: Grant[] = [
    { type: "proficiency", proficiencyId: "heavy-armor" },
    { type: "conditional", when: "armadura-pesada", grants: [{ type: "resistance", damageType: "corte", value: 5 }] },
  ];
  const heavy = deriveCharacter(makeInput({ grants: gh, equippedArmor: HEAVY }));
  check("condicional 'armadura-pesada' ativo → resistência corte 5", heavy.resistances["corte"] === 5, JSON.stringify(heavy.resistances));

  // Situacional (vs-tipo:*): NÃO soma fixo, vira bônus situacional.
  const gs: Grant[] = [{ type: "conditional", when: "vs-tipo:morto-vivo", grants: [{ type: "defense", value: 2 }] }];
  const sit = deriveCharacter(makeInput({ grants: gs }));
  check("situacional vs-tipo NÃO soma na Defesa (+0)", sit.defenseBreakdown.other === 0, `other=${sit.defenseBreakdown.other}`);
  check("situacional exposto em situationalBonuses", sit.situationalBonuses.length === 1 && sit.situationalBonuses[0].when === "vs-tipo:morto-vivo");
}

// ── C. Scaled / resolveScaled ──────────────────────────────────
section("C. Scaled (constante · porNivel · porPatamar)");
{
  check("number → constante", resolveScaled(5, 99) === 5);
  check("porNivel: base + porNivel×nível", resolveScaled({ base: 2, porNivel: 1 }, 3) === 5);
  check("porPatamar 1→1, 5→2, 11→3, 17→4",
    resolveScaled({ porPatamar: 1 }, 1) === 1 &&
    resolveScaled({ porPatamar: 1 }, 5) === 2 &&
    resolveScaled({ porPatamar: 1 }, 11) === 3 &&
    resolveScaled({ porPatamar: 1 }, 17) === 4);
  // No pipeline: pv com value Scaled.
  const r = resolveGrants([{ type: "pv", value: { base: 3, porNivel: 1 } }], { level: 4 });
  check("pv Scaled no resolver (3 + 1×4 = 7)", r.pvFromGrants === 7, `pv=${r.pvFromGrants}`);
  // Não-regressão: forma legada base/perLevel intacta (escala level−1).
  const leg = resolveGrants([{ type: "pv", base: 3, perLevel: 1 }], { level: 4 });
  check("pv legado base/perLevel preservado (3 + 1×3 = 6)", leg.pvFromGrants === 6, `pv=${leg.pvFromGrants}`);
}

// ── D. Swappable no choice ─────────────────────────────────────
section("D. Swappable (troca perícia → poder)");
{
  const choice = { swappable: { match: "skill" as const, to: { type: "ability", abilityId: "poder-geral" } as Grant } };
  const trocado = resolveChoiceGrants(choice, [{ option: { type: "skill", skill: "Luta" }, swap: true }]);
  check("opção de perícia trocada por poder quando swap=true", trocado[0].type === "ability" && (trocado[0] as { abilityId: string }).abilityId === "poder-geral");
  const mantido = resolveChoiceGrants(choice, [{ option: { type: "skill", skill: "Luta" }, swap: false }]);
  check("opção mantida quando swap=false", mantido[0].type === "skill");
  const naoCasa = resolveChoiceGrants(choice, [{ option: { type: "attribute", attr: "str", value: 1 }, swap: true }]);
  check("opção que não casa com match não é trocada", naoCasa[0].type === "attribute");
  // swappable propagado para a fila pendente (a UI vê).
  const pend = resolveGrants([{ type: "choice", choiceId: "x", pick: 1, options: [{ type: "skill", skill: "Luta" }], swappable: choice.swappable }], { level: 1 });
  check("swappable propagado em pendingChoices", pend.pendingChoices[0]?.swappable?.match === "skill");
}

// ── E. Progressão de magias da classe ──────────────────────────
section("E. ClassDef.magias → círculo/conhecidas por nível");
{
  const prog: SpellProgression = {
    atributoChave: "int",
    conhecidasPorNivel: { 1: 3, 2: 4, 5: 7 },
    circuloMaxPorNivel: { 1: 1, 5: 2, 9: 3 },
  };
  check("círculo: 1→1, 4→1, 5→2, 9→3, 20→3",
    classMaxCircle(prog, 1) === 1 && classMaxCircle(prog, 4) === 1 &&
    classMaxCircle(prog, 5) === 2 && classMaxCircle(prog, 9) === 3 && classMaxCircle(prog, 20) === 3);
  check("conhecidas: 1→3, 2→4, 4→4, 5→7",
    classSpellsKnown(prog, 1) === 3 && classSpellsKnown(prog, 2) === 4 &&
    classSpellsKnown(prog, 4) === 4 && classSpellsKnown(prog, 5) === 7);
  const d = deriveCharacter(makeInput({ level: 5, spellProgression: prog }));
  check("pipeline usa progressão (nível 5 → círculo 2, conhecidas 7)", d.maxCircle === 2 && d.spellsKnown === 7,
    `maxCircle=${d.maxCircle} spellsKnown=${d.spellsKnown}`);
  const semProg = deriveCharacter(makeInput({ level: 5 }));
  check("sem progressão → fallback genérico (spellsKnown null)", semProg.spellsKnown === null);
}

// ── F. De-dup de perícia na resolução de choice ────────────────
section("F. De-dup: filtra perícia já treinada + reporta colisão");
{
  const choice: Grant = {
    type: "choice", choiceId: "ladino-pericias", pick: 2,
    options: [
      { type: "skill", skill: "Furtividade" },
      { type: "skill", skill: "Ladinagem" },
      { type: "skill", skill: "Acrobacia" },
    ],
  };
  const r = resolveGrants([choice], { level: 1, trainedSkills: new Set(["Furtividade"]) });
  const pc = r.pendingChoices[0];
  check("opção já treinada removida das opções", !pc.options.some((o) => o.type === "skill" && o.skill === "Furtividade"));
  check("opções restantes preservadas (2)", pc.options.length === 2);
  check("colisão reportada em collidingSkills", (pc.collidingSkills ?? []).includes("Furtividade"));
  // Sem trainedSkills: nada é filtrado (não-regressão).
  const r2 = resolveGrants([choice], { level: 1 });
  check("sem trainedSkills: nenhuma filtragem (3 opções)", r2.pendingChoices[0].options.length === 3);
}

// ── G. Kit inicial: emergente por proficiência (Parte 2) ───────
section("G. Kit inicial (grants + conditional por proficiência)");
{
  const prof = (id: string): Grant => ({ type: "proficiency", proficiencyId: id });
  const deriveKit = (profIds: string[]) =>
    deriveCharacter(makeInput({ grants: [...profIds.map(prof), ...STARTING_KIT_GRANTS] }));
  const choiceIds = (d: ReturnType<typeof deriveCharacter>) => d.resolved.pendingChoices.map((p) => p.choiceId);
  const itemIds = (d: ReturnType<typeof deriveCharacter>) => d.resolved.items.map((i) => i.itemId);

  // Arcanista: só simple-weapons → só arma simples; sem armadura/escudo (EMERGENTE).
  const arc = deriveKit(["simple-weapons"]);
  check("[Arcanista] oferece arma simples", choiceIds(arc).includes(KIT_CHOICE.armaSimples));
  check("[Arcanista] NÃO oferece arma marcial", !choiceIds(arc).includes(KIT_CHOICE.armaMarcial));
  check("[Arcanista] NÃO oferece armadura (sem light-armor → emergente)", !choiceIds(arc).includes(KIT_CHOICE.armadura));
  check("[Arcanista] NÃO recebe escudo", !itemIds(arc).includes("Escudo Leve"));
  check("[Arcanista] recebe fixos (mochila/saco/traje)",
    ["Mochila", "Saco de Dormir", "Traje de Viajante"].every((n) => itemIds(arc).includes(n)));

  // Guerreiro: todas → simples + marcial + armadura + brunea + escudo automático.
  const gue = deriveKit(["simple-weapons", "martial-weapons", "light-armor", "heavy-armor", "shields"]);
  check("[Guerreiro] oferece arma marcial", choiceIds(gue).includes(KIT_CHOICE.armaMarcial));
  check("[Guerreiro] oferece armadura leve", choiceIds(gue).includes(KIT_CHOICE.armadura));
  check("[Guerreiro] oferece brunea (pesada)", choiceIds(gue).includes(KIT_CHOICE.brunea));
  check("[Guerreiro] recebe escudo leve automaticamente", itemIds(gue).includes("Escudo Leve"));

  // Ladino: simple + light-armor → simples + armadura; sem marcial/brunea/escudo.
  const lad = deriveKit(["simple-weapons", "light-armor"]);
  check("[Ladino] oferece armadura leve", choiceIds(lad).includes(KIT_CHOICE.armadura));
  check("[Ladino] NÃO oferece arma marcial", !choiceIds(lad).includes(KIT_CHOICE.armaMarcial));
  check("[Ladino] NÃO recebe escudo", !itemIds(lad).includes("Escudo Leve"));
}

// ── Relatório ──────────────────────────────────────────────────
console.log("\n──────────────────────────────────────────────────────");
console.log(`  RESULTADO: ${pass} passou · ${fail} falhou · ${pass + fail} total`);
console.log(fail === 0 ? "  ✅ Adições A–F verificadas." : "  ❌ Há falhas nas adições do motor.");
console.log("══════════════════════════════════════════════════════\n");
process.exitCode = fail === 0 ? 0 : 1;
