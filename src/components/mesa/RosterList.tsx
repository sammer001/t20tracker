"use client";

import Link from "next/link";
import type { RosterRow } from "@/lib/mesa/api";
import { statusDe, type Presenca } from "@/lib/mesa/presence";
import { PresenceIndicator, useMinutoAtual } from "./PresenceIndicator";

// Quem abre a ficha de quem: o mestre abre a de qualquer jogador (somente
// leitura) e cada jogador abre a sua. O backend (can_view_character) recusaria
// o resto de qualquer jeito, mas não pintar o link poupa o clique morto.
// Com `mesaId` a ficha abre DENTRO da sala, sob o mesmo layout — quem está
// olhando a ficha continua on-line pros outros.
export function RosterList({
  roster,
  presencas,
  isMestre = false,
  meuUserId,
  mesaId,
}: {
  roster: RosterRow[];
  presencas: Map<string, Presenca>;
  isMestre?: boolean;
  meuUserId?: string | null;
  mesaId?: string;
}) {
  const agora = useMinutoAtual();

  return (
    <ul className="flex flex-col gap-1.5">
      {roster.map((r) => {
        const presenca = presencas.get(r.user_id);
        const status = statusDe(presencas, r.user_id);
        const podeVerFicha = !!r.character_id && (isMestre || r.user_id === meuUserId);
        const hrefFicha = !r.character_id
          ? null
          : mesaId
            ? `/mesas/${mesaId}/ficha/${r.character_id}`
            : `/personagens/${r.character_id}`;
        return (
          <li
            key={r.user_id}
            className={`flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 ${
              status === "offline" ? "opacity-70" : ""
            }`}
          >
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-1.5 font-medium text-ink">
                {r.display_name}
                {r.user_id === meuUserId && <span className="text-xs text-inkSoft">(você)</span>}
                {r.role === "mestre" && (
                  <span className="rounded-full border border-brand/30 bg-brand/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand">
                    Mestre
                  </span>
                )}
              </p>
              <p className="truncate text-sm text-inkSoft">
                {r.role === "mestre" ? (
                  "Conduz a mesa"
                ) : r.character_name ? (
                  <>
                    {podeVerFicha && hrefFicha ? (
                      <Link href={hrefFicha} className="underline hover:text-brand">
                        {r.character_name}
                      </Link>
                    ) : (
                      r.character_name
                    )}
                    {r.class_name ? `, ${r.class_name}` : ""} nv {r.level ?? "?"}
                  </>
                ) : (
                  "(sem personagem)"
                )}
              </p>
            </div>
            <PresenceIndicator
              status={status}
              desde={presenca?.desde ?? null}
              agora={agora}
              nome={r.display_name}
            />
          </li>
        );
      })}
    </ul>
  );
}
