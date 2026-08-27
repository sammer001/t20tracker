// ─── Presença na mesa ──────────────────────────────────────────
// Lógica pura por trás do "quem está on-line agora" da sala. O canal de
// Realtime (useMesaPresence) só transporta os metadados; toda a decisão de
// quem está online/ausente/offline e de como isso é escrito na tela mora
// aqui, para poder ser testada sem WebSocket nenhum.
//
// Modelo: cada aba aberta publica um meta no canal `mesa:<id>`. O Supabase
// remove o meta sozinho quando o socket cai, então "offline" é simplesmente
// "não aparece no estado do canal". O que ele NÃO detecta é a aba aberta em
// segundo plano ou largada: por isso o cliente mesmo se marca `ausente`.

/** Estado publicado por UMA aba do jogador. */
export type PresenceMeta = {
  user_id: string;
  display_name: string;
  /** "online" | "ausente" — desde quando o status atual vale (ISO). */
  status?: PresencaAtiva;
  desde?: string;
  /** Compat com abas rodando build antiga, que só mandava online_at. */
  online_at?: string;
};

export type PresencaAtiva = "online" | "ausente";
export type PresencaStatus = PresencaAtiva | "offline";

export type Presenca = {
  status: PresencaAtiva;
  /** epoch em ms de quando o status atual começou; null se não deu pra saber. */
  desde: number | null;
};

/** Sem interação e sem trocar de aba por esse tempo, o jogador vira "ausente". */
export const AUSENTE_APOS_MS = 5 * 60_000;

function paraEpoch(iso: string | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

function statusDoMeta(meta: PresenceMeta): PresencaAtiva {
  return meta.status === "ausente" ? "ausente" : "online";
}

/**
 * Reduz o `presenceState()` do canal a um status por usuário.
 *
 * Duas abas do mesmo jogador chegam como dois metas: uma em foco e outra em
 * segundo plano significam jogador ONLINE — o mais "presente" vence. O `desde`
 * é o mais antigo entre os metas do status vencedor, senão trocar de aba
 * reiniciaria o contador de quem nunca saiu.
 */
export function resolverPresenca(
  state: Record<string, PresenceMeta[]> | null | undefined
): Map<string, Presenca> {
  const porUsuario = new Map<string, Presenca>();
  if (!state) return porUsuario;

  for (const metas of Object.values(state)) {
    for (const meta of metas ?? []) {
      if (!meta?.user_id) continue;
      const status = statusDoMeta(meta);
      const desde = paraEpoch(meta.desde ?? meta.online_at);
      const atual = porUsuario.get(meta.user_id);

      if (!atual) {
        porUsuario.set(meta.user_id, { status, desde });
        continue;
      }
      if (atual.status === "ausente" && status === "online") {
        porUsuario.set(meta.user_id, { status, desde });
        continue;
      }
      if (atual.status === status && desde !== null) {
        if (atual.desde === null || desde < atual.desde) atual.desde = desde;
      }
    }
  }
  return porUsuario;
}

/**
 * Estado do meta que ESTA aba publicou por último. `status: null` = nunca
 * publicou neste canal (montou agora, ou o canal reconectou e começou vazio).
 */
export type EstadoPublicacao = { status: PresencaAtiva | null; desde: string };

export const PUBLICACAO_INICIAL: EstadoPublicacao = { status: null, desde: "" };

/**
 * Decide o próximo meta a anunciar no canal — a regra do `desde` mora aqui
 * porque é ela que decide se a tela dos outros vai dizer "on-line há 40 min"
 * ou "on-line agora mesmo".
 *
 * - status igual e sem `forcar`: não republica (track é broadcast pra sala toda).
 * - `forcar`: republica o mesmo status sem mexer no `desde` — é o caso do nome
 *   que chegou depois e da reassinatura do canal após queda de conexão.
 * - status diferente: aí sim o cronômetro reinicia.
 *
 * Retorna null quando não há nada a anunciar.
 */
export function proximaPublicacao(
  atual: EstadoPublicacao,
  entrada: {
    userId: string;
    nome: string;
    status: PresencaAtiva;
    agora: string;
    forcar?: boolean;
  }
): { estado: EstadoPublicacao; meta: PresenceMeta } | null {
  const { userId, nome, status, agora, forcar = false } = entrada;
  if (!userId) return null;
  if (status === atual.status && !forcar) return null;

  const mudouDeStatus = atual.status !== null && status !== atual.status;
  const desde = !atual.desde || mudouDeStatus ? agora : atual.desde;

  return {
    estado: { status, desde },
    meta: {
      user_id: userId,
      display_name: nome,
      status,
      desde,
      online_at: desde, // compat: abas em build antiga só sabem ler online_at
    },
  };
}

export function statusDe(
  presencas: Map<string, Presenca> | undefined,
  userId: string
): PresencaStatus {
  return presencas?.get(userId)?.status ?? "offline";
}

export const ROTULO_PRESENCA: Record<PresencaStatus, string> = {
  online: "On-line",
  ausente: "Ausente",
  offline: "Off-line",
};

/**
 * "agora mesmo" / "há 7 min" / "há 2 h" / "há 3 d".
 * Retorna null quando não dá pra dizer nada honesto (sem timestamp, ou
 * timestamp no futuro por relógio dessincronizado entre os clientes).
 */
export function formatarDesde(desde: number | null, agora: number): string | null {
  if (desde === null || !Number.isFinite(desde)) return null;
  const diff = agora - desde;
  if (diff < 0) return null;
  if (diff < 60_000) return "agora mesmo";
  const min = Math.floor(diff / 60_000);
  if (min < 60) return `há ${min} min`;
  const horas = Math.floor(min / 60);
  if (horas < 24) return `há ${horas} h`;
  return `há ${Math.floor(horas / 24)} d`;
}

/** Frase completa pro title/aria: "Alquimista está on-line há 7 min". */
export function descreverPresenca(
  nome: string,
  status: PresencaStatus,
  desde: number | null,
  agora: number
): string {
  const quanto = status === "offline" ? null : formatarDesde(desde, agora);
  const rotulo = ROTULO_PRESENCA[status].toLowerCase();
  if (!quanto) return `${nome} está ${rotulo}`;
  if (quanto === "agora mesmo") {
    return status === "ausente" ? `${nome} ficou ausente agora mesmo` : `${nome} está on-line agora mesmo`;
  }
  return status === "ausente" ? `${nome} está ausente ${quanto}` : `${nome} está on-line ${quanto}`;
}

export type ResumoPresenca = { online: number; ausente: number; offline: number; total: number };

export function resumirPresenca(
  userIds: string[],
  presencas: Map<string, Presenca> | undefined
): ResumoPresenca {
  const resumo: ResumoPresenca = { online: 0, ausente: 0, offline: 0, total: userIds.length };
  for (const id of userIds) resumo[statusDe(presencas, id)] += 1;
  return resumo;
}

/** "2 de 4 on-line · 1 ausente" — o que vai no cabeçalho da lista. */
export function frasePresenca(resumo: ResumoPresenca): string {
  if (resumo.total === 0) return "Ninguém na mesa ainda";
  const base = `${resumo.online} de ${resumo.total} on-line`;
  return resumo.ausente > 0 ? `${base} · ${resumo.ausente} ausente${resumo.ausente > 1 ? "s" : ""}` : base;
}
