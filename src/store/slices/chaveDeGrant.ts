import type { Grant } from "../../types/grants";

// ============================================================
// IDENTIDADE DE UM GRANT
// ============================================================
// Duas chaves, com propósitos diferentes, e confundi-las já custou bug:
//
//   grantKey  chave PREFIXADA ("skill:Luta", "ability:acolito-devoto"), usada
//             só para deduplicar dentro de resolvedChoices.
//   optionId  id CRU, idêntico ao OptionVM.id do picker (perícia→nome,
//             poder→abilityId, item→itemId, escolha aninhada→choiceId). É por
//             ele que se casa o clique do usuário com a opção.
//
// Vivem aqui porque origem e escolhas precisam das duas.

export function grantKey(g: Grant): string {
  if (g.type === "skill") return `skill:${(g as { type: "skill"; skill: string }).skill}`;
  if (g.type === "ability") return `ability:${(g as { type: "ability"; abilityId: string }).abilityId}`;
  if (g.type === "choice") return `choice:${g.choiceId}`;
  return JSON.stringify(g);
}

// Id "cru" de uma opção, idêntico ao OptionVM.id do picker (perícia→nome,
// poder→abilityId, item→itemId, escolha aninhada→choiceId) — usado p/ casar
// o clique do usuário, ≠ do grantKey prefixado (que é só p/ dedup interno
// de resolvedChoices).
export function optionId(g: Grant): string {
  if (g.type === "skill") return g.skill;
  if (g.type === "ability") return g.abilityId;
  if (g.type === "item") return g.itemId;
  if (g.type === "choice") return g.choiceId;
  return g.type;
}
