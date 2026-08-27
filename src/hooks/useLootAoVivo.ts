"use client";

// Recarrega o baú quando o banco muda: alguém pegou um item, o mestre liberou o
// baú, abriu uma disputa, votou. Sem isto, quem chegasse atrasado só descobria
// no clique — que era o limite conhecido da fase 1 do loot.
//
// postgres_changes respeita RLS, então cada cliente só é avisado do que já
// poderia ler. Não há filtro por mesa: um evento de outra mesa do mesmo usuário
// custa um refetch à toa, e filtrar exigiria uma subscription por baú.

import { useEffect, useRef } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const TABELAS = [
  "mesa_loot_items",
  "mesa_loot_containers",
  "mesa_loot_disputes",
  "mesa_loot_votes",
] as const;

/** Junta rajadas (um voto mexe em duas tabelas) num refetch só. */
const ESPERA_MS = 150;

export function useLootAoVivo(mesaId: string | null, aoMudar: () => void) {
  const aoMudarRef = useRef(aoMudar);
  useEffect(() => {
    aoMudarRef.current = aoMudar;
  }, [aoMudar]);

  useEffect(() => {
    if (!mesaId) return;
    const supabase = createSupabaseBrowserClient();
    const canal = supabase.channel(`mesa:${mesaId}:loot`);
    let agendado: ReturnType<typeof setTimeout> | undefined;
    let vivo = true;

    const avisar = () => {
      clearTimeout(agendado);
      agendado = setTimeout(() => {
        if (vivo) aoMudarRef.current();
      }, ESPERA_MS);
    };

    for (const table of TABELAS) {
      canal.on("postgres_changes", { event: "*", schema: "public", table }, avisar);
    }
    canal.subscribe();

    return () => {
      vivo = false;
      clearTimeout(agendado);
      void supabase.removeChannel(canal);
    };
  }, [mesaId]);
}
