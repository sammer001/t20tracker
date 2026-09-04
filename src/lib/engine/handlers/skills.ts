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

// Oferta de bônus para UMA rolagem. Diferente de todo o resto deste arquivo,
// NÃO produz modificador: `rollOptions` é uma lista que a UI de rolagem lê para
// oferecer o bônus ao jogador na hora. O valor fica sem avaliar (`Scaled`)
// porque quem sabe nível e atributos é o pipeline, não o resolvedor.
//
// A oferta vale sempre que o poder está na ficha — não precisa de toggle. O
// toggle é a própria decisão de marcar o chip antes de rolar, e é isso que faz
// "em UM teste" ser verdade: o chip some depois da rolagem.
export const rollOption: Handler<"rollOption"> = (g, env) => {
  env.out.rollOptions.push({
    id: g.id,
    label: g.label,
    skills: g.skills,
    value: g.value,
    ...(g.pmCost !== undefined ? { pmCost: g.pmCost } : {}),
  });
};
