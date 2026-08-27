// ─── Mesa ativa ────────────────────────────────────────────────
// Qual mesa esta ABA está "frequentando". É o que permite a presença
// sobreviver a sair de /mesas/[id]: o jogador que abre a própria ficha pelo
// menu, ou lê uma regra no meio da sessão, continua on-line pro grupo.
//
// Guardado em sessionStorage — de propósito: presença é por aba. Abrir uma
// segunda aba não deve arrastar você pra dentro de uma mesa sem querer, e
// fechar a aba encerra o assunto.

export type MesaAtiva = { id: string; nome: string | null };

export const CHAVE_MESA_ATIVA = "t20-mesa-ativa";

/** Só o que a gente usa de Storage — facilita testar e tolerar navegador sem. */
export type ArmazenamentoSimples = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/**
 * Lê a mesa ativa. Qualquer coisa estranha (JSON quebrado, formato antigo,
 * storage que explode em aba anônima) vira "nenhuma mesa" em vez de erro —
 * presença é um enfeite da sessão, não pode derrubar a página.
 */
export function lerMesaAtiva(armazenamento: ArmazenamentoSimples | null | undefined): MesaAtiva | null {
  if (!armazenamento) return null;
  try {
    const cru = armazenamento.getItem(CHAVE_MESA_ATIVA);
    if (!cru) return null;
    const dado = JSON.parse(cru) as Partial<MesaAtiva> | null;
    if (!dado || typeof dado.id !== "string" || dado.id === "") return null;
    return { id: dado.id, nome: typeof dado.nome === "string" ? dado.nome : null };
  } catch {
    return null;
  }
}

export function gravarMesaAtiva(
  armazenamento: ArmazenamentoSimples | null | undefined,
  mesa: MesaAtiva | null
): void {
  if (!armazenamento) return;
  try {
    if (!mesa) armazenamento.removeItem(CHAVE_MESA_ATIVA);
    else armazenamento.setItem(CHAVE_MESA_ATIVA, JSON.stringify(mesa));
  } catch {
    // storage cheio ou bloqueado: a presença desta aba simplesmente não
    // sobrevive a um F5. Nada a fazer, e nada que valha quebrar a navegação.
  }
}

/**
 * A barra de "você está na mesa X" só faz sentido FORA da sala — dentro dela a
 * própria página já mostra tudo isso, e a barra viraria eco.
 */
export function estaDentroDaSala(pathname: string | null | undefined, mesaId: string | null): boolean {
  if (!pathname || !mesaId) return false;
  return pathname === `/mesas/${mesaId}` || pathname.startsWith(`/mesas/${mesaId}/`);
}

/**
 * Distingue "não sou mais membro desta mesa" de "a chamada falhou".
 *
 * get_mesa_roster levanta `not_a_member` quando o jogador foi removido — aí sim
 * a aba tem que largar a mesa. Uma queda de rede, um Supabase fora do ar ou um
 * token expirando no meio da sessão NÃO são isso: expulsar a pessoa da sala por
 * causa de um blip seria pior que o problema.
 */
export function ehErroDeNaoMembro(erro: unknown): boolean {
  const mensagem =
    typeof erro === "string"
      ? erro
      : typeof (erro as { message?: unknown } | null)?.message === "string"
        ? ((erro as { message: string }).message)
        : "";
  return mensagem.includes("not_a_member");
}
