"use client";

import Link from "next/link";
import type { RosterRow } from "@/lib/mesa/api";

// isMestre: só o mestre vê o link pra ficha — o backend (can_view_character)
// também recusaria um jogador comum, mas evitar o link já poupa um clique
// morto pra quem não é mestre da mesa.
export function RosterList({
  roster,
  onlineUserIds,
  isMestre = false,
}: {
  roster: RosterRow[];
  onlineUserIds: Set<string>;
  isMestre?: boolean;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {roster.map((r) => (
        <li key={r.user_id} className="flex items-center gap-2">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              onlineUserIds.has(r.user_id) ? "bg-ok" : "bg-surface"
            }`}
            aria-label={onlineUserIds.has(r.user_id) ? "online" : "offline"}
          />
          <span className="font-medium">{r.display_name}</span>
          <span className="text-sm text-surface">
            {r.role === "mestre" ? (
              "— Mestre"
            ) : r.character_name ? (
              <>
                {"— "}
                {isMestre && r.character_id ? (
                  <Link href={`/personagens/${r.character_id}`} className="underline hover:text-brand">
                    {r.character_name}
                  </Link>
                ) : (
                  r.character_name
                )}
                {r.class_name ? `, ${r.class_name}` : ""} nv {r.level ?? "?"}
              </>
            ) : (
              "— (sem personagem)"
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
