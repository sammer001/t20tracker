// ============================================================
// CATÁLOGO UNIFICADO DE PODERES
// ============================================================
// ALL_POWERS alimenta o motor (abilityDefs + query) e o picker. A separação
// por arquivo (combat/destiny/magic/tormenta/race/group/origin) é por ergonomia; a
// correção dos pools de query vem de `category`, não do arquivo.

import type { Power } from "../../../types/powers";
import { COMBAT_POWERS } from "./combat";
import { DESTINY_POWERS } from "./destiny";
import { MAGIC_POWERS } from "./magic";
import { TORMENTA_POWERS } from "./tormenta";
import { ORIGIN_POWERS } from "./origin";
import { RACE_POWERS } from "./race";
import { GROUP_POWERS } from "./group";
import { CLASS_POWERS } from "./class";

export const ALL_POWERS: Power[] = [
  ...COMBAT_POWERS,
  ...DESTINY_POWERS,
  ...MAGIC_POWERS,
  ...TORMENTA_POWERS,
  ...RACE_POWERS,
  ...GROUP_POWERS,
  ...ORIGIN_POWERS,
  ...CLASS_POWERS,
];

export const POWER_BY_ID: Record<string, Power> = Object.fromEntries(
  ALL_POWERS.map((p) => [p.id, p])
);
