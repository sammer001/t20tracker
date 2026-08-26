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
