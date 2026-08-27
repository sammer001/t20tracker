// ============================================================
// MOTOR DE DEVOÇÃO — elegibilidade, poderes e integração de Grants
// ============================================================
//
// A Devoção é uma fonte de Grants como qualquer outra: seus efeitos
// entram na MESMA fila do pipeline (raça/classe/origem/item). Aqui ficam
// os seletores puros (selectableGods, grantedPowerCount) e o adaptador
// devotionGrants → Grant[], com a regra do símbolo sagrado.

import type { Grant } from "../../types/grants";
import type {
  Divindade,
  DevotionState,
} from "../../types/devotion";
import { BEM_DEVOTION_ID, PANTEAO_DEVOTION_ID } from "../../types/devotion";
import { classSlug } from "../constants/classAbilities";
import { getGrantedPowers } from "../data/grantedPowers";
import { RULESET } from "../data/ruleset";

// Magias divinas concedidas usam SEMPRE Sabedoria como atributo-chave de
// conjuração, independentemente da classe (regra global da Devoção).
export const DIVINE_KEY_ATTR = "wis" as const;

// Trait de item que marca um Símbolo Sagrado (ver constants/itemTraits).
export const HOLY_SYMBOL_TRAIT = "holy-symbol";

// Classes que são devotas AUTOMÁTICAS (a UI exige a escolha de um deus).
const DIVINE_CASTER_SLUGS = ["clerigo", "druida", "paladino"];

export function isDivineCasterClass(classSlugs: string[]): boolean {
  return classSlugs.some((s) => DIVINE_CASTER_SLUGS.includes(s));
}

// ─── Entrada leve (desacopla os seletores da store/DB) ────────
export interface DevotionContext {
  raceSlug: string;
  classSlugs: string[];
}

// ─── B3. Elegibilidade ────────────────────────────────────────
// Um deus é selecionável se QUALQUER uma for verdadeira:
//   • a raça está em devotos.races, OU
//   • alguma classe está em devotos.classes, OU
//   • a raça é Humano (cultua qualquer deus), OU
//   • há nível em Clérigo (cultua qualquer deus).
export function isGodSelectable(god: Divindade, ctx: DevotionContext): boolean {
  if (god.devotos.races.includes(ctx.raceSlug)) return true;
  if (ctx.classSlugs.some((c) => god.devotos.classes.includes(c))) return true;
  if (ctx.raceSlug === "humano") return true;
  if (ctx.classSlugs.includes("clerigo")) return true;
  return false;
}

export function selectableGods(ctx: DevotionContext, gods: Divindade[]): Divindade[] {
  return gods.filter((g) => isGodSelectable(g, ctx));
}

// ─── B4. Quantidade de poderes concedidos (configurável) ──────
// Devoto comum → 1. Conjurador divino → RULESET.devotion.divineCasterPowers
// ("all" ou número). Devoções amplas (Bem/Panteão) → 0.
export function grantedPowerCount(
  ctx: DevotionContext,
  godId: string
): number | "all" {
  if (godId === BEM_DEVOTION_ID || godId === PANTEAO_DEVOTION_ID) return 0;
  if (isDivineCasterClass(ctx.classSlugs)) return RULESET.devotion.divineCasterPowers;
  return 1;
}

// Converte o resultado em número concreto (resolve "all" → todos os poderes
// da divindade) — útil como limite da UI de seleção.
export function resolveGrantedPowerCount(
  ctx: DevotionContext,
  god: Divindade
): number {
  const count = grantedPowerCount(ctx, god.id);
  if (count === "all") return god.poderesConcedidos.length;
  return count;
}

// ─── Símbolo sagrado ──────────────────────────────────────────
// Sem um símbolo sagrado (no inventário ou equipado), os poderes
// concedidos ficam INATIVOS — devotionGrants suprime seus grants.
export function hasHolySymbol(items: { traits?: string[] }[]): boolean {
  return items.some((it) => it.traits?.includes(HOLY_SYMBOL_TRAIT));
}

// ─── Arma preferida da divindade ──────────────────────────────
// Vários poderes escopam efeitos "na arma preferida da sua divindade" (Arma
// Sagrada do Paladino, Abençoar Arma do Clérigo). O dado do deus guarda o nome
// em prosa ("Espada longa", "Martelo de guerra"); o resolvedor precisa do nome
// EXATO do catálogo para casar a arma equipada. Três casos:
//   • nome que existe no catálogo → [nome]
//   • "não há" (Lena, Marah)      → [] (o escopo não casa com nada)
//   • "nenhuma e todas" (Nimb)    → "todas" (escopo sem restrição de nome)
export type DeityWeapons = string[] | "todas";

const TODAS_AS_ARMAS = /nenhuma e todas|qualquer arma/i;
const SEM_ARMA = /^n(ã|a)o h(á|a)/i;

function normalizeWeaponName(name: string): string {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function deityWeapons(
  godId: string | null | undefined,
  gods: Record<string, { armaPreferida: string }>,
  weaponCatalog: Record<string, { name: string; category?: string }>
): DeityWeapons {
  const god = godId ? gods[godId] : undefined;
  if (!god) return [];
  const arma = god.armaPreferida;
  if (TODAS_AS_ARMAS.test(arma)) return "todas";
  if (SEM_ARMA.test(arma)) return [];
  const alvo = normalizeWeaponName(arma);
  const hit = Object.values(weaponCatalog).find(
    (item) => item.category === "weapon" && normalizeWeaponName(item.name) === alvo
  );
  return hit ? [hit.name] : [];
}

// ─── B5. Devoção → Grant[] ────────────────────────────────────
export interface DevotionGrantOptions {
  hasHolySymbol: boolean;
}

export function devotionGrants(
  devotion: DevotionState | null | undefined,
  opts: DevotionGrantOptions
): Grant[] {
  if (!devotion) return [];
  const grants: Grant[] = [];

  // Devoção ampla do "Bem" (Paladino sem deus específico): 0 poderes,
  // mas concede +2 PM por patamar. Independe de símbolo sagrado.
  if (devotion.godId === BEM_DEVOTION_ID) {
    grants.push({ type: "pm", perPatamar: 2 });
    return grants;
  }
  // Panteão inteiro: 0 poderes, restrições menores — sem grants mecânicos.
  if (devotion.godId === PANTEAO_DEVOTION_ID) return grants;

  // Poderes concedidos escolhidos só valem COM símbolo sagrado.
  if (!opts.hasHolySymbol) return grants;
  for (const power of getGrantedPowers(devotion.chosenPowers)) {
    grants.push(...power.grants);
  }
  return grants;
}

// Sinaliza para a UI que o personagem é devoto mas está sem símbolo sagrado
// (poderes concedidos inativos) — distingue de "não é devoto".
export function holySymbolMissing(
  devotion: DevotionState | null | undefined,
  items: { traits?: string[] }[]
): boolean {
  if (!devotion) return false;
  if (devotion.godId === BEM_DEVOTION_ID || devotion.godId === PANTEAO_DEVOTION_ID) {
    return false; // devoções amplas não dependem de símbolo
  }
  if (devotion.chosenPowers.length === 0) return false;
  return !hasHolySymbol(items);
}

// Helper para montar o contexto a partir de slugs crus.
export function makeDevotionContext(
  raceName: string | undefined,
  classNames: (string | undefined)[]
): DevotionContext {
  return {
    raceSlug: raceName ? classSlug(raceName) : "",
    classSlugs: classNames.filter(Boolean).map((c) => classSlug(c as string)),
  };
}
