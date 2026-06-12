// ============================================================
// SISTEMA DE PODERES — Tormenta20 Engine
// ============================================================
//
// Define a estrutura formal de Poderes Gerais e de Classe.
// Todo poder emite Grant[] que o motor unificado processa.
// Pré-requisitos são verificados pelo utilitário validatePrerequisites.

import type { AttrKey } from "./grants";
import type { Grant } from "./grants";

// Categorias de poder conforme o Tormenta20 JDA.
export type PowerCategory =
  | "combat"    // Combate
  | "destiny"   // Destino
  | "magic"     // Magia
  | "tormenta"  // Tormenta
  | "granted"   // Concedido (por divindade/origem)
  | "class";    // Classe

// Pré-requisito discriminado — extensível sem quebrar o contrato.
export type Prerequisite =
  | { type: "attribute"; attr: AttrKey; min: number }
  | { type: "skill"; skillId: string }
  | { type: "power"; powerId: string }
  | { type: "level"; min: number }
  | { type: "proficiency"; proficiencyId: string };

export interface Power {
  id: string;
  name: string;
  description: string;
  category: PowerCategory;
  prerequisites: Prerequisite[];
  grants: Grant[];
}
