// ============================================================
// INVENTÁRIO DERIVADO — itens concedidos vêm de GRANTS, não de injeção
// ============================================================
//
// Retira a injeção imperativa (setOrigin / applyArcanePathEffects empurravam
// itens em creationInventory). Aqui os itens concedidos são DERIVADOS de
// resolved.items — então revertem sozinhos quando a escolha é desfeita, e a
// persistência guarda só inputs+escolhas (o item é re-derivado).

import { CREATION_ITEMS } from "../constants/items";
import type { CreationItem, CreationItemDef, EquipSlot } from "../constants/items";
import type { ResolvedGrants } from "./grants";

// Defs de itens concedidos que NÃO estão no catálogo base (Caminho do Arcanista).
const GRANTED_ITEM_DEFS: Record<string, CreationItemDef> = {
  "arcana-grimorio": {
    name: "Grimório",
    category: "gear",
    weight: 1,
    price: "—",
    equipSlot: "offHand",
    traits: ["foco"],
    description:
      "Tomo de conjuração do Mago. Concedido pelo Caminho do Arcanista — derivado de um grant, não comprado.",
  },
};

// Resolve o itemId de um grant 'item' para um CreationItemDef (ou null se for
// moeda como "15 TO", ou um id desconhecido).
export function resolveGrantItemDef(itemId: string): CreationItemDef | null {
  if (CREATION_ITEMS[itemId]) return CREATION_ITEMS[itemId];
  if (GRANTED_ITEM_DEFS[itemId]) return GRANTED_ITEM_DEFS[itemId];
  // Foco do Bruxo: "arcana-foco:Cajado" → item de foco no slot do implemento.
  if (itemId.startsWith("arcana-foco:")) {
    const focus = itemId.split(":")[1] ?? "Foco";
    return {
      name: `Foco: ${focus}`,
      category: "gear",
      weight: 0.5,
      price: "—",
      equipSlot: "offHand",
      traits: ["foco"],
      description: `Foco arcano (${focus}) concedido pelo pacto do Bruxo — derivado de um grant.`,
    };
  }
  return null; // moeda/itens não-físicos: não viram item de inventário
}

// Itens concedidos (derivados) prontos para a mochila/paper-doll, marcados
// granted:true (não removíveis pela UI). instanceId estável por itemId.
export function grantedCreationItems(resolved: ResolvedGrants): CreationItem[] {
  const out: CreationItem[] = [];
  for (const { itemId, qty } of resolved.items) {
    const def = resolveGrantItemDef(itemId);
    if (!def) continue;
    for (let n = 0; n < Math.max(1, qty); n++) {
      out.push({ ...def, instanceId: `granted-${itemId}-${n}`, granted: true });
    }
  }
  return out;
}

const SLOT_CATEGORIES = new Set(["companion", "mount", "vehicle"]);

// Separa os itens DERIVADOS de grants: companion/mount/vehicle vão para o slot
// dedicado (nunca para o pool/mochila → não contam carga); o resto, para o pool.
export function splitGrantedItems(
  resolved: ResolvedGrants
): { pool: CreationItem[]; slots: Partial<Record<EquipSlot, CreationItem>> } {
  const pool: CreationItem[] = [];
  const slots: Partial<Record<EquipSlot, CreationItem>> = {};
  for (const item of grantedCreationItems(resolved)) {
    if (SLOT_CATEGORIES.has(item.category)) {
      slots[item.category as EquipSlot] = item; // último vence (1 por slot)
    } else {
      pool.push(item);
    }
  }
  return { pool, slots };
}

// Inventário EFETIVO = itens concedidos (derivados) + pool do jogador.
// Dedup defensivo por instanceId (o pool nunca deve conter granted-*).
export function effectiveInventory(
  resolved: ResolvedGrants,
  userPool: CreationItem[]
): CreationItem[] {
  const granted = grantedCreationItems(resolved);
  const seen = new Set(granted.map((g) => g.instanceId));
  return [...granted, ...userPool.filter((i) => !seen.has(i.instanceId))];
}
