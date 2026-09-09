// ============================================================
// HANDLERS — ESTRUTURA
// Os grants que contêm outros grants: habilidade (com expansão recursiva e
// guarda de ciclo), item, escolha, pacote e condicional.
// ============================================================
//
// Um handler por variante de Grant. O registry em ./index.ts exige a chave de
// cada variante (tipo mapeado sobre Grant["type"]), então uma variante nova sem
// handler não compila — mais forte que o `never` do switch, que só avisava no
// `default` depois que alguém escrevia o `case`.

import type { Handler } from "./types";
import { resolveItemChoice } from "../itemChoice";
import { resolveEntityQuery } from "../queryResolver";
import type { Grant } from "../../../types/grants";

export const ability: Handler<"ability"> = (g, env) => {
  const { out, ctx, apply, visiting, actx, namespace } = env;
  out.abilities.add(g.abilityId);
  // Parte A: expansão recursiva dos efeitos da habilidade.
  // Habilidades "active"/"reaction" só expandem grants se estiverem em activeToggles.
  const def = ctx.abilityDefs?.[g.abilityId];
  if (def?.grants && !visiting.has(g.abilityId)) {
    const isActive = def.type === "active" || def.type === "reaction";
    if (isActive && !ctx.activeToggles?.includes(g.abilityId)) return;
    // Poder repetível escolhido dentro de um choice: as escolhas
    // internas dele passam a viver sob a chave daquela aquisição.
    const repetivel = ctx.powerCatalog?.find((p) => p.id === g.abilityId)?.repeatable;
    const nextNamespace =
      repetivel && actx.acquiredAt ? actx.acquiredAt : namespace;
    // Marca a entrada e desmarca na saída, em vez de copiar o Set a cada
    // expansão. O que a cópia dava — um irmão poder visitar a mesma habilidade
    // que o outro visitou — o `delete` dá igual: o id só fica marcado enquanto
    // a subárvore DELE está sendo percorrida, que é o que "mesma cadeia"
    // significa. Uma alocação a menos por habilidade, num caminho que roda a
    // cada re-resolução.
    visiting.add(g.abilityId);
    for (const ig of def.grants)
      apply(ig, visiting, { source: g.abilityId, acquiredAt: actx.acquiredAt, namespace: nextNamespace });
    visiting.delete(g.abilityId);
  }
};

export const item: Handler<"item"> = (g, env) => {
  const { out } = env;
  out.items.push({ itemId: g.itemId, qty: g.qty ?? 1 });
};

export const choice: Handler<"choice"> = (g, env) => {
  const { out, ctx, apply, visiting, choiceIdOf, resolvedChoices, actx } = env;
  // Generaliza isFinalized: resolvedChoices guarda os grants já
  // escolhidos (mapeados pela UI/adaptadores). Aplica-os; se ainda
  // faltam escolhas, enfileira em pendingChoices para a UI cobrar.
  const choiceId = choiceIdOf(g.choiceId);
  const chosen = resolvedChoices[choiceId] ?? [];
  // recursão: sub-grants escolhidos, sabendo ONDE foram escolhidos
  for (const og of chosen) apply(og, visiting, { ...actx, acquiredAt: choiceId });
  if (chosen.length < g.pick) {
    // Resolve query dinamicamente (aditiva sobre g.options)
    let queryOptions: Grant[] = [];
    if (g.query) {
      queryOptions = resolveEntityQuery(g.query, {
        items: ctx.itemCatalog ?? {},
        powers: ctx.powerCatalog,
        spells: ctx.spells,
        skills: ctx.skills,
        maxCircle: ctx.maxCircle,
        casterSchools: ctx.casterSchools,
      });
    }
    const allOptions = [...(g.options ?? []), ...queryOptions];

    // Parte F: remove colisões de perícias já treinadas
    const colliding: string[] = [];
    const offered = allOptions.filter((o) => {
      if (o.type === "skill" && ctx.trainedSkills?.has(o.skill)) {
        colliding.push(o.skill);
        return false;
      }
      return true;
    });

    out.pendingChoices.push({
      choiceId,
      pick: g.pick,
      remaining: g.pick - chosen.length,
      options: offered,
      ...(g.swappable ? { swappable: g.swappable } : {}),
      ...(colliding.length ? { collidingSkills: colliding } : {}),
      ...(g.query ? { query: g.query } : {}),
      ...(g.label ? { label: g.label } : {}),
    });
  }
};

export const itemChoice: Handler<"itemChoice"> = (g, env) => {
  const { out, ctx, apply, visiting, choiceIdOf, resolvedChoices, actx } = env;
  // Mesmo mecanismo de "choice" (resolvedChoices/pendingChoices), mas as
  // opções vêm de resolveItemChoice(filter) em vez de options/query.
  const choiceId = choiceIdOf(g.choiceId);
  const chosen = resolvedChoices[choiceId] ?? [];
  for (const og of chosen) apply(og, visiting, { ...actx, acquiredAt: choiceId });
  if (chosen.length < g.quantity) {
    const options = resolveItemChoice(g.filter, ctx.itemCatalog ?? {}).map(
      (it) => ({ type: "item" as const, itemId: it.name })
    );
    out.pendingChoices.push({
      choiceId,
      pick: g.quantity,
      remaining: g.quantity - chosen.length,
      options,
      label: g.label,
    });
  }
};

export const grantBundle: Handler<"grantBundle"> = (g, env) => {
  const { apply, visiting, actx } = env;
  // `grants` pode faltar ou vir null em dado de fora — não é motivo para
  // derrubar a ficha inteira; o pacote simplesmente não concede nada.
  for (const ig of g.grants ?? []) apply(ig, visiting, actx);
};

export const conditional: Handler<"conditional"> = (g, env) => {
  const { out } = env;
  // Parte B: não avalia agora — adia para o pipeline, que tem o
  // personagem derivado (atributos finais + equipamento) para checar
  // CONDITIONS[when]. Guarda intacto (homebrew só declara `when`).
  out.conditionals.push({ when: g.when, grants: g.grants });
};
