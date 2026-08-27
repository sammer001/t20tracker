"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import { listMyMesas, setMesaStatus } from "@/lib/mesa/api";
import { RosterList } from "@/components/mesa/RosterList";
import { InviteCode } from "@/components/mesa/InviteCode";
import { useMesaSala } from "@/components/mesa/MesaSalaProvider";
import { frasePresenca, resumirPresenca } from "@/lib/mesa/presence";

export default function MesaRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { roster, presencas, meuUserId, isMestre } = useMesaSala();
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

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
    loadMesa();
  }, [loadMesa]);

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
        meuUserId={meuUserId}
        mesaId={id}
      />
    </main>
  );
}
