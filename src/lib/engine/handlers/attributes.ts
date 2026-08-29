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

import type { Handler } from "./types";
import { ALL_ATTRS, MOVEMENT_MODE, putTyped } from "../resolved";
import { evalScaled, scalePerLevel, tierOf } from "../scaled";
import type { Grant } from "../../../types/grants";

export const attribute: Handler<"attribute"> = (g, env) => {
  const { out } = env;
  if (g.bonusType) {
    let bucket = out.typedBonuses.attribute[g.attr];
    if (!bucket) { bucket = {}; out.typedBonuses.attribute[g.attr] = bucket; }
    putTyped(bucket, g.bonusType, g.value);
  } else {
    out.attributes[g.attr] = (out.attributes[g.attr] ?? 0) + g.value;
  }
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
  const { out, ctx } = env;
  // value:Scaled (Parte C) tem precedência; senão a forma legada base/perLevel.
  if (g.value === undefined) {
    out.pvFromGrants += scalePerLevel(g.base ?? 0, g.perLevel ?? 0, ctx.level);
    return;
  }
  const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
  if (r.kind === "deferred") out.attrScalings.push({ target: "pv", attr: r.attr, capByLevel: r.capByLevel });
  else out.pvFromGrants += r.n;
};

export const pm: Handler<"pm"> = (g, env) => {
  const { out, ctx } = env;
  if (g.value === undefined) {
    out.pmFromGrants +=
      scalePerLevel(g.base ?? 0, g.perLevel ?? 0, ctx.level) +
      (g.perPatamar ?? 0) * tierOf(ctx.level);
    return;
  }
  const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
  if (r.kind === "deferred") out.attrScalings.push({ target: "pm", attr: r.attr, capByLevel: r.capByLevel });
  else out.pmFromGrants += r.n;
};

export const resistance: Handler<"resistance"> = (g, env) => {
  const { out, ctx } = env;
  // O contrato do Scaled { attr } vale em pv/pm/defense/skillBonus/carry — são
  // os alvos que `attrScalings` sabe endereçar. Resistência não tem alvo, então
  // um valor adiado aqui é dado malformado: não vira resistência nenhuma, como
  // sempre foi, só que agora dito em voz alta em vez de virar um 0 calado.
  const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
  if (r.kind === "value") {
    out.resistances[g.damageType] = (out.resistances[g.damageType] ?? 0) + r.n;
  }
};

export const defense: Handler<"defense"> = (g, env) => {
  const { out, ctx } = env;
  const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
  if (r.kind === "deferred") {
    out.attrScalings.push({ target: "defense", attr: r.attr, capByLevel: r.capByLevel });
    return;
  }
  if (g.bonusType) putTyped(out.typedBonuses.defense, g.bonusType, r.n);
  else out.defenseBonus += r.n;
};

export const movement: Handler<"movement"> = (g, env) => {
  const { out } = env;
  if (g.bonusType) {
    let bucket = out.typedBonuses.movement[g.mode];
    if (!bucket) { bucket = {}; out.typedBonuses.movement[g.mode] = bucket; }
    putTyped(bucket, g.bonusType, g.value);
    return;
  }
  // Um grant é uma contribuição de um modo; fundi-la no que já existe é
  // exatamente o que MOVEMENT_MODE faz — a mesma regra que o merge usa.
  const contribuicao = {
    value: g.kind === "bonus" ? 0 : g.value,
    bonus: g.kind === "bonus" ? g.value : 0,
    ignoreLoadPenalty: g.ignoreLoadPenalty === true,
  };
  out.movement[g.mode] = MOVEMENT_MODE.merge(
    out.movement[g.mode] ?? MOVEMENT_MODE.empty(),
    contribuicao
  );
};

export const sense: Handler<"sense"> = (g, env) => {
  const { out } = env;
  out.senses.push({ sense: g.sense, range: g.range });
};

export const carryCapacity: Handler<"carryCapacity"> = (g, env) => {
  const { out, ctx } = env;
  // Mesma mecânica de pv/pm: { attr } vira escala resolvida no pipeline
  // (os modificadores só existem depois deste passo).
  const r = evalScaled(g.value, ctx.level, ctx.categoryCounts);
  if (r.kind === "deferred") out.attrScalings.push({ target: "carry", attr: r.attr, capByLevel: r.capByLevel });
  else out.carryCapacity += r.n;
};
