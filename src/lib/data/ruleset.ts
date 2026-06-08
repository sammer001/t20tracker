// ============================================================
// RULESET — configuração global de regras parametrizáveis
// ============================================================
//
// Centraliza decisões de regra que DIVERGEM entre edições/mesas, para
// não hardcodar números espalhados pelo código. Uma mesa homebrew ajusta
// aqui e o motor inteiro respeita.

export interface DevotionRuleset {
  // Quantos poderes concedidos um conjurador divino (Clérigo/Druida/Paladino)
  // recebe da divindade. Há divergência entre edições:
  //   • "all" → acesso a todos os poderes da divindade.
  //   • número → quantidade fixa (ex.: 2).
  // DECISÃO DESTE PROJETO: 2 (T20 JDA — o conjurador divino escolhe 2
  // poderes concedidos no 1º nível). Devotos comuns recebem 1 (ver
  // grantedPowerCount em lib/engine/devotion.ts).
  divineCasterPowers: number | "all";
}

export interface Ruleset {
  devotion: DevotionRuleset;
}

export const RULESET: Ruleset = {
  devotion: {
    divineCasterPowers: 2,
  },
};
