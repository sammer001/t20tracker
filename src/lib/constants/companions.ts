// ============================================================
// COMPANIONS / MOUNTS / VEHICLES — Tormenta20
// Valores do livro; revisar com o usuário. weight:0 (fora da carga pessoal).
// Os `grants` (bônus mecânicos) são adicionados na Task 4.5, quando os grant
// types skillBonus/bonusType existirem. Aqui ficam só como comentário.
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
    // bônus (Task 4.5): +2 Percepção, +2 Sobrevivência (bonusType "parceiro")
  },

  "Cão de Guarda": {
    name: "Cão de Guarda",
    category: "companion",
    equipSlot: "companion",
    weight: 0,
    price: "—",
    tags: ["animal_basico"],
    description: "Companheiro animal treinado para guardar e proteger. Alerta e leal.",
    // bônus (Task 4.5): +2 Percepção (bonusType "parceiro")
    // TODO(revisar): confirmar bônus exato no livro T20
  },

  "Falcão": {
    name: "Falcão",
    category: "companion",
    equipSlot: "companion",
    weight: 0,
    price: "—",
    tags: ["animal_basico"],
    description: "Ave de rapina adestrada. Companheiro ideal para caçadores e batedores.",
    // bônus (Task 4.5): +2 Percepção (bonusType "parceiro")
    // TODO(revisar): confirmar se Falcão é listado como animal básico de origem no T20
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
    // bônus (Task 4.5): deslocamento montado +6m (bonusType "montaria") — TODO(revisar)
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
    // bônus (Task 4.5): deslocamento montado +4m (bonusType "montaria") — TODO(revisar)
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
    // bônus (Task 4.5): deslocamento montado +4m (bonusType "montaria") — TODO(revisar)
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
    // bônus (Task 4.5): deslocamento montado +6m, +2 Intimidação (bonusType "montaria") — TODO(revisar)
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
