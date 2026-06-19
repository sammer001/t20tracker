// ============================================================
// ANÃO — raça migrada para o contrato de Grants (PoC)
// ============================================================
//
// Reaproveita ANAO_GRANTS (fonte canônica em constants/raceGrants),
// que já cobre attribute / sense / movement / pv (perLevel) / ability
// e agora também weaponCategory (Tradição de Heredrimm).

import type { RaceDef } from "./types";
import { ANAO_GRANTS } from "../../constants/raceGrants";

export const ANAO: RaceDef = {
  id: "anao",
  name: "Anão",
  description:
    "Povo robusto e teimoso das montanhas, mestres da forja e da pedra. Resistentes como a rocha e leais até a morte ao seu clã.",
  creatureType: "Humanoide",
  size: "Médio",
  grants: ANAO_GRANTS,
  supplementSource: "Livro Básico",
};
