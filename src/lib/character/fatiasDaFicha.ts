// ============================================================
// MONTADOR ÚNICO DAS FATIAS DA FICHA
// ============================================================
// `derivarDeFatias` recebe onze fatias, e havia TRÊS lugares montando esse
// objeto à mão — o hook do render, o derivador de handler e o derivador do
// servidor. Cada um listava os mesmos onze campos; adicionar um décimo segundo
// e esquecer um deles produz divergência SILENCIOSA entre o que a ficha mostra
// e o que o servidor grava em max_hp/max_pm — exatamente a classe de bug que
// espelharVitais.ts existe para consertar.
//
// O argumento não é novo neste repositório. `snapshotCreationState` já o fazia,
// em character-store.ts:
//
//   "Fica em cima de selectCreationSource de propósito: duas listas de campos
//    concorrentes acabariam divergindo, e o lado que esquecesse um campo novo
//    apagaria esse dado de quem salvasse por ali."
//
// A persistência adotou o contrato único; a derivação não. Isto corrige isso.
//
// A peça que torna a unificação possível já existia: `CreationStateSource` é
// satisfeito tanto pelo estado vivo da store (via `selectCreationSource`)
// quanto pela ficha salva (via `resolveCreationState`). Os dois lados já
// falavam a mesma língua — ninguém tinha escrito a função que aproveita isso.

import type { FatiasDaFicha } from "../engine/character";
import type { CreationStateSource } from "./creationState";
import type { Character } from "../../types/index";
import type { Grant } from "../../types/grants";

/**
 * Perícias treinadas que valem para o motor: as fixas da classe primária mais
 * as duas listas escolhidas na criação.
 *
 * Estava escrita três vezes — em `selectAllTrainedSkills`, em
 * `useAllTrainedSkills` e, à mão, dentro de `derivarFichaSalva`. As três
 * concordavam; nada garantia que continuassem concordando.
 */
export function todasAsPericiasTreinadas(
  character: Character | null,
  fonte: Pick<CreationStateSource, "classTrainedSkills" | "intTrainedSkills">
): string[] {
  return [
    ...(character?.classes[0]?.class.fixedSkills ?? []),
    ...fonte.classTrainedSkills,
    ...fonte.intTrainedSkills,
  ];
}

export interface EntradaDasFatias {
  character: Character | null;
  resolvedChoices: Record<string, Grant[]>;
  /**
   * Toggles de poder ativo (Fúria, mira). É estado de SESSÃO da ficha aberta,
   * não algo gravado — por isso entra explícito, e não pela fonte: quem deriva
   * fora do navegador passa `[]`, e a ficha vale "parada".
   */
  activeToggles: string[];
  /** Store viva (`selectCreationSource`) ou ficha salva (`resolveCreationState`). */
  fonte: CreationStateSource;
}

export function montarFatias({
  character,
  resolvedChoices,
  activeToggles,
  fonte,
}: EntradaDasFatias): FatiasDaFicha {
  return {
    character,
    origin: fonte.origin,
    creationInventory: fonte.creationInventory,
    equippedItems: fonte.equippedItems,
    resolvedChoices,
    devotion: fonte.devotion,
    activeToggles,
    tibares: fonte.tibares,
    extraPowers: fonte.extraPowers,
    extraSpells: fonte.extraSpells,
    poderesDaForja: fonte.poderesDaForja,
    allTrained: todasAsPericiasTreinadas(character, fonte),
  };
}
