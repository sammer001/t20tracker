"use client";

// Recarrega uma tela quando as tabelas dela mudam no banco. Serve o baú (item
// pego, disputa aberta, voto dado) e a iniciativa (turno passado) — as duas
// coisas que só fazem sentido se a mesa inteira vê ao mesmo tempo.
//
// postgres_changes respeita RLS, então cada cliente só é avisado do que já
// poderia ler. Não há filtro por mesa: um evento de outra mesa do mesmo usuário
// custa um refetch à toa, e filtrar exigiria uma subscription por linha.

import { useCallback, useEffect, useRef } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export const TABELAS_DO_LOOT = [
  "mesa_loot_items",
  "mesa_loot_containers",
  "mesa_loot_disputes",
  "mesa_loot_votes",
] as const;

export const TABELAS_DA_INICIATIVA = ["mesa_iniciativa", "mesa_iniciativa_entradas"] as const;

export const TABELAS_DA_LOJA = ["mesa_shops", "mesa_shop_items"] as const;

/** Junta rajadas (um voto mexe em duas tabelas) num refetch só. */
const ESPERA_MS = 150;

export function useMesaAoVivo(
  mesaId: string | null,
  tabelas: readonly string[],
  aoMudar: () => void,
  /** Sufixo do canal: duas telas da mesma mesa não podem brigar pelo mesmo nome. */
  canalSufixo: string
) {
  const aoMudarRef = useRef(aoMudar);
  useEffect(() => {
    aoMudarRef.current = aoMudar;
  }, [aoMudar]);

  const chaveDasTabelas = tabelas.join(",");

  useEffect(() => {
    if (!mesaId) return;
    const supabase = createSupabaseBrowserClient();
    const canal = supabase.channel(`mesa:${mesaId}:${canalSufixo}`);
    let agendado: ReturnType<typeof setTimeout> | undefined;
    let vivo = true;

    const avisar = () => {
      clearTimeout(agendado);
      agendado = setTimeout(() => {
        if (vivo) aoMudarRef.current();
      }, ESPERA_MS);
    };

    for (const table of chaveDasTabelas.split(",")) {
      canal.on("postgres_changes", { event: "*", schema: "public", table }, avisar);
    }
    canal.subscribe();

    return () => {
      vivo = false;
      clearTimeout(agendado);
      void supabase.removeChannel(canal);
    };
  }, [mesaId, chaveDasTabelas, canalSufixo]);
}

/**
 * Aviso simples entre quem está na sala, por broadcast.
 *
 * Serve o ajuste de PV/PM: `characters` é tabela do Prisma e a RLS dela é do
 * DONO, então postgres_changes não levaria a mudança pros outros jogadores —
 * justamente quem precisa ver o PV do colega cair. Broadcast não passa por
 * RLS de tabela: quem está no canal recebe, e a autorização de escrita
 * continua inteira no banco (definir_vitais).
 *
 * Devolve a função de avisar; o Supabase não ecoa pro próprio remetente.
 */
export function useAvisoDaMesa(
  mesaId: string | null,
  evento: string,
  aoReceber: () => void
): () => void {
  const aoReceberRef = useRef(aoReceber);
  useEffect(() => {
    aoReceberRef.current = aoReceber;
  }, [aoReceber]);

  const canalRef = useRef<ReturnType<ReturnType<typeof createSupabaseBrowserClient>["channel"]> | null>(
    null
  );

  useEffect(() => {
    if (!mesaId) return;
    const supabase = createSupabaseBrowserClient();
    const canal = supabase.channel(`mesa:${mesaId}:aviso-${evento}`);
    canalRef.current = canal;
    canal.on("broadcast", { event: evento }, () => aoReceberRef.current());
    canal.subscribe();
    return () => {
      canalRef.current = null;
      void supabase.removeChannel(canal);
    };
  }, [mesaId, evento]);

  return useCallback(() => {
    void canalRef.current?.send({ type: "broadcast", event: evento, payload: {} });
  }, [evento]);
}
