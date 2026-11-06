// ============================================================
// WYNNA — Deusa da Magia (canalização à escolha)
// ============================================================
// Caso-teste de ELEGIBILIDADE: devotos restritos a um conjunto específico
// de raças/classes (elfos, golens, qareen, sílfides / arcanistas, bardos).
// canalizarEnergia "escolha" exercita o nó de choice positiva/negativa.

import type { Divindade } from "../../../types/devotion";

export const WYNNA: Divindade = {
  id: "wynna",
  nome: "Wynna",
  dominio: "Magia",
  devotos: {
    races: ["elfo", "golem", "qareen", "silfide"],
    classes: ["arcanista", "bardo"],
  },
  canalizarEnergia: "escolha",
  armaPreferida: "Adaga",
  poderesConcedidos: [
    "wynna-bencao-do-mana",
    "wynna-centelha-magica",
    "wynna-escudo-magico",
    "wynna-teurgista-mistico",
    "wynna-belo-presente",
    "wynna-familiar-elemental",
    "wynna-poder-do-vinculo",
    "wynna-sorvo-de-mana",
  ],
  obrigacoes:
    "A magia jamais pode ser negada a quem a busca, mas o devoto deve praticar a bondade e a generosidade da deusa, nunca recusando um pedido de ajuda. É proibido de matar seres mágicos (elfos, qareen, sílfides e outros, a critério do mestre) e conjuradores arcanos.",
  crencas:
    "Reverenciar a magia arcana e seus praticantes. Promover o ensino da magia. Usar a magia para proteger os necessitados e trazer felicidade ao mundo.",
  domainTheme: "magia",
};
