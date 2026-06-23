// ============================================================
// CATÁLOGO DE RAÇAS — esquema modular (Parte A)
// ============================================================
//
// Uma entrada por raça, em arquivo próprio (pró-Homebrew). A raça é
// descrita 100% como Grant[], incluindo nós de escolha (attributeChoice
// para Humano/Osteon, choice para casos mais ricos). NADA hardcoded em
// componente — o pipeline aplica os grants na ordem correta.

import type { Grant } from "../../../types/grants";
import type { CreatureType, SizeCategory } from "../../../types";

export interface RaceDef {
  id: string;            // slug estável — chave do registro
  name: string;          // nome exibido
  description: string;
  creatureType: CreatureType;
  size: SizeCategory;
  grants: Grant[];       // todos os efeitos raciais (inclui nós de escolha)
  supplementSource: string;
}
