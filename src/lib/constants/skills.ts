// ============================================================
// PERÍCIAS DE TORMENTA20 — Livro Básico (JDA)
// ============================================================

import type { AttributeKey } from "../../types";

export interface SkillDef {
  name: string;
  attr: AttributeKey;
  // Pode ser usada sem treinamento?
  untrained: boolean;
  // Descrição curta da perícia — fonte única (puxada pelos pickers). Opcional:
  // preenchida incrementalmente; ausente = card sem descrição.
  description?: string;
}

export const SKILLS: SkillDef[] = [
  { name: "Acrobacia",   attr: "dex", untrained: true  },
  { name: "Adestramento",attr: "cha", untrained: false },
  { name: "Atletismo",   attr: "str", untrained: true  },
  { name: "Atuação",     attr: "cha", untrained: true  },
  { name: "Cavalgar",    attr: "dex", untrained: false },
  { name: "Conhecimento",attr: "int", untrained: false },
  { name: "Cura",        attr: "wis", untrained: true  },
  { name: "Diplomacia",  attr: "cha", untrained: true  },
  { name: "Enganação",   attr: "cha", untrained: true  },
  { name: "Fortitude",   attr: "con", untrained: false },
  { name: "Furtividade", attr: "dex", untrained: true  },
  { name: "Guerra",      attr: "int", untrained: false },
  { name: "Iniciativa",  attr: "dex", untrained: true  },
  { name: "Intimidação", attr: "cha", untrained: true  },
  { name: "Intuição",    attr: "wis", untrained: true  },
  { name: "Investigação",attr: "int", untrained: false },
  { name: "Jogatina",    attr: "cha", untrained: true  },
  { name: "Ladinagem",   attr: "dex", untrained: false },
  { name: "Luta",        attr: "str", untrained: false },
  { name: "Misticismo",  attr: "int", untrained: false },
  { name: "Nobreza",     attr: "int", untrained: false },
  { name: "Ofício",      attr: "int", untrained: false },
  { name: "Percepção",   attr: "wis", untrained: true  },
  { name: "Pilotagem",   attr: "dex", untrained: false },
  { name: "Pontaria",    attr: "dex", untrained: false },
  { name: "Reflexos",    attr: "dex", untrained: false },
  { name: "Religião",    attr: "wis", untrained: false },
  { name: "Sobrevivência",attr: "wis",untrained: true  },
  { name: "Vontade",     attr: "wis", untrained: false },
];

export const SKILL_BY_NAME: Record<string, SkillDef> = Object.fromEntries(
  SKILLS.map((s) => [s.name, s])
);

// ─── Agrupamentos especiais (T20) ─────────────────────────────
// Fortitude, Reflexos e Vontade são perícias, mas a ficha as destaca como
// "Resistências"; Iniciativa também é perícia, exibida à parte. As perícias
// baseadas em FOR/DES sofrem a penalidade de armadura (ver pipeline).
export const RESISTANCE_SKILLS = ["Fortitude", "Reflexos", "Vontade"] as const;
export const INITIATIVE_SKILL = "Iniciativa";

// Perícias afetadas pela penalidade de armadura (baseadas em FOR ou DES,
// exceto as que não envolvem mobilidade — aqui usamos o atributo-chave).
export function skillTakesArmorPenalty(skill: SkillDef): boolean {
  return skill.attr === "str" || skill.attr === "dex";
}

export const ATTR_ABBR: Record<AttributeKey, string> = {
  str: "For",
  dex: "Des",
  con: "Con",
  int: "Int",
  wis: "Sab",
  cha: "Car",
};
