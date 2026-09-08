// ============================================================
// DERIVAR A FICHA VIVA FORA DO REACT
// ============================================================
// useDerivedCharacter só serve durante o render. Quem precisa do resultado do
// motor DENTRO de um handler — o save que grava os espelhos de PV/PM logo
// depois de mudar um atributo — leria um valor de um render anterior, isto é,
// os números de antes da mudança. Aqui a derivação sai do estado atual da
// store, na hora.

import { derivarDeFatias, type DerivedCharacter } from "../engine/character";
import { useCharacterStore, selectAllTrainedSkills } from "../../store/character-store";

export function derivarDoEstadoAtual(): DerivedCharacter | null {
  const s = useCharacterStore.getState();
  return derivarDeFatias({
    character: s.character,
    origin: s.origin,
    creationInventory: s.creationInventory,
    equippedItems: s.equippedItems,
    resolvedChoices: s.resolvedChoices,
    devotion: s.devotion,
    activeToggles: s.activeToggles,
    tibares: s.tibares,
    allTrained: selectAllTrainedSkills(s),
    extraPowers: s.extraPowers,
    extraSpells: s.extraSpells,
  });
}
