"use client";

import type { RosterRow } from "@/lib/mesa/api";

export function RosterList({
  roster,
  onlineUserIds,
}: {
  roster: RosterRow[];
  onlineUserIds: Set<string>;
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
            {r.role === "mestre"
              ? "— Mestre"
              : r.character_name
              ? `— ${r.character_name}${r.class_name ? `, ${r.class_name}` : ""} nv ${r.level ?? "?"}`
              : "— (sem personagem)"}
          </span>
        </li>
      ))}
    </ul>
  );
}
