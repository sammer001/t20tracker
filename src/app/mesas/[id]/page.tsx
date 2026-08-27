"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getRoster, listMyMesas, setMesaStatus, type RosterRow } from "@/lib/mesa/api";
import { RosterList } from "@/components/mesa/RosterList";
import { InviteCode } from "@/components/mesa/InviteCode";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useMesaPresence, type PresentUser } from "@/hooks/useMesaPresence";
import { frasePresenca, resumirPresenca } from "@/lib/mesa/presence";

export default function MesaRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [nomeFallback, setNomeFallback] = useState("Jogador");

  const carregarRoster = useCallback(() => {
    getRoster(id)
      .then(setRoster)
      .catch(() => setRoster([]));
  }, [id]);

  const loadMesa = useCallback(() => {
    listMyMesas()
      .then((ms) => {
        const mine = (ms as Array<{ id: string; invite_code: string; status: string }>).find(
          (m) => m.id === id
        );
        setInviteCode(mine?.invite_code ?? null);
        setStatus(mine?.status ?? null);
      })
      .catch(() => {
        setInviteCode(null);
        setStatus(null);
      });
  }, [id]);

  useEffect(() => {
    carregarRoster();
    loadMesa();
  }, [carregarRoster, loadMesa]);

  // Quem sou eu: uma vez só. O nome de exibição vem do roster quando ele chega,
  // mas a identidade não depende dele — senão cada refresh da lista dispararia
  // outro getUser() e reassinaria o canal de presença.
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      setUserId(data.user.id);
      setNomeFallback((data.user.email ?? "Jogador").split("@")[0]);
    });
  }, []);

  const me = useMemo<PresentUser | null>(() => {
    if (!userId) return null;
    const noRoster = roster.find((r) => r.user_id === userId);
    return { user_id: userId, display_name: noRoster?.display_name ?? nomeFallback };
  }, [userId, nomeFallback, roster]);

  const presencas = useMesaPresence(id, me);
  const isMestre = !!userId && roster.some((r) => r.user_id === userId && r.role === "mestre");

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
    carregarRoster();
  }, [presencas, roster, carregarRoster]);

  const resumo = useMemo(
    () => resumirPresenca(roster.map((r) => r.user_id), presencas),
    [roster, presencas]
  );

  async function toggleArchive() {
    const nextStatus = status === "archived" ? "active" : "archived";
    try {
      await setMesaStatus(id, nextStatus);
    } finally {
      loadMesa();
    }
  }

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="mb-4 text-2xl font-bold">
        Sala{status === "archived" ? " (arquivada)" : ""}
      </h1>
      {isMestre && inviteCode && (
        <div className="mb-6">
          <InviteCode code={inviteCode} />
        </div>
      )}
      {isMestre && (
        <button
          onClick={toggleArchive}
          className="mb-6 rounded border border-surface px-3 py-1 text-sm"
        >
          {status === "archived" ? "Reabrir mesa" : "Arquivar mesa"}
        </button>
      )}
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="font-semibold">Participantes</h2>
        {/* aria-live: o mestre não precisa estar olhando pra lista pra saber
            que alguém entrou ou caiu no meio da sessão. */}
        <p className="text-sm text-inkSoft" aria-live="polite">
          {frasePresenca(resumo)}
        </p>
      </div>
      <RosterList
        roster={roster}
        presencas={presencas}
        isMestre={isMestre}
        meuUserId={userId}
      />
    </main>
  );
}
