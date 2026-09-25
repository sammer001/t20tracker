// ============================================================
// ESPELHO DE VITAIS (server-only)
// ============================================================
// `characters.max_hp` e `max_pm` são ESPELHO do motor, não fonte de verdade:
// existem pra sala mostrar as barras de todo mundo sem rodar o motor de cada
// jogador (e pra definir_vitais() ter contra o que fazer clamp).
//
// Espelho que ninguém atualiza vira mentira, e foi o que aconteceu:
//
//   • fichas criadas antes de o botão de salvar mandar o valor derivado
//     ficaram com o PV de um fallback que não era a regra do jogo;
//   • `max_pm` nasceu `not null default 0` na migração dos vitais, sem
//     backfill, então TODA ficha anterior a ela ficou com teto de PM zero — e
//     como definir_vitais() faz clamp contra esse teto, nem o mestre conseguia
//     corrigir na mão.
//
// A saída não é um script de backfill (que conserta uma vez e envelhece de
// novo): é o espelho se reconciliar sozinho toda vez que a ficha passa pelo
// servidor. Quem calcula é sempre o motor — a mesma função que a ficha aberta
// usa, nunca uma fórmula paralela.

import { prisma } from "@/lib/prisma";
import { derivarFichaSalva } from "./derivarFichaSalva";
import { clampPv } from "@/lib/engine/morte";
import type { Character } from "@/types/index";
import type { Grant } from "@/types/grants";

export type Vitais = { maxHp: number; maxPm: number };

/** O que passou a valer depois da reconciliação — teto e o atual já na faixa. */
export type VitaisAplicados = Vitais & { currentHp: number; currentPm: number | null };

/**
 * O que o motor diz sobre esta ficha. null quando não dá pra derivar (ficha
 * sem classe, por exemplo) — nesse caso o espelho fica como está, porque
 * chutar um número é o que criou o problema.
 */
export function vitaisDoMotor(
  character: Character,
  resolvedChoices: Record<string, Grant[]>,
  creationState: unknown
): Vitais | null {
  const derivado = derivarFichaSalva(character, resolvedChoices, creationState);
  if (!derivado) return null;
  return { maxHp: derivado.maxPv, maxPm: derivado.maxPm };
}

// ─── Consulta e comando, separados ──────────────────────────────
//
// Reconciliar acontece na LEITURA da ficha (loadForView), e isso é decisão,
// não descuido: o espelho envelhece sem que ninguém edite a ficha — basta um
// deploy mudar uma regra no código (a fórmula de PV mudou na fase 2 da
// auditoria) — e a única passagem garantida de toda ficha pelo servidor é
// alguém abri-la. Mover para o save deixaria fichas paradas mentindo na sala.
//
// O que a auditoria (A.5) apontou como risco era o resto, e está tratado:
//   • a decisão é PURA (planejarReconciliacao), testável sem banco;
//   • a escrita é compare-and-set: só grava se a linha ainda está como foi
//     lida. Sem isso havia update perdido — o mestre aplica dano via
//     definir_vitais() entre a leitura e a escrita, e a reconciliação
//     regravava o PV antigo por cima;
//   • a falha é registrada (registrarFalha em loadForView), não engolida.

/** Os vitais como foram LIDOS — a condição do compare-and-set. */
export type VitaisLidos = { maxHp: number; maxPm: number; currentHp: number; currentPm: number | null };

export type PlanoDeReconciliacao = {
  /** O que a ficha deve mostrar — teto do motor, atual já na faixa. */
  aplicados: VitaisAplicados;
  /** null = espelho já concorda com o motor, nada a gravar. */
  gravar: { lidos: VitaisLidos; novos: VitaisAplicados } | null;
};

/** Decisão pura: o que o espelho deveria ser, e se precisa de escrita. */
export function planejarReconciliacao(character: Character, motor: Vitais): PlanoDeReconciliacao {
  const lidos: VitaisLidos = {
    maxHp: character.maxHp,
    maxPm: character.maxPm ?? 0, // coluna not null default 0
    currentHp: character.currentHp,
    currentPm: character.currentPm ?? null,
  };
  if (lidos.maxHp === motor.maxHp && lidos.maxPm === motor.maxPm) {
    return { aplicados: { ...motor, currentHp: lidos.currentHp, currentPm: lidos.currentPm }, gravar: null };
  }
  // O teto mudou, então o atual pode ter ficado fora da faixa. PV usa o mesmo
  // clamp da regra de morte (o piso é negativo, ver lib/engine/morte.ts); PM
  // nulo é "nunca gastou" e continua nulo — não vira zero.
  const novos: VitaisAplicados = {
    ...motor,
    currentHp: clampPv(lidos.currentHp, motor.maxHp),
    currentPm: lidos.currentPm === null ? null : Math.max(0, Math.min(lidos.currentPm, motor.maxPm)),
  };
  return { aplicados: novos, gravar: { lidos, novos } };
}

/**
 * Reconcilia o espelho com o motor. Devolve os vitais que passaram a valer
 * (ou null se não deu pra derivar).
 *
 * Escreve só quando discorda, e só se ninguém mexeu na linha desde a leitura.
 * Se mexeu, não grava — a próxima abertura reconcilia sobre o valor novo — e
 * devolve o plano mesmo assim: a ficha aberta mostra o teto do motor, que é o
 * que ela mostraria de qualquer forma.
 */
export async function sincronizarVitais(
  character: Character,
  resolvedChoices: Record<string, Grant[]>,
  creationState: unknown
): Promise<VitaisAplicados | null> {
  const motor = vitaisDoMotor(character, resolvedChoices, creationState);
  if (!motor) return null;

  const plano = planejarReconciliacao(character, motor);
  if (plano.gravar) {
    const { lidos, novos } = plano.gravar;
    await prisma.character.updateMany({
      where: { id: character.id, ...lidos },
      data: novos,
    });
  }
  return plano.aplicados;
}
