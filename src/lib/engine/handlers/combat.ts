// ============================================================
// HANDLERS — COMBATE
// Proficiência, categoria de arma, ataque, dano, crítico, manobra, ataque
// desarmado e arma natural.
// ============================================================
//
// Um handler por variante de Grant. O registry em ./index.ts exige a chave de
// cada variante (tipo mapeado sobre Grant["type"]), então uma variante nova sem
// handler não compila — mais forte que o `never` do switch, que só avisava no
// `default` depois que alguém escrevia o `case`.

import type { Handler } from "./types";
import { evalScaled, pickByLevel } from "../scaled";

export const proficiency: Handler<"proficiency"> = (g, env) => {
  const { out } = env;
  out.proficiencies.add(g.proficiencyId);
};

export const weaponCategory: Handler<"weaponCategory"> = (g, env) => {
  const { out } = env;
  out.weaponRecategorizations.push({ weapons: g.weapons, treatAs: g.treatAs });
};

export const attackBonus: Handler<"attackBonus"> = (g, env) => {
  const { out, scopeNames } = env;
  out.attackBonuses.push({ source: g.source, weaponGroup: g.weaponGroup, weaponNames: scopeNames(g.weaponNames) });
};

export const damageBonus: Handler<"damageBonus"> = (g, env) => {
  const { out, scopeNames } = env;
  out.damageBonuses.push({ source: g.source, weaponGroup: g.weaponGroup, weaponNames: scopeNames(g.weaponNames) });
};

export const damageDice: Handler<"damageDice"> = (g, env) => {
  const { out, ctx, scopeNames, source } = env;
  const faixa = pickByLevel(g.byLevel, ctx.level);
  if (faixa) out.damageDiceBonuses.push({ dice: faixa.dice, source, weaponGroup: g.weaponGroup, weaponNames: scopeNames(g.weaponNames) });
};

export const damageDiceUpgrade: Handler<"damageDiceUpgrade"> = (g, env) => {
  const { out, scopeNames } = env;
  out.damageDiceUpgrades.push({
    abilityId: g.abilityId,
    die: g.die,
    weaponGroup: g.weaponGroup,
    weaponNames: scopeNames(g.weaponNames),
  });
};

export const damageStep: Handler<"damageStep"> = (g, env) => {
  const { out, ctx, scopeNames } = env;
  // Como resistance: passo de dano não é alvo de attrScalings, então um
  // Scaled adiado aqui não tem para onde ir — não vira passo nenhum.
  const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
  if (r.kind === "value" && r.n !== 0)
    out.damageSteps.push({ value: r.n, weaponGroup: g.weaponGroup, weaponNames: scopeNames(g.weaponNames) });
};

export const critModifier: Handler<"critModifier"> = (g, env) => {
  const { out, scopeNames } = env;
  out.critModifiers.push({
    rangeBonus: g.rangeBonus,
    multiplierBonus: g.multiplierBonus,
    weaponGroup: g.weaponGroup,
    weaponNames: scopeNames(g.weaponNames),
  });
};

export const maneuverBonus: Handler<"maneuverBonus"> = (g, env) => {
  const { out } = env;
  out.maneuverBonuses.push({ maneuver: g.maneuver, value: g.value });
};

export const unarmedDamage: Handler<"unarmedDamage"> = (g, env) => {
  const { out, ctx } = env;
  // Faixa de maior `min` que o nível alcança.
  const faixa = pickByLevel(g.byLevel, ctx.level);
  if (faixa) out.unarmedDamageDice.push(faixa.dice);
};

export const naturalWeapon: Handler<"naturalWeapon"> = (g, env) => {
  const { out } = env;
  out.naturalWeapons.push({
    name: g.name,
    damage: g.damage,
    critMargin: g.critMargin,
    critMultiplier: g.critMultiplier,
  });
};
