// ============================================================
// REGISTRO DE CLASSES — fonte da verdade do catálogo (Parte A)
// ============================================================
//
// Indexado pelo slug do nome (mesma convenção de CLASS_ABILITIES /
// CLASS_PROFICIENCIES). Adicionar uma classe = criar um arquivo e
// registrá-lo aqui; nenhum componente precisa mudar.
//
// Subconjunto representativo populado (provando o esquema ponta-a-ponta):
//   • Clérigo   — conjurador divino + devoto automático (PoC)
//   • Guerreiro — marcial puro (não conjura)
//   • Arcanista — conjurador arcano com nó 'choice' (Caminho do Arcanista)
//
// TODO (drop-in, mesma forma): Bárbaro, Bucaneiro, Caçador, Cavaleiro,
// Inventor, Ladino, Lutador, Nobre, Paladino. Cada um é puro dado.

import type { ClassDef } from "./types";
import type { Grant } from "../../../types/grants";
import { classSlug } from "../../constants/classAbilities";
import { CLERIGO } from "./clerigo";
import { GUERREIRO } from "./guerreiro";
import { ARCANISTA } from "./arcanista";
import { BARDO } from "./bardo";
import { DRUIDA } from "./druida";

export type { ClassDef } from "./types";

export const CLASS_DEFS: Record<string, ClassDef> = {
  clerigo: CLERIGO,
  guerreiro: GUERREIRO,
  arcanista: ARCANISTA,
  bardo: BARDO,
  druida: DRUIDA,
};

export function getClassDef(className: string | undefined): ClassDef | undefined {
  if (!className) return undefined;
  return CLASS_DEFS[classSlug(className)];
}

// Expressa a ClassDef inteira como Grant[] (level-aware). Proficiências e
// perícias fixas são features de 1º nível, então também viram grants — assim
// o ClassDef fica 100% no contrato e o pipeline as deriva como qualquer fonte.
export function classDefGrants(def: ClassDef, level: number): Grant[] {
  const out: Grant[] = [];
  for (const id of def.proficiencyIds) out.push({ type: "proficiency", proficiencyId: id });
  for (const sk of def.fixedSkills) out.push({ type: "skill", skill: sk });
  for (const [lvlStr, grants] of Object.entries(def.grantsByLevel)) {
    if (Number(lvlStr) <= level) out.push(...grants);
  }
  return out;
}

// Conveniência: grants da classe por nome + nível (undefined → []).
export function getClassGrants(className: string | undefined, level: number): Grant[] {
  const def = getClassDef(className);
  return def ? classDefGrants(def, level) : [];
}
