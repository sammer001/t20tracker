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

/**
 * Reconcilia o espelho com o motor. Devolve os vitais que passaram a valer
 * (ou null se não deu pra derivar).
 *
 * Escreve só quando discorda: ler uma ficha não deve gerar UPDATE à toa.
 */
export async function sincronizarVitais(
  character: Character,
  resolvedChoices: Record<string, Grant[]>,
  creationState: unknown
): Promise<VitaisAplicados | null> {
  const motor = vitaisDoMotor(character, resolvedChoices, creationState);
  if (!motor) return null;

  const atual: VitaisAplicados = {
    ...motor,
    currentHp: character.currentHp,
    currentPm: character.currentPm ?? null,
  };
  if (character.maxHp === motor.maxHp && character.maxPm === motor.maxPm) return atual;

  // O teto mudou, então o atual pode ter ficado fora da faixa. PV usa o mesmo
  // clamp da regra de morte (o piso é negativo, ver lib/engine/morte.ts); PM
  // nulo é "nunca gastou" e continua nulo — não vira zero.
  const currentHp = clampPv(character.currentHp, motor.maxHp);
  const currentPm =
    character.currentPm === null || character.currentPm === undefined
      ? null
      : Math.max(0, Math.min(character.currentPm, motor.maxPm));

  await prisma.character.update({
    where: { id: character.id },
    data: { maxHp: motor.maxHp, maxPm: motor.maxPm, currentHp, currentPm },
  });

  return { ...motor, currentHp, currentPm };
}
