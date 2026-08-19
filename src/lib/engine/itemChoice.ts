// ============================================================
// RESOLVEDOR DE FILTRO DE ITEM — usado pelo grant `itemChoice`
// ============================================================
// Puro. A UI de criação de personagem (picker de arma/ferramenta) consome
// isto depois — não construída nesta entrega (ver docs/content-gaps.md).

import type { ItemFilter } from "../../types/grants";
import type { CreationItemDef } from "../constants/items";

// ponytail: weaponRange não foi populado item-a-item no catálogo — toda arma
// já tem `groups:["ranged"|"melee", ...]` (usado por attackBonus/damageBonus),
// que é o mesmo dado. Deriva daqui em vez de duplicar a tag em ~43 entradas;
// `def.weaponRange` explícito (se algum dia precisar divergir) sempre vence.
export function effectiveWeaponRange(def: CreationItemDef): "melee" | "ranged" | undefined {
  if (def.weaponRange) return def.weaponRange;
  if (def.category !== "weapon") return undefined;
  return def.groups?.includes("ranged") ? "ranged" : "melee";
}

// Item marcado `exclusivo` só aparece se a pool pedir a tag explicitamente.
// Sem isso, um utensílio de taverna cai em toda query ampla de item (a
// Herança do Herdeiro varre o catálogo inteiro por preço).
export function isExclusive(
  def: { tags?: string[] },
  askedTags: string[] | undefined
): boolean {
  return !!def.tags?.includes("exclusivo") && !askedTags?.includes("exclusivo");
}

export function resolveItemChoice(
  filter: ItemFilter,
  catalog: Record<string, CreationItemDef>
): CreationItemDef[] {
  const weaponCats = filter.weaponCategory === undefined
    ? undefined
    : Array.isArray(filter.weaponCategory) ? filter.weaponCategory : [filter.weaponCategory];

  return Object.values(catalog).filter((def) => {
    if (isExclusive(def, filter.tags)) return false;
    if (filter.itemCategory && !filter.itemCategory.includes(def.category)) return false;
    if (weaponCats && (!def.weaponCategory || !weaponCats.includes(def.weaponCategory))) return false;
    if (filter.weaponRange && effectiveWeaponRange(def) !== filter.weaponRange) return false;
    if (filter.quality && (def.quality ?? "standard") !== filter.quality) return false;
    if (filter.tags && !filter.tags.every((t) => def.tags?.includes(t))) return false;
    return true;
  });
}
