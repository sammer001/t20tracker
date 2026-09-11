"use client";

import { useCallback, useState } from "react";
import { useCharacterStore, snapshotCreationState } from "../../store/character-store";
import { persistCreationState } from "../../lib/character/persistChoices";

export type PersistState = "idle" | "saving" | "saved" | "error";

// Gravação imediata da fatia de criação numa ficha JÁ SALVA — o contrato que
// extras, mochila e edição de perícias compartilham: durante a criação quem
// grava é o botão Salvar (isPersisted === false → não faz nada), e depois dela
// cada mexida vai pro banco na hora, senão ela vivia só na store e sumia no
// próximo carregamento.
//
// O estado existe porque a alternativa (só avisar quando dá ERRO) deixava o
// toque sem resposta nenhuma no celular: nada na tela dizia que gravou.
export function usePersistCreation(): { persist: () => Promise<void>; state: PersistState } {
  const characterId = useCharacterStore((s) => s.character?.id);
  const isPersisted = useCharacterStore((s) => s.isPersisted);
  const [state, setState] = useState<PersistState>("idle");

  const persist = useCallback(async () => {
    if (!isPersisted || !characterId) return;
    setState("saving");
    const { ok } = await persistCreationState(characterId, snapshotCreationState());
    setState(ok ? "saved" : "error");
  }, [characterId, isPersisted]);

  return { persist, state };
}
