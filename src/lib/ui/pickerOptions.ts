// src/lib/ui/pickerOptions.ts
import type { Grant, PendingChoice } from "../../types/grants";
import { resolveEntityQuery, type QueryCatalogs } from "../engine/queryResolver";
import { ATTR_ABBR } from "../constants/skills";

export type OptionState = "selected" | "available" | "lockedLimit" | "alreadyOwned";

export interface OptionVM {
  id: string;
  title: string;
  description?: string;
  typeTag?: { label: string; tone: "skill" | "power" | "item" };
  state: OptionState;
  reason?: string;
  grant?: Grant;
  inactive?: boolean; // selecionado mas mecanicamente inativo (ex: poder sem símbolo sagrado)
}

function grantKey(g: Grant): string {
  if (g.type === "item") return g.itemId;
  if (g.type === "ability") return g.abilityId;
  if (g.type === "skill") return g.skill;
  return g.type;
}

// Descrições placeholder do catálogo (começam com "//") não vão pra UI.
function cleanDesc(d: string | undefined): string | undefined {
  return d && !d.trimStart().startsWith("//") ? d : undefined;
}

function grantView(
  g: Grant,
  catalogs: QueryCatalogs
): Pick<OptionVM, "id" | "title" | "description" | "typeTag"> {
  switch (g.type) {
    case "item": {
      const def = catalogs.items[g.itemId];
      return { id: g.itemId, title: def?.name ?? g.itemId, typeTag: { label: "Item", tone: "item" } };
    }
    case "ability": {
      const p = catalogs.powers?.find((pw) => pw.id === g.abilityId);
      return { id: g.abilityId, title: p?.name ?? g.abilityId, description: cleanDesc(p?.description), typeTag: { label: "Poder", tone: "power" } };
    }
    case "skill": {
      const def = catalogs.skills?.[g.skill];
      const label = def ? `Perícia · ${ATTR_ABBR[def.attr]}` : "Perícia";
      return { id: g.skill, title: g.skill, description: cleanDesc(def?.description), typeTag: { label, tone: "skill" } };
    }
    default:
      return { id: grantKey(g), title: grantKey(g) };
  }
}

export function buildPickerOptions(
  choice: PendingChoice,
  catalogs: QueryCatalogs,
  selectedIds: string[]
): OptionVM[] {
  const rawGrants: Grant[] = choice.query
    ? resolveEntityQuery(choice.query, catalogs)
    : choice.options;
  const atLimit = selectedIds.length >= choice.pick;

  const main: OptionVM[] = rawGrants.map((g) => {
    const view = grantView(g, catalogs);
    const selected = selectedIds.includes(view.id);
    const state: OptionState = selected ? "selected" : atLimit ? "lockedLimit" : "available";
    return {
      ...view,
      grant: g,
      state,
      reason: state === "lockedLimit" ? `limite ${choice.pick}/${choice.pick} atingido` : undefined,
    };
  });

  const colliding: OptionVM[] = (choice.collidingSkills ?? []).map((skill) => ({
    id: skill,
    title: skill,
    typeTag: { label: "Perícia", tone: "skill" as const },
    state: "alreadyOwned" as const,
    reason: "já treinada",
    grant: { type: "skill", skill } as Grant,
  }));

  return [...main, ...colliding];
}
