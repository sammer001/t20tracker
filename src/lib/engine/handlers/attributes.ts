// ============================================================
// HANDLERS — ATRIBUTOS E CORPO
// O que o personagem é: atributo, PV, PM, Defesa, deslocamento, sentidos,
// resistência, carga e troca de atributo.
// ============================================================
//
// Um handler por variante de Grant. O registry em ./index.ts exige a chave de
// cada variante (tipo mapeado sobre Grant["type"]), então uma variante nova sem
// handler não compila — mais forte que o `never` do switch, que só avisava no
// `default` depois que alguém escrevia o `case`.

import type { Handler, HandlerEnv } from "./types";
import { ALL_ATTRS } from "../resolved";
import { T, type ModifierOp, type ModifierValue } from "../modifiers";
import { evalScaled, scalePerLevel, tierOf } from "../scaled";
import type { Grant, Scaled } from "../../../types/grants";

// Emite um modificador com a fonte do ramo já carimbada. Todo handler deste
// arquivo passa por aqui — é o único ponto que escreve na coleção.
function emitir(
  env: HandlerEnv,
  m: { target: string; value: ModifierValue; op?: ModifierOp; bonusType?: string; onlyUntrained?: boolean }
): void {
  env.out.modifiers.push({
    target: m.target,
    op: m.op ?? "add",
    value: m.value,
    ...(m.bonusType !== undefined ? { bonusType: m.bonusType } : {}),
    ...(m.onlyUntrained ? { onlyUntrained: true } : {}),
    ...(env.source ? { source: env.source } : {}),
  });
}

// Um Scaled vira o valor de um modificador: número quando dá, marcador adiado
// quando depende de atributo. A fase derivada fecha o adiado — ver
// engine/modifiers.ts::closeDeferred.
function valorDe(v: Scaled, env: HandlerEnv): ModifierValue {
  const r = evalScaled(v, env.ctx.level, env.ctx.categoryCounts);
  return r.kind === "value" ? r.n : { attr: r.attr, capByLevel: r.capByLevel };
}

export const attribute: Handler<"attribute"> = (g, env) => {
  emitir(env, { target: T.attribute(g.attr), value: g.value, bonusType: g.bonusType });
};

export const attributeChoice: Handler<"attributeChoice"> = (g, env) => {
  const { apply, visiting, actx } = env;
  // Açúcar sintático: desugar para um 'choice' equivalente — "value em
  // `count` atributos distintos, exceto `exclude`" — e reaproveitar toda
  // a maquinaria de resolução/pendência dos choices comuns.
  const options: Grant[] = ALL_ATTRS
    .filter((a) => !(g.exclude ?? []).includes(a))
    .map((attr) => ({ type: "attribute", attr, value: g.value }));
  apply({ type: "choice", choiceId: g.choiceId, pick: g.count, options }, visiting, actx);
};

export const attributeSwap: Handler<"attributeSwap"> = (g, env) => {
  const { out } = env;
  out.attributeSwaps.push({ scope: g.scope, from: g.from, to: g.to });
};

export const pv: Handler<"pv"> = (g, env) => {
  // value:Scaled (Parte C) tem precedência; senão a forma legada base/perLevel.
  const value =
    g.value === undefined
      ? scalePerLevel(g.base ?? 0, g.perLevel ?? 0, env.ctx.level)
      : valorDe(g.value, env);
  emitir(env, { target: T.pv, value });
};

export const pm: Handler<"pm"> = (g, env) => {
  const value =
    g.value === undefined
      ? scalePerLevel(g.base ?? 0, g.perLevel ?? 0, env.ctx.level) +
        (g.perPatamar ?? 0) * tierOf(env.ctx.level)
      : valorDe(g.value, env);
  emitir(env, { target: T.pm, value });
};

export const resistance: Handler<"resistance"> = (g, env) => {
  // Um Scaled adiado em resistência é dado malformado — a fase derivada só sabe
  // fechar alvos que o personagem tem (PV, PM, Defesa, perícia, carga). Não
  // vira resistência nenhuma, como sempre foi, mas agora dito em voz alta.
  const r = evalScaled(g.value, env.ctx.level, env.ctx.categoryCounts);
  if (r.kind === "value") emitir(env, { target: T.resistance(g.damageType), value: r.n });
};

export const defense: Handler<"defense"> = (g, env) => {
  emitir(env, { target: T.defense, value: valorDe(g.value, env), bonusType: g.bonusType });
};

export const movement: Handler<"movement"> = (g, env) => {
  // A distinção base/bônus vira a OPERAÇÃO do modificador, que é o que ela
  // sempre foi: base é absoluta (entre o 6m do Anão e o 12m do Elfo vale o
  // maior), bônus somam (+3m do Atlético com +3m do Mensageiro = +6m). Sem
  // ela, um +3m de poder era comparado com o 9m da raça e sumia.
  emitir(env, {
    target: T.movement(g.mode),
    value: g.value,
    op: g.kind === "bonus" ? "add" : "max",
    bonusType: g.bonusType,
  });
  // Flag, não número: não cabe na coleção de modificadores.
  if (g.ignoreLoadPenalty) env.out.movementIgnoresLoad.add(g.mode);
};

export const sense: Handler<"sense"> = (g, env) => {
  const { out } = env;
  out.senses.push({ sense: g.sense, range: g.range });
};

export const carryCapacity: Handler<"carryCapacity"> = (g, env) => {
  emitir(env, { target: T.carry, value: valorDe(g.value, env) });
};
