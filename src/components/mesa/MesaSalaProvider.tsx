"use client";

// ============================================================
// CONTEXTO DA SALA — presença + roster de uma mesa
// ============================================================
// Mora no layout de /mesas/[id], não na página: assim o canal de presença
// sobrevive à navegação dentro da sala (abrir a ficha de um jogador, voltar)
// sem que todo mundo veja o sujeito sair e entrar de novo a cada clique.
// Quem sai da rota /mesas/[id]/* de verdade desmonta o layout e some da lista,
// que é exatamente o comportamento certo.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { getRoster, type RosterRow } from "@/lib/mesa/api";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useMesaPresence, type PresentUser } from "@/hooks/useMesaPresence";
import type { Presenca } from "@/lib/mesa/presence";

type MesaSala = {
  mesaId: string;
  roster: RosterRow[];
  recarregarRoster: () => void;
  presencas: Map<string, Presenca>;
  meuUserId: string | null;
  isMestre: boolean;
};

const MesaSalaContext = createContext<MesaSala | null>(null);

export function useMesaSala(): MesaSala {
  const ctx = useContext(MesaSalaContext);
  if (!ctx) throw new Error("useMesaSala precisa estar dentro de <MesaSalaProvider>");
  return ctx;
}

export function MesaSalaProvider({
  mesaId,
  children,
}: {
  mesaId: string;
  children: React.ReactNode;
}) {
  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [meuUserId, setMeuUserId] = useState<string | null>(null);
  const [nomeFallback, setNomeFallback] = useState("Jogador");

  const recarregarRoster = useCallback(() => {
    getRoster(mesaId)
      .then(setRoster)
      .catch(() => setRoster([]));
  }, [mesaId]);

  useEffect(() => {
    recarregarRoster();
  }, [recarregarRoster]);

  // Quem sou eu: uma vez só. O nome de exibição vem do roster quando ele chega,
  // mas a identidade não depende dele — senão cada refresh da lista dispararia
  // outro getUser() e reassinaria o canal de presença.
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      setMeuUserId(data.user.id);
      setNomeFallback((data.user.email ?? "Jogador").split("@")[0]);
    });
  }, []);

  const me = useMemo<PresentUser | null>(() => {
    if (!meuUserId) return null;
    const noRoster = roster.find((r) => r.user_id === meuUserId);
    return { user_id: meuUserId, display_name: noRoster?.display_name ?? nomeFallback };
  }, [meuUserId, nomeFallback, roster]);

  const presencas = useMesaPresence(mesaId, me);

  // Alguém entrou na mesa com a sala já aberta: aparece na presença antes de
  // aparecer no roster. Recarrega uma vez por id desconhecido — sem isso o
  // recém-chegado ficaria invisível até o F5 de todo mundo.
  const desconhecidosVistos = useRef(new Set<string>());
  useEffect(() => {
    if (roster.length === 0) return;
    const novos = [...presencas.keys()].filter(
      (uid) => !roster.some((r) => r.user_id === uid) && !desconhecidosVistos.current.has(uid)
    );
    if (novos.length === 0) return;
    for (const uid of novos) desconhecidosVistos.current.add(uid);
    recarregarRoster();
  }, [presencas, roster, recarregarRoster]);

  const valor = useMemo<MesaSala>(
    () => ({
      mesaId,
      roster,
      recarregarRoster,
      presencas,
      meuUserId,
      isMestre: !!meuUserId && roster.some((r) => r.user_id === meuUserId && r.role === "mestre"),
    }),
    [mesaId, roster, recarregarRoster, presencas, meuUserId]
  );

  return <MesaSalaContext.Provider value={valor}>{children}</MesaSalaContext.Provider>;
}
