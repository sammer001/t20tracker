// ─── Cair, sangrar e morrer ────────────────────────────────────
// Regra do Livro Básico (Ferimentos & Morte):
//
// - **0 PV ou menos**: o personagem cai inconsciente e começa a sangrar. A
//   cada turno faz Constituição (CD 15) — falhou, perde 1d6 e continua.
// - **Morte**: quando os PV chegam a −10 OU a um número negativo igual à
//   METADE dos PV totais, *o que for menor* (isto é, o mais negativo dos
//   dois).
//
// Os exemplos do livro fixam a leitura: um arcanista com 12 PV morre em −10;
// o mesmo personagem com 30 PV passa a morrer só em −15.
//
// Antes disto o código clampava PV em −máximo, que não é regra nenhuma: dava
// −30 de folga pro personagem de 30 PV (o dobro do certo) e −12 pro de 12 PV.

/** Piso absoluto: ninguém morre antes de −10, por menor que seja o PV total. */
export const MORTE_MINIMA = 10;

/**
 * PV em que o personagem morre — sempre negativo.
 *
 * A metade é arredondada pra baixo: o livro não trata PV ímpar, e arredondar
 * pra baixo mantém o limiar mais próximo do zero (menos folga), que é a
 * leitura conservadora pra vida de um personagem.
 */
export function limiarDeMorte(maxPv: number): number {
  const metade = Math.floor(Math.max(0, maxPv) / 2);
  return -Math.max(MORTE_MINIMA, metade);
}

/** 0 PV ou menos: inconsciente e sangrando. */
export function estaCaido(pv: number): boolean {
  return pv <= 0;
}

/** Chegou ao limiar (ou passou dele). */
export function estaMorto(pv: number, maxPv: number): boolean {
  return pv <= limiarDeMorte(maxPv);
}

/** Clamp de PV pela regra: do teto até o limiar de morte. */
export function clampPv(pv: number, maxPv: number): number {
  return Math.max(limiarDeMorte(maxPv), Math.min(pv, Math.max(0, maxPv)));
}
