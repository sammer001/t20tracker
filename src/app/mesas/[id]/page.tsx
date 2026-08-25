"use client";

import { use, useCallback, useEffect, useState } from "react";
import { getRoster, listMyMesas, setMesaStatus, type RosterRow } from "@/lib/mesa/api";
import { RosterList } from "@/components/mesa/RosterList";
import { InviteCode } from "@/components/mesa/InviteCode";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useMesaPresence, type PresentUser } from "@/hooks/useMesaPresence";

export default function MesaRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [me, setMe] = useState<PresentUser | null>(null);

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
    getRoster(id).then(setRoster).catch(() => setRoster([]));
    loadMesa();
  }, [id, loadMesa]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      const fromRoster = roster.find((r) => r.user_id === data.user!.id);
      setMe({
        user_id: data.user.id,
        display_name: fromRoster?.display_name ?? (data.user.email ?? "Jogador").split("@")[0],
      });
    });
  }, [roster]);

  const onlineUserIds = useMesaPresence(id, me);
  const isMestre = !!me && roster.some((r) => r.user_id === me.user_id && r.role === "mestre");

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
      <h2 className="mb-2 font-semibold">Participantes</h2>
      <RosterList roster={roster} onlineUserIds={onlineUserIds} isMestre={isMestre} />
    </main>
  );
}
