// ============================================================
// CATÁLOGO UNIFICADO DE PODERES
// ============================================================
// ALL_POWERS alimenta o motor (abilityDefs + query) e o picker. A separação
// general/origin é por arquivo (ergonomia); a correção dos pools de query vem
// de category: "granted" nos exclusivos, não do arquivo.

import type { Power } from "../../../types/powers";
import { GENERAL_POWERS } from "./general";
import { ORIGIN_POWERS } from "./origin";

export const ALL_POWERS: Power[] = [...GENERAL_POWERS, ...ORIGIN_POWERS];

export const POWER_BY_ID: Record<string, Power> = Object.fromEntries(
  ALL_POWERS.map((p) => [p.id, p])
);
