"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  AUSENTE_APOS_MS,
  PUBLICACAO_INICIAL,
  proximaPublicacao,
  resolverPresenca,
  type EstadoPublicacao,
  type Presenca,
  type PresencaAtiva,
  type PresenceMeta,
} from "@/lib/mesa/presence";

export type PresentUser = { user_id: string; display_name: string };

const VAZIO = new Map<string, Presenca>();

/** Eventos que contam como "ainda estou aqui". */
const EVENTOS_ATIVIDADE = ["pointerdown", "pointermove", "keydown", "scroll"] as const;

/** Intervalo mínimo entre duas remarcações do timer de ocioso. */
const RETOMADA_OCIOSO_MS = 30_000;

/**
 * Presença da sala: quem está com a mesa aberta agora.
 *
 * O canal do Supabase já derruba o meta sozinho quando o socket cai (fechou a
 * aba, dormiu o notebook, perdeu a internet) — isso cobre o "off-line". O que
 * ele não enxerga é a aba aberta em segundo plano ou largada no meio da
 * sessão, então a própria aba se marca `ausente` quando some da tela ou passa
 * AUSENTE_APOS_MS sem interação, e volta a `online` no primeiro clique/tecla.
 */
export function useMesaPresence(
  mesaId: string | null,
  me: PresentUser | null,
  /** Configurável pelo mestre (mesa_settings). Padrão = AUSENTE_APOS_MS. */
  ausenteAposMs: number = AUSENTE_APOS_MS
): Map<string, Presenca> {
  const [presencas, setPresencas] = useState<Map<string, Presenca>>(VAZIO);
  const userId = me?.user_id;
  const displayName = me?.display_name;

  const canalRef = useRef<RealtimeChannel | null>(null);
  // Em ref, não nas deps do efeito: o mestre mudar o limiar não pode reassinar
  // o canal (todo mundo veria o jogador sair e entrar). O valor novo vale a
  // partir do próximo agendamento.
  const ausenteAposRef = useRef(ausenteAposMs);
  useEffect(() => {
    ausenteAposRef.current = ausenteAposMs;
  }, [ausenteAposMs]);
  const nomeRef = useRef(displayName ?? "Jogador");
  const publicadoRef = useRef<EstadoPublicacao>(PUBLICACAO_INICIAL);

  const publicar = useCallback(
    (status: PresencaAtiva, forcar = false) => {
      const canal = canalRef.current;
      if (!canal || !userId) return;
      const proxima = proximaPublicacao(publicadoRef.current, {
        userId,
        nome: nomeRef.current,
        status,
        agora: new Date().toISOString(),
        forcar,
      });
      if (!proxima) return;
      publicadoRef.current = proxima.estado;
      void canal.track(proxima.meta);
    },
    [userId]
  );

  useEffect(() => {
    // Sem mesa ou sem usuário não há canal. Não precisa zerar a lista aqui:
    // o cleanup da assinatura anterior já zerou, e o retorno do hook
    // devolve VAZIO nesse caso de qualquer forma.
    if (!userId || !mesaId) return;

    const supabase = createSupabaseBrowserClient();
    const canal = supabase.channel(`mesa:${mesaId}`, {
      config: { presence: { key: userId } },
    });
    canalRef.current = canal;

    let vivo = true;
    let ocioso: ReturnType<typeof setTimeout> | undefined;
    let agendadoEm = 0;

    const agendarOcioso = (agora = Date.now()) => {
      agendadoEm = agora;
      clearTimeout(ocioso);
      ocioso = setTimeout(() => publicar("ausente"), ausenteAposRef.current);
    };

    // Mover o mouse e rolar a tela contam como sinal de vida: quem está lendo o
    // mapa sem clicar em nada continua on-line. Como pointermove dispara às
    // centenas, o timer só é remarcado a cada RETOMADA_OCIOSO_MS — o atraso que
    // isso pode dar no "ausente" é irrelevante perto dos 5 min do limite.
    const aoInteragir = () => {
      if (document.hidden) return;
      const agora = Date.now();
      const estavaAusente = publicadoRef.current.status === "ausente";
      publicar("online");
      if (estavaAusente || agora - agendadoEm >= RETOMADA_OCIOSO_MS) agendarOcioso(agora);
    };

    const aoTrocarVisibilidade = () => {
      if (document.hidden) {
        clearTimeout(ocioso);
        publicar("ausente");
      } else {
        aoInteragir();
      }
    };

    canal
      .on("presence", { event: "sync" }, () => {
        if (vivo) setPresencas(resolverPresenca(canal.presenceState<PresenceMeta>()));
      })
      .subscribe((estado) => {
        if (estado !== "SUBSCRIBED" || !vivo) return;
        // Vale também pra reconexão: o canal novo começa sem nenhum meta, então
        // o anúncio precisa sair de novo mesmo que o status não tenha mudado.
        publicar(document.hidden ? "ausente" : "online", true);
        if (!document.hidden) agendarOcioso();
      });

    document.addEventListener("visibilitychange", aoTrocarVisibilidade);
    window.addEventListener("focus", aoInteragir);
    for (const evento of EVENTOS_ATIVIDADE) {
      window.addEventListener(evento, aoInteragir, { passive: true });
    }

    return () => {
      vivo = false;
      clearTimeout(ocioso);
      document.removeEventListener("visibilitychange", aoTrocarVisibilidade);
      window.removeEventListener("focus", aoInteragir);
      for (const evento of EVENTOS_ATIVIDADE) {
        window.removeEventListener(evento, aoInteragir);
      }
      canalRef.current = null;
      publicadoRef.current = PUBLICACAO_INICIAL;
      // removeChannel faz untrack + unsubscribe: quem fecha a sala some da lista
      // dos outros na hora, sem esperar o socket expirar.
      void supabase.removeChannel(canal);
      setPresencas(VAZIO);
    };
  }, [mesaId, userId, publicar]);

  // O nome de exibição costuma chegar depois (vem do roster). Republica o meta
  // sem reassinar o canal — reassinar faria todo mundo ver um "saiu e entrou".
  useEffect(() => {
    const nome = displayName ?? "Jogador";
    if (nome === nomeRef.current) return;
    nomeRef.current = nome;
    const jaPublicado = publicadoRef.current.status;
    if (jaPublicado) publicar(jaPublicado, true);
  }, [displayName, publicar]);

  return userId && mesaId ? presencas : VAZIO;
}
