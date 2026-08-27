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
  obrigacoes: "Texto ainda não cadastrado — consulte o Livro Básico.",
  crencas: "Texto ainda não cadastrado — consulte o Livro Básico.",
  domainTheme: "magia",
  completeness: "placeholder",
};
