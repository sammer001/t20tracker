// ============================================================
// CATALOG CARDS — mapeia catálogos → props de card (páginas de Regras)
// ============================================================
// Puro e testável: nenhum JSX aqui.

// O tipo nasce em lib/character/buildCharacter; CharacterSheet apenas o
// re-exportava. Importar dali fazia lib/ depender de components/ — inversão
// de camada por um atalho de import, sem nada em troca.
import type { RaceOption } from "../character/buildCharacter";
import { CLASS_DEFS, type ClassDef } from "../data/classes";

const ATTR_LABEL: Record<string, string> = {
  str: "FOR", dex: "DES", con: "CON", int: "INT", wis: "SAB", cha: "CAR",
};

export interface CatalogCard {
  name: string;
  description: string;
  chips: string[];
  stats: string[];
  skills: string[];
}

function signed(n: number): string {
  return n > 0 ? `+${n}` : `−${Math.abs(n)}`;
}

export function raceCard(race: RaceOption): CatalogCard {
  const chips: string[] = [];
  const fixed: [string, number][] = [
    ["str", race.strBonus], ["dex", race.dexBonus], ["con", race.conBonus],
    ["int", race.intBonus], ["wis", race.wisBonus], ["cha", race.chaBonus],
  ];
  for (const [attr, value] of fixed) {
    if (value !== 0) chips.push(`${ATTR_LABEL[attr]} ${signed(value)}`);
  }
  if (race.flexibleAttrCount > 0) {
    const exceto = (race.restrictedAttrs ?? []).map((a) => ATTR_LABEL[a] ?? a).join(", ");
    chips.push(
      `+1 em ${race.flexibleAttrCount} atributos à escolha${exceto ? ` (exceto ${exceto})` : ""}`
    );
  }
  return { name: race.name, description: race.description, chips, stats: [], skills: [] };
}

export function classCard(def: ClassDef): CatalogCard {
  const description =
    !def.description || def.description === "TODO"
      ? "Descrição em breve — consulte o Livro Básico."
      : def.description;
  return {
    name: def.name,
    description,
    chips: [],
    stats: [
      `${def.pvBase} PV`,
      `+${def.pvPerLevel} PV/nível`,
      `${def.pmPerLevel} PM/nível`,
      `${def.trainedSkillsCount} perícias treinadas`,
    ],
    skills: def.skillList ?? def.fixedSkills,
  };
}

export function allClassCards(): CatalogCard[] {
  return Object.values(CLASS_DEFS).map(classCard);
}
