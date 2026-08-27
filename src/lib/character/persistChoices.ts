// ============================================================
// PERSISTÊNCIA DAS ESCOLHAS FEITAS NA FICHA JÁ SALVA
// ============================================================
//
// Escolha resolvida DEPOIS da criação (o poder que se ganha a cada nível, a
// arma que a origem promete) só existia na store: ao recarregar a página,
// `hydrateFromDb` sobrescrevia `resolvedChoices` com a cópia do banco e o
// poder escolhido — com todos os seus grants — sumia da ficha. Este helper
// grava a cópia nova no banco pelo mesmo PATCH que a edição de perícias usa.

import type { Grant } from "../../types/grants";
import type { CreationStateBlob } from "./creationState";

export async function persistResolvedChoices(
  characterId: string,
  resolvedChoices: Record<string, Grant[]>
): Promise<boolean> {
  try {
    const res = await fetch(`/api/characters/${characterId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resolvedChoices }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// Mesma ideia para o creationState: o blob inteiro reconstruído da store viva
// (a rota SUBSTITUI, não mescla — ver api/characters/[id]/route.ts). Usado por
// edições feitas DEPOIS da criação que moram nesse JSON: perícias treinadas,
// reskin de item. Só faz sentido com `isPersisted` — durante a criação quem
// grava é o SaveCharacterButton, no fim do wizard.
export async function persistCreationState(
  characterId: string,
  creationState: CreationStateBlob
): Promise<boolean> {
  try {
    const res = await fetch(`/api/characters/${characterId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ creationState }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
