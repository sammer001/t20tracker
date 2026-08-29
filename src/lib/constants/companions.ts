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
    price: "150 TO", // Livro (T$ 150)
    tags: ["animal_basico", "montaria_basica"],
    description: "Cachorro valente e leal. Comprado como parceiro iniciante; usável como parceiro perseguidor por personagens treinados em Adestramento, ou como montaria por personagens Pequenos e Minúsculos.",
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
    completeness: "partial",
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
    completeness: "partial",
    grants: [
      { type: "skillBonus", skill: "Percepção", value: 2, bonusType: "parceiro" },
    ],
  },

  // ── Bichos de Estimação ───────────────────────────────────
  // Origens (Pivete, Selvagem) dão "um animal urbano" / "um pequeno animal de
  // estimação": companhia, não parceiro de combate. Sem `grants` de propósito —
  // o livro não dá bônus a eles — e tag própria para não vazarem nas queries de
  // `animal_basico` (Amigo dos Animais) ou `montaria_basica` (Fazendeiro).

  "Cão Vira-Lata": {
    name: "Cão Vira-Lata",
    category: "companion",
    equipSlot: "companion",
    weight: 0,
    price: "—",
    tags: ["animal_estimacao"],
    completeness: "partial",
    description: "Cachorro de rua que decidiu que você é dele. Não sabe truque nenhum, mas late para estranhos.",
  },

  "Gato": {
    name: "Gato",
    category: "companion",
    equipSlot: "companion",
    weight: 0,
    price: "—",
    tags: ["animal_estimacao"],
    completeness: "partial",
    description: "Gato urbano, magro e desconfiado. Some por dias e reaparece quando há comida.",
  },

  "Rato": {
    name: "Rato",
    category: "companion",
    equipSlot: "companion",
    weight: 0,
    price: "—",
    tags: ["animal_estimacao"],
    completeness: "partial",
    description: "Rato amestrado que vive no seu bolso ou capuz. Cabe onde você não cabe.",
  },

  "Pombo": {
    name: "Pombo",
    category: "companion",
    equipSlot: "companion",
    weight: 0,
    price: "—",
    tags: ["animal_estimacao"],
    completeness: "partial",
    description: "Pombo de telhado, acostumado a voltar sempre ao mesmo poleiro.",
  },

  "Pássaro Canoro": {
    name: "Pássaro Canoro",
    category: "companion",
    equipSlot: "companion",
    weight: 0,
    price: "—",
    tags: ["animal_estimacao"],
    completeness: "partial",
    description: "Ave pequena e ruidosa, criada desde filhote. Canta ao amanhecer, queira você ou não.",
  },

  "Esquilo": {
    name: "Esquilo",
    category: "companion",
    equipSlot: "companion",
    weight: 0,
    price: "—",
    tags: ["animal_estimacao"],
    completeness: "partial",
    description: "Esquilo domesticado, agitado e curioso. Guarda comida nos seus bolsos sem pedir licença.",
  },

  // ── Montarias ─────────────────────────────────────────────

  "Cavalo": {
    name: "Cavalo",
    category: "mount",
    equipSlot: "mount",
    weight: 0,
    price: "75 TO", // Livro (T$ 75)
    tags: ["animal_basico", "montaria_basica"],
    cargoCapacity: 4,
    completeness: "partial",
    description: "A montaria mais comum no Reinado. Deslocamento 12m (60 pés); carga pessoal de até 4 espaços de equipamento. Sem treinamento, assusta-se facilmente em combate: exige teste de Cavalgar (CD 20) por rodada para o cavaleiro permanecer montado.",
    grants: [
      // Deslocamento da montaria: vale enquanto se CAVALGA, não por ter o
      // animal na ficha. Antes o grant era tipado e o pipeline nunca lia os
      // bônus tipados de deslocamento, então ficava inerte; ao passar a lê-los,
      // o cavalo andava pelo cavaleiro o tempo todo.
      {
        type: "conditional",
        when: "montado",
        grants: [{ type: "movement", mode: "walk", value: 6, kind: "bonus", bonusType: "montaria" }],
      },
    ],
  },

  "Pônei": {
    name: "Pônei",
    category: "mount",
    equipSlot: "mount",
    weight: 0,
    price: "5 TO", // Livro (T$ 5)
    tags: ["animal_basico", "montaria_basica"],
    cargoCapacity: 2,
    completeness: "partial",
    description: "A montaria mais comum entre raças Pequenas. Deslocamento 9m (45 pés). Sem treinamento, assusta-se facilmente em combate: exige teste de Cavalgar (CD 20) por rodada para o cavaleiro permanecer montado.",
    grants: [
      // Deslocamento da montaria: vale enquanto se CAVALGA, não por ter o
      // animal na ficha. Antes o grant era tipado e o pipeline nunca lia os
      // bônus tipados de deslocamento, então ficava inerte; ao passar a lê-los,
      // o cavalo andava pelo cavaleiro o tempo todo.
      {
        type: "conditional",
        when: "montado",
        grants: [{ type: "movement", mode: "walk", value: 4, kind: "bonus", bonusType: "montaria" }],
      },
    ],
  },

  "Pônei de Guerra": {
    name: "Pônei de Guerra",
    category: "mount",
    equipSlot: "mount",
    weight: 0,
    price: "30 TO", // Livro (T$ 30)
    tags: ["montaria_basica"],
    cargoCapacity: 2, // mesma base do Pônei
    completeness: "partial",
    description: "Pônei treinado para combate, usado por raças Pequenas. Deslocamento 9m. Ao contrário do pônei comum, dispensa o teste de Cavalgar (CD 20) por rodada para permanecer montado durante combate.",
    grants: [
      // Deslocamento da montaria: vale enquanto se CAVALGA, não por ter o
      // animal na ficha. Antes o grant era tipado e o pipeline nunca lia os
      // bônus tipados de deslocamento, então ficava inerte; ao passar a lê-los,
      // o cavalo andava pelo cavaleiro o tempo todo.
      {
        type: "conditional",
        when: "montado",
        grants: [{ type: "movement", mode: "walk", value: 4, kind: "bonus", bonusType: "montaria" }],
      },
    ],
  },

  "Trobo": {
    name: "Trobo",
    category: "mount",
    equipSlot: "mount",
    weight: 0,
    price: "60 TO", // Livro (T$ 60)
    tags: ["animal_basico", "montaria_basica"],
    cargoCapacity: 3,
    completeness: "partial",
    description: "Ave enorme sem asas, também chamada pássaro-touro, parecida com um avestruz com chifres, couro e cascos. Muito dócil; usada em áreas rurais como animal de carga e tração, e também como montaria. Deslocamento 9m.",
    grants: [
      // Deslocamento da montaria: vale enquanto se CAVALGA, não por ter o
      // animal na ficha. Antes o grant era tipado e o pipeline nunca lia os
      // bônus tipados de deslocamento, então ficava inerte; ao passar a lê-los,
      // o cavalo andava pelo cavaleiro o tempo todo.
      {
        type: "conditional",
        when: "montado",
        grants: [{ type: "movement", mode: "walk", value: 4, kind: "bonus", bonusType: "montaria" }],
      },
    ],
  },

  "Cavalo de Guerra": {
    name: "Cavalo de Guerra",
    category: "mount",
    equipSlot: "mount",
    weight: 0,
    price: "400 TO", // Livro (T$ 400)
    tags: ["montaria_basica"],
    cargoCapacity: 5,
    completeness: "partial",
    description: "Cavalo treinado para combate; não recua de criaturas assustadoras. Deslocamento 12m. Ao contrário do cavalo comum, dispensa o teste de Cavalgar (CD 20) por rodada para permanecer montado durante combate.",
    // Bônus de Intimidação abaixo não vem do livro (que não modela esse tipo
    // de bônus por montaria) — mantido como decisão de design pré-existente
    // (ver docs/content-gaps.md).
    grants: [
      // Deslocamento da montaria: vale enquanto se CAVALGA, não por ter o
      // animal na ficha. Antes o grant era tipado e o pipeline nunca lia os
      // bônus tipados de deslocamento, então ficava inerte; ao passar a lê-los,
      // o cavalo andava pelo cavaleiro o tempo todo.
      {
        type: "conditional",
        when: "montado",
        grants: [{ type: "movement", mode: "walk", value: 6, kind: "bonus", bonusType: "montaria" }],
      },
      { type: "skillBonus", skill: "Intimidação", value: 2, bonusType: "montaria" },
    ],
  },

  // ── Veículos ──────────────────────────────────────────────

  "Carroça": {
    name: "Carroça",
    category: "vehicle",
    equipSlot: "vehicle",
    weight: 0,
    price: "100 TO",
    tags: [],
    cargoCapacity: 20,
    completeness: "partial",
    description: "Veículo de tração animal para transporte de cargas. Requer 1 cavalo (ou bestamento equivalente). Deslocamento 9m.",
  },

  "Bote": {
    name: "Bote",
    category: "vehicle",
    equipSlot: "vehicle",
    weight: 0,
    price: "50 TO",
    tags: [],
    cargoCapacity: 6,
    completeness: "partial",
    description: "Embarcação pequena a remo. Capacidade para 4–6 pessoas. Deslocamento aquático 6m.",
  },
};
