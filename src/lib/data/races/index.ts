// ============================================================
// REGISTRO DE RAÇAS — fonte da verdade do catálogo (Parte A)
// ============================================================
//
// Indexado pelo slug do nome. Adicionar uma raça = criar um arquivo
// e registrá-lo aqui. Convive com constants/raceGrants (Anão continua
// sendo a fonte canônica dos grants do Anão; aqui ele é só embrulhado).
//
// Subconjunto representativo:
//   • Anão   — contrato rico migrado (PoC), exercita weaponCategory
//   • Humano — attributeChoice livre (pick 3, sem exclusão)
//   • Osteon — attributeChoice com exclusão (exceto CON)
//
// TODO (drop-in): Aggelus, Dahllan, Elfo, Goblin, Golem, Hynne, Kliren,
// Lefou, Medusa, Minotauro, Qareen, Sereia/Tritão, Silfide, Suraggel, Trog.

import type { RaceDef } from "./types";
import type { Grant } from "../../../types/grants";
import { classSlug } from "../../constants/classAbilities";
import { ANAO } from "./anao";
import { HUMANO } from "./humano";
import { OSTEON } from "./osteon";

export type { RaceDef } from "./types";

export const RACE_DEFS: Record<string, RaceDef> = {
  anao: ANAO,
  humano: HUMANO,
  osteon: OSTEON,
};

export function getRaceDef(raceName: string | undefined): RaceDef | undefined {
  if (!raceName) return undefined;
  return RACE_DEFS[classSlug(raceName)];
}

// Grants da raça por nome (undefined → []). A raça não é level-aware no
// básico, mas a assinatura fica pronta caso uma raça homebrew precise.
export function getRaceDefGrants(raceName: string | undefined): Grant[] {
  return getRaceDef(raceName)?.grants ?? [];
}
