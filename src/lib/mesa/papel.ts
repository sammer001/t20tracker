// ─── Papel de cada um na mesa ──────────────────────────────────
// Depois da transferência de cargo, o mestre antigo vira jogador comum — e
// jogador comum precisa de personagem. Esta é a lógica que decide quando a
// sala tem que parar tudo e perguntar com quem ele vai jogar.

import type { RosterRow } from "./api";

export type PapelNaMesa =
  | "mestre"
  | "jogando"
  | "assistindo"
  /** Jogador sem personagem e sem ter escolhido assistir: a sala pergunta. */
  | "precisa-escolher"
  | "fora";

export function papelNaMesa(roster: RosterRow[], meuUserId: string | null): PapelNaMesa {
  if (!meuUserId) return "fora";
  const eu = roster.find((r) => r.user_id === meuUserId);
  if (!eu) return "fora";
  if (eu.role === "mestre") return "mestre";
  if (eu.character_id) return "jogando";
  if (eu.espectador) return "assistindo";
  return "precisa-escolher";
}

/**
 * A tela de escolha é bloqueante — mas só depois que o roster chegou. Perguntar
 * antes disso mostraria a tela pra quem já tem personagem, no meio segundo
 * entre abrir a sala e o roster carregar.
 */
export function precisaEscolherPersonagem(
  roster: RosterRow[],
  meuUserId: string | null,
  rosterCarregado: boolean
): boolean {
  if (!rosterCarregado || roster.length === 0) return false;
  return papelNaMesa(roster, meuUserId) === "precisa-escolher";
}

/** Quem pode receber o cargo: membros que não são o mestre atual. */
export function candidatosAMestre(roster: RosterRow[]): RosterRow[] {
  return roster.filter((r) => r.role !== "mestre");
}

/** Nome pra tela: personagem quando existe, senão a pessoa. */
export function nomeNaMesa(linha: RosterRow): string {
  return linha.character_name ?? linha.display_name;
}
