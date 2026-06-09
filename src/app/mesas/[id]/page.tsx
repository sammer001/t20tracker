"use client";

import { use, useEffect, useState } from "react";
import { getRoster, listMyMesas, type RosterRow } from "@/lib/mesa/api";
import { RosterList } from "@/components/mesa/RosterList";
import { InviteCode } from "@/components/mesa/InviteCode";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useMesaPresence, type PresentUser } from "@/hooks/useMesaPresence";

export default function MesaRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [me, setMe] = useState<PresentUser | null>(null);

  useEffect(() => {
    getRoster(id).then(setRoster).catch(() => setRoster([]));
    listMyMesas()
      .then((ms) => {
        const mine = (ms as Array<{ id: string; invite_code: string }>).find((m) => m.id === id);
        setInviteCode(mine?.invite_code ?? null);
      })
      .catch(() => setInviteCode(null));
  }, [id]);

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

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="mb-4 text-2xl font-bold">Sala</h1>
      {inviteCode && <div className="mb-6"><InviteCode code={inviteCode} /></div>}
      <h2 className="mb-2 font-semibold">Participantes</h2>
      <RosterList roster={roster} onlineUserIds={onlineUserIds} />
    </main>
  );
}
