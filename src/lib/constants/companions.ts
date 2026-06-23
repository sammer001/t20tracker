// ============================================================
// COMPANIONS / MOUNTS / VEHICLES — Tormenta20
// Valores do livro; revisar com o usuário. weight:0 (fora da carga pessoal).
// Fonte: Tormenta20 Jogo do Ano, Capítulo 5 — Equipamento; Capítulo 2 — Origens
// ============================================================

import type { CreationItemDef } from "./items";

export const COMPANIONS: Record<string, CreationItemDef> = {
  // ── Companheiros Animais ──────────────────────────────────

  "Cão de Caça": {
    name: "Cão de Caça",
    category: "companion",
    equipSlot: "companion",
    weight: 0,
    price: "—",
    tags: ["animal_basico"],
    description: "Companheiro animal treinado para caça. Farejador fiel e guardião.",
    grants: [
      { type: "skillBonus", skill: "Percepção",    value: 2, bonusType: "parceiro" },
      { type: "skillBonus", skill: "Sobrevivência", value: 2, bonusType: "parceiro" },
    ],
  },

  "Cão de Guarda": {
    name: "Cão de Guarda",
    category: "companion",
    equipSlot: "companion",
    weight: 0,
    price: "—",
    tags: ["animal_basico"],
    description: "Companheiro animal treinado para guardar e proteger. Alerta e leal.",
    // TODO(revisar): confirmar bônus exato no livro T20
    grants: [
      { type: "skillBonus", skill: "Percepção", value: 2, bonusType: "parceiro" },
    ],
  },

  "Falcão": {
    name: "Falcão",
    category: "companion",
    equipSlot: "companion",
    weight: 0,
    price: "—",
    tags: ["animal_basico"],
    description: "Ave de rapina adestrada. Companheiro ideal para caçadores e batedores.",
    // TODO(revisar): confirmar se Falcão é listado como animal básico de origem no T20
    grants: [
      { type: "skillBonus", skill: "Percepção", value: 2, bonusType: "parceiro" },
    ],
  },

  // ── Montarias ─────────────────────────────────────────────

  "Cavalo": {
    name: "Cavalo",
    category: "mount",
    equipSlot: "mount",
    weight: 0,
    price: "—",
    tags: ["animal_basico", "montaria_basica"],
    cargoCapacity: 4, // TODO(revisar): confirmar espaços de carga no livro T20
    description: "Montaria padrão de Arton. Deslocamento 12m (60 pés). Carga pessoal: até 4 espaços de equipamento.",
    // TODO(revisar): confirmar deslocamento montado exato no livro T20
    grants: [
      { type: "movement", mode: "walk", value: 6, bonusType: "montaria" },
    ],
  },

  "Pônei": {
    name: "Pônei",
    category: "mount",
    equipSlot: "mount",
    weight: 0,
    price: "—",
    tags: ["animal_basico", "montaria_basica"],
    cargoCapacity: 2, // TODO(revisar): confirmar espaços de carga no livro T20
    description: "Montaria menor e robusta. Adequada para raças de pequeno porte. Deslocamento 9m (45 pés).",
    // TODO(revisar): confirmar deslocamento montado exato no livro T20
    grants: [
      { type: "movement", mode: "walk", value: 4, bonusType: "montaria" },
    ],
  },

  "Trobo": {
    name: "Trobo",
    category: "mount",
    equipSlot: "mount",
    weight: 0,
    price: "—",
    tags: ["animal_basico", "montaria_basica"],
    cargoCapacity: 3, // TODO(revisar): confirmar espaços de carga no livro T20
    description: "Animal de montaria típico de tribos e regiões selvagens de Arton. Resistente e ágil. Deslocamento 9m.",
    // TODO(revisar): confirmar deslocamento montado exato no livro T20
    grants: [
      { type: "movement", mode: "walk", value: 4, bonusType: "montaria" },
    ],
  },

  "Cavalo de Guerra": {
    name: "Cavalo de Guerra",
    category: "mount",
    equipSlot: "mount",
    weight: 0,
    price: "500 TO", // TODO(revisar): confirmar preço no livro T20
    tags: ["montaria_basica"],
    cargoCapacity: 5, // TODO(revisar): confirmar espaços de carga no livro T20
    description: "Montaria treinada para combate. Não recua de criaturas assustadoras. Deslocamento 12m.",
    // TODO(revisar): confirmar deslocamento montado e bônus de Intimidação no livro T20
    grants: [
      { type: "movement",   mode: "walk",       value: 6, bonusType: "montaria" },
      { type: "skillBonus", skill: "Intimidação", value: 2, bonusType: "montaria" },
    ],
  },

  // ── Veículos ──────────────────────────────────────────────

  "Carroça": {
    name: "Carroça",
    category: "vehicle",
    equipSlot: "vehicle",
    weight: 0,
    price: "100 TO", // TODO(revisar): confirmar preço no livro T20
    tags: [],
    cargoCapacity: 20, // TODO(revisar): confirmar espaços de carga no livro T20
    description: "Veículo de tração animal para transporte de cargas. Requer 1 cavalo (ou bestamento equivalente). Deslocamento 9m.",
  },

  "Bote": {
    name: "Bote",
    category: "vehicle",
    equipSlot: "vehicle",
    weight: 0,
    price: "50 TO", // TODO(revisar): confirmar preço no livro T20
    tags: [],
    cargoCapacity: 6, // TODO(revisar): confirmar espaços de carga no livro T20
    description: "Embarcação pequena a remo. Capacidade para 4–6 pessoas. Deslocamento aquático 6m.",
  },
};
