// ============================================================
// TENEBRA — Deusa das Trevas (energia negativa)
// ============================================================
// Caso-teste: energia negativa fixa + restrição diurna (flavor nas
// obrigações licenciadas).

import type { Divindade } from "../../../types/devotion";

export const TENEBRA: Divindade = {
  id: "tenebra",
  nome: "Tenebra",
  dominio: "Trevas",
  devotos: {
    races: ["anao", "medusa", "qareen", "osteon", "suraggel sulfure", "trog"],
    classes: ["clerigo", "arcanista", "bardo", "ladino"],
  },
  canalizarEnergia: "negativa",
  armaPreferida: "Adaga",
  poderesConcedidos: [
    "tenebra-caricia-sombria",
    "tenebra-manto-da-penumbra",
    "tenebra-visao-nas-trevas",
    "tenebra-zumbificar",
    "tenebra-adaga-noturna",
    "tenebra-armadura-de-ossos",
    "tenebra-passo-sombrio",
    "tenebra-toque-de-nao-vida",
  ],
  obrigacoes:
    "Tenebra proíbe que seus devotos sejam tocados por Azgher, o odiado rival: o devoto deve se cobrir inteiramente durante o dia, sem expor ao sol nenhum pedaço de pele.",
  crencas:
    "Reverenciar a noite, a escuridão, a lua e as estrelas. Proteger segredos e mistérios, tudo que é oculto e invisível. Reverenciar a não vida e os mortos-vivos, propagar a prática da necromancia. Rejeitar o sol e a luz.",
  domainTheme: "trevas",
};
