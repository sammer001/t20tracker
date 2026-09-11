// ============================================================
// DERIVAR A FICHA VIVA FORA DO REACT
// ============================================================
// useDerivedCharacter só serve durante o render. Quem precisa do resultado do
// motor DENTRO de um handler — o save que grava os espelhos de PV/PM logo
// depois de mudar um atributo — leria um valor de um render anterior, isto é,
// os números de antes da mudança. Aqui a derivação sai do estado atual da
// store, na hora.

import { derivarDeFatias, type DerivedCharacter } from "../engine/character";
import { montarFatias } from "./fatiasDaFicha";
import { useCharacterStore, selectCreationSource } from "../../store/character-store";

export function derivarDoEstadoAtual(): DerivedCharacter | null {
  const s = useCharacterStore.getState();
  return derivarDeFatias(
    montarFatias({
      character: s.character,
      resolvedChoices: s.resolvedChoices,
      activeToggles: s.activeToggles,
      fonte: selectCreationSource(s),
    })
  );
}
