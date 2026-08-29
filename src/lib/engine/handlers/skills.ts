// ============================================================
// HANDLERS — PERÍCIAS
// Treinar, escolher e somar bônus.
// ============================================================
//
// Um handler por variante de Grant. O registry em ./index.ts exige a chave de
// cada variante (tipo mapeado sobre Grant["type"]), então uma variante nova sem
// handler não compila — mais forte que o `never` do switch, que só avisava no
// `default` depois que alguém escrevia o `case`.

import type { Handler } from "./types";
import { putTyped } from "../resolved";
import { evalScaled } from "../scaled";
import type { Grant } from "../../../types/grants";

export const skill: Handler<"skill"> = (g, env) => {
  const { out } = env;
  out.skills.add(g.skill);
};

export const skillChoice: Handler<"skillChoice"> = (g, env) => {
  const { apply, visiting, actx, resolvedChoices } = env;
  // Açúcar: desugar para 'choice' e reaproveitar TODA a maquinaria
  // (pendência, colisão de perícia já treinada, resolvedChoices).
  const options: Grant[] = g.options.map((skill) => ({ type: "skill", skill }));
  apply({ type: "choice", choiceId: g.choiceId, pick: g.pick, options }, visiting, actx);
};

export const skillBonus: Handler<"skillBonus"> = (g, env) => {
  const { out, ctx } = env;
  const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
  if (r.kind === "deferred") {
    out.skillAttrScalings.push({ skill: g.skill, attr: r.attr, capByLevel: r.capByLevel });
    return;
  }
  const v = r.n;
  if (g.onlyUntrained) {
    out.skillBonusUntrained += v;
  } else if (g.bonusType) {
    let bucket = out.typedBonuses.skill[g.skill];
    if (!bucket) { bucket = {}; out.typedBonuses.skill[g.skill] = bucket; }
    putTyped(bucket, g.bonusType, v);
  } else {
    out.skillBonusFlat[g.skill] = (out.skillBonusFlat[g.skill] !== undefined ? out.skillBonusFlat[g.skill] : 0) + v;
  }
};
