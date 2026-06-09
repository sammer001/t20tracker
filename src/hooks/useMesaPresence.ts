"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type PresentUser = { user_id: string; display_name: string };

export function useMesaPresence(mesaId: string, me: PresentUser | null) {
  const [online, setOnline] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!me) return;
    const supabase = createSupabaseBrowserClient();
    const channel = supabase.channel(`mesa:${mesaId}`, {
      config: { presence: { key: me.user_id } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<PresentUser>();
        const ids = new Set<string>();
        for (const key of Object.keys(state)) {
          const meta = state[key][0];
          if (meta) ids.add(meta.user_id);
        }
        setOnline(ids);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") await channel.track(me);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [mesaId, me?.user_id, me?.display_name]);

  return online;
}
