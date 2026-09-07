// ============================================================
// HANDLERS — MAGIA E CURA
// Magias concedidas, acesso a listas, atributo-chave, custo de PM e efeitos
// de cura.
// ============================================================
//
// Um handler por variante de Grant. O registry em ./index.ts exige a chave de
// cada variante (tipo mapeado sobre Grant["type"]), então uma variante nova sem
// handler não compila — mais forte que o `never` do switch, que só avisava no
// `default` depois que alguém escrevia o `case`.

import type { Handler } from "./types";
import { pickByLevel, evalScaled } from "../scaled";

export const spell: Handler<"spell"> = (g, env) => {
  const { out, ctx } = env;
  if (g.spellId) {
    out.grantedSpells.push(g.spellId);
    // Magia divina concedida → conjurada com Sabedoria (Devoção).
    if (g.divine) {
      out.divineSpells.push(g.spellId);
      out.hasDivineSpellcasting = true;
    }
    if (g.castingAttr) out.spellCastingAttr[g.spellId] = g.castingAttr;
  }
  if (g.bonusKnown !== undefined) {
    // Scaled: o Mago ganha +1 por círculo novo, o Feiticeiro fica atrás da
    // tabela da classe conforme sobe de nível. Um Scaled adiado (por atributo)
    // não faz sentido para contagem de magias — cai em 0, como o resto do
    // motor faz com forma que não reconhece.
    const r = evalScaled(g.bonusKnown, ctx.level, ctx.categoryCounts);
    if (r.kind === "value") out.bonusSpellsKnown += r.n;
  }
};

export const spellAccess: Handler<"spellAccess"> = (g, env) => {
  const { out } = env;
  out.spellAccessRules.push({ traditions: g.traditions, schools: g.schools });
};

export const castingAttrOverride: Handler<"castingAttrOverride"> = (g, env) => {
  const { out } = env;
  out.castingAttrOverrides.push({ scope: g.scope, attr: g.attr });
};

export const pmCostReduction: Handler<"pmCostReduction"> = (g, env) => {
  const { out } = env;
  out.pmCostReductions.push({ scope: g.scope, value: g.value });
};

export const healBonus: Handler<"healBonus"> = (g, env) => {
  const { out } = env;
  out.healBonuses.push({ source: g.source, magicalOnly: g.magicalOnly });
};

export const healPerDie: Handler<"healPerDie"> = (g, env) => {
  const { out } = env;
  out.healPerDie += g.value;
};

export const healing: Handler<"healing"> = (g, env) => {
  const { out, ctx } = env;
  const faixa = pickByLevel(g.byLevel, ctx.level);
  if (faixa) out.healingAbilities.push({ name: g.name, dice: faixa.dice, pmCost: g.pmCost });
};
