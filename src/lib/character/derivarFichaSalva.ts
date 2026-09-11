// ============================================================
// DERIVAR UMA FICHA SALVA FORA DO NAVEGADOR
// ============================================================
// Faz, sem React e sem store, o que hydrateFromDb + useDerivedCharacter fazem
// juntos: resolve o creationState do banco em fatias e passa pro motor.
//
// Existe por causa de um caso concreto: a iniciativa do jogador é 1d20 + o
// modificador da perícia Iniciativa, que sai do motor (treinamento, DES, itens,
// poderes). O servidor precisa desse número pra rolar sem depender do que o
// cliente diz — e reimplementar a regra de perícia aqui seria a maneira certa
// de as duas contas divergirem com o tempo.

import { derivarDeFatias } from "@/lib/engine/character";
import type { DerivedCharacter } from "@/lib/engine/character";
import { parseCreationStateBlob, resolveCreationState } from "@/lib/character/creationState";
import { montarFatias } from "@/lib/character/fatiasDaFicha";
import type { Character } from "@/types/index";
import type { Grant } from "@/types/grants";

export function derivarFichaSalva(
  character: Character,
  resolvedChoices: Record<string, Grant[]>,
  creationState: unknown
): DerivedCharacter | null {
  const resolvido = resolveCreationState(parseCreationStateBlob(creationState));

  return derivarDeFatias(
    montarFatias({
      character,
      resolvedChoices,
      // Toggles são estado de sessão da ficha aberta (o jogador liga Fúria,
      // mira etc.), não algo gravado. Fora do navegador a ficha vale "parada":
      // bônus condicional que depende de toggle não entra na iniciativa. É a
      // ÚNICA diferença entre derivar aqui e derivar no render — e por isso
      // `activeToggles` é parâmetro do montador, não campo da fonte.
      activeToggles: [],
      // Os extras concedidos pelo mestre, esses valem fora do navegador
      // também: um poder extra que mexe em Iniciativa tem que entrar na
      // rolagem do servidor. Vêm da fonte, como todo o resto.
      fonte: resolvido,
    })
  );
}
