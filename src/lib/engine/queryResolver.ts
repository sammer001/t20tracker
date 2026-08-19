// ============================================================
// RESOLVEDOR DE QUERY DE ENTIDADE — converte EntityQuery → Grant[]
// ============================================================
// Puro. Recebe os catálogos por parâmetro (sem import circular com grants.ts).

import type { EntityQuery, Grant } from "../../types/grants";
import type { CreationItemDef } from "../constants/items";
import type { Power } from "../../types/powers";
import type { SkillDef } from "../constants/skills";
import { isExclusive } from "./itemChoice";
import type { SpellDef } from "../constants/spells";

// ExtendedItemDef aceita todos os campos de CreationItemDef mais campos
// opcionais que serão adicionados em tarefas futuras (tags, companion, etc.).
// Isso evita modificar items.ts antes da Task 2.1 e mantém o resolver
// compilável com catálogos que usam category/equipSlot estendidos.
type ExtendedItemDef = Omit<CreationItemDef, "category" | "equipSlot"> & {
  category: string;
  equipSlot: string;
  tags?: string[];
};

export interface QueryCatalogs {
  items: Record<string, ExtendedItemDef>;
  powers?: Power[];
  skills?: Record<string, SkillDef>;
  spells?: SpellDef[];
}

// "50 TO" → 50; "1.500 TO" → 1500; "—"/vazio/não-numérico → 0 (sempre passa em maxPrice).
export function parsePriceTO(price: string): number {
  const digits = price.replace(/\./g, "").match(/\d+/);
  return digits ? Number(digits[0]) : 0;
}

export function resolveEntityQuery(query: EntityQuery, catalogs: QueryCatalogs): Grant[] {
  switch (query.entity) {
    case "item": {
      const out: Grant[] = [];
      for (const [itemId, def] of Object.entries(catalogs.items)) {
        if (isExclusive(def, query.tags)) continue;
        if (query.category && !query.category.includes(def.category)) continue;
        if (query.weaponCategory && def.weaponCategory !== query.weaponCategory) continue;
        if (query.maxPrice !== undefined && parsePriceTO(def.price) > query.maxPrice) continue;
        if (query.tags && !query.tags.every((t) => def.tags?.includes(t))) continue;
        out.push({ type: "item", itemId });
      }
      return out;
    }
    case "power": {
      const powers = catalogs.powers ?? [];
      return powers
        .filter((p) => !query.category || query.category.includes(p.category))
        // sourceClasses só restringe poderes que TÊM sourceClasses (poderes de
        // classe). Poderes gerais (sourceClasses ausente) sempre passam — é o
        // que permite uma query "poderes de X OU qualquer poder geral" (ver
        // "Substituindo Poderes de Classe" no livro: ao ganhar poder de classe,
        // pode trocar por um poder geral).
        .filter((p) => !query.sourceClasses || !p.sourceClasses || p.sourceClasses.some((c) => query.sourceClasses!.includes(c)))
        .map((p) => ({ type: "ability", abilityId: p.id }));
    }
    case "spell": {
      const spells = catalogs.spells ?? [];
      return spells
        .filter((s) => query.circle === undefined || s.circle === query.circle)
        .filter((s) => !query.school || query.school.includes(s.school))
        .filter((s) => !query.tradition || s.tradition === query.tradition || s.tradition === "ambas")
        .map((s) => ({
          type: "spell",
          spellId: s.id,
          ...(query.castingAttr ? { castingAttr: query.castingAttr } : {}),
        }));
    }
    case "skill": {
      const skills = Object.values(catalogs.skills ?? {});
      return skills
        .filter((s) => !query.exclude || !query.exclude.includes(s.name))
        .map((s) => ({ type: "skill", skill: s.name }));
    }
    default: {
      const _: never = query;
      void _;
      return [];
    }
  }
}
