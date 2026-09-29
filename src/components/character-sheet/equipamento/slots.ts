// Regras do paper doll: a grade do corpo, o que cada slot aceita e para
// onde vai um item clicado. Puro — sem React, testável sozinho.

import { type CreationItem, type EquipSlot, type ItemCategory, type ItemKind } from "../../../lib/constants/items";

// ─── Paper doll layout: 3 colunas × 4 linhas ─────────────────
// null = célula vazia (espaçador visual). Sem slot "acessório": focos vão para
// a mão secundária; anéis e colar têm slots TIPADOS próprios. Sem slot de
// escudo próprio: escudo entra na mão secundária, junto de armas leves/focos
// (senão dava pra equipar arma 1M + arma leve + escudo ao mesmo tempo).
export const BODY_GRID: (EquipSlot | null)[][] = [
  ["colar",        "head", null     ],
  ["mainHand",     "body", "offHand"],
  ["rangedWeapon", "feet", null     ],
  ["anel1",        null,   "anel2"  ],
];

// ─── Aceitação por slot (DECLARATIVA) ─────────────────────────
// Cada slot declara O QUE aceita — por equipSlot natural, categoria, kind
// (slots tipados) e/ou trait. A validação do drop lê isto; nada hardcoded por
// item. `twoHandBlocks` = indisponível quando a mão principal está em 2 mãos.
interface SlotAccept {
  equipSlot?: EquipSlot;       // casa com item.equipSlot (head/body/feet/mainHand)
  categories?: ItemCategory[]; // casa com item.category (escudo)
  kinds?: ItemKind[];          // slots tipados (anel ↔ ring, colar ↔ necklace)
  traits?: string[];           // aceita se o item tiver QUALQUER um destes traits
  twoHandBlocks?: boolean;
}

const SLOT_ACCEPT: Record<Exclude<EquipSlot, "none">, SlotAccept> = {
  head:         { equipSlot: "head" },
  body:         { equipSlot: "body" },
  feet:         { equipSlot: "feet" },
  mainHand:     { equipSlot: "mainHand" },
  rangedWeapon: { traits: ["distancia"] },
  // Mão secundária: arma leve OU escudo OU foco empunhável (símbolo/grimório…).
  // Só cabe UM dos três por vez — é o que impede empunhar arma leve + escudo juntos.
  offHand:      { traits: ["leve", "foco"], categories: ["shield"], twoHandBlocks: true },
  colar:        { kinds: ["necklace"] },
  anel1:        { kinds: ["ring"] },
  anel2:        { kinds: ["ring"] },
  companion:    { equipSlot: "companion" },
  mount:        { equipSlot: "mount" },
  vehicle:      { equipSlot: "vehicle" },
};

// ─── Regra de compatibilidade de slot (lê SLOT_ACCEPT) ────────
export function isCompatibleWithSlot(
  item: CreationItem,
  slot: EquipSlot,
  twoHandBlocked: boolean
): boolean {
  if (slot === "none") return false;
  const rule = SLOT_ACCEPT[slot];
  if (rule.twoHandBlocks && twoHandBlocked) return false;
  if (rule.equipSlot && item.equipSlot === rule.equipSlot) return true;
  if (rule.categories?.includes(item.category)) return true;
  if (rule.kinds && item.kind && rule.kinds.includes(item.kind)) return true;
  if (rule.traits?.some((t) => item.traits?.includes(t))) return true;
  return false;
}

// Ordem de preferência de slots para o clique (1º livre e compatível vence).
function preferredSlots(item: CreationItem): EquipSlot[] {
  if (item.traits?.includes("distancia")) return ["rangedWeapon"];
  if (item.category === "shield")          return ["offHand"];
  if (item.kind === "ring")                return ["anel1", "anel2"];
  if (item.kind === "necklace")            return ["colar"];
  const out: EquipSlot[] = [];
  if (item.equipSlot !== "none") out.push(item.equipSlot); // natural primeiro
  // arma leve e focos também cabem na mão secundária
  if (item.traits?.includes("leve") || item.traits?.includes("foco")) out.push("offHand");
  return out;
}

// ─── Slot escolhido por um toque na mochila ───────────────────
// 1º slot livre e compatível; se TODOS os compatíveis estiverem ocupados,
// devolve o 1º da ordem de preferência — o toque então TROCA o que está
// equipado. Sem esse fallback, tocar numa arma com a mão cheia não fazia
// nada, e o drag (pouco confiável no toque) virava o único jeito de trocar.
// null = item não equipável em lugar nenhum.
export function slotForClick(
  item: CreationItem,
  equipped: Partial<Record<EquipSlot, CreationItem>>,
  twoHandBlocked: boolean
): EquipSlot | null {
  if (item.equipSlot === "none") return null;
  const compativeis = preferredSlots(item).filter((slot) =>
    isCompatibleWithSlot(item, slot, twoHandBlocked)
  );
  return compativeis.find((slot) => !equipped[slot]) ?? compativeis[0] ?? null;
}
