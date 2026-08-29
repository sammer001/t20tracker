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
import { T } from "../modifiers";
import { evalScaled } from "../scaled";
import { ALL_SKILLS, type Grant } from "../../../types/grants";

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
  const { out, ctx, source } = env;
  const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
  // `onlyUntrained` só faz sentido com o coringa: é "+X em perícias nas quais
  // você NÃO é treinado" (Herói dos Sete Instrumentos). Sem o coringa, o bônus
  // valeria na perícia nomeada e a restrição não teria o que restringir.
  out.modifiers.push({
    target: T.skill(g.onlyUntrained ? ALL_SKILLS : g.skill),
    op: "add",
    value: r.kind === "value" ? r.n : { attr: r.attr, capByLevel: r.capByLevel },
    ...(g.bonusType !== undefined ? { bonusType: g.bonusType } : {}),
    ...(g.onlyUntrained ? { onlyUntrained: true } : {}),
    ...(source ? { source } : {}),
  });
};
