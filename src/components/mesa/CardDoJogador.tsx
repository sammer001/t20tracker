"use client";

// Card de participante da sala (seção 1 da spec): avatar, nome, classe, barras
// de PV e PM, presença e o caminho pra ficha. Pro mestre, os vitais viram
// controles — é como se aplica dano fora de combate sem abrir a ficha de
// ninguém.
//
// Apresentacional: os números vêm do roster (colunas que a ficha espelha do
// motor), e quem fala com o banco é a página.

import { useState } from "react";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import type { RosterRow } from "@/lib/mesa/api";
import { statusDe, type Presenca } from "@/lib/mesa/presence";
import { PresenceIndicator, useMinutoAtual } from "./PresenceIndicator";
import {
  COR_DA_VIDA,
  aplicarDelta,
  estadoDeVida,
  percentual,
  pisoDePv,
  pmAtual,
  textoDeVitais,
} from "@/lib/mesa/vitais";

function Barra({
  rotulo,
  pct,
  cor,
  texto,
}: {
  rotulo: string;
  pct: number | null;
  cor: string;
  texto: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-6 shrink-0 text-[10px] font-semibold uppercase tracking-wide text-inkSoft">
        {rotulo}
      </span>
      <span
        className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-surface2"
        role="img"
        aria-label={`${rotulo}: ${texto}`}
      >
        {pct !== null && (
          <span
            className={`block h-full rounded-full transition-[width] duration-300 ${cor}`}
            style={{ width: `${pct}%` }}
          />
        )}
      </span>
      <span className="w-16 shrink-0 text-right text-xs tabular-nums text-inkSoft">{texto}</span>
    </div>
  );
}

/** Passo do ajuste: 1 pra acerto miúdo, 5 pra dano de verdade. */
const PASSOS = [-5, -1, 1, 5];

export function CardDoJogador({
  linha,
  presencas,
  isMestre,
  meuUserId,
  mesaId,
  ocupado = false,
  onAjustarVitais,
}: {
  linha: RosterRow;
  presencas: Map<string, Presenca>;
  isMestre: boolean;
  meuUserId?: string | null;
  mesaId?: string;
  ocupado?: boolean;
  onAjustarVitais?: (linha: RosterRow, vitais: { current_hp?: number; current_pm?: number }) => void;
}) {
  const agora = useMinutoAtual();
  const [editando, setEditando] = useState(false);

  const presenca = presencas.get(linha.user_id);
  const status = statusDe(presencas, linha.user_id);
  const souEu = linha.user_id === meuUserId;
  const ehMestre = linha.role === "mestre";

  const pv = linha.current_hp;
  const pvMax = linha.max_hp;
  const pm = pmAtual(linha);
  const pmMax = linha.max_pm;
  const vida = estadoDeVida(pv, pvMax);

  const podeVerFicha = !!linha.character_id && (isMestre || souEu);
  const hrefFicha = !linha.character_id
    ? null
    : mesaId
      ? `/mesas/${mesaId}/ficha/${linha.character_id}`
      : `/personagens/${linha.character_id}`;

  const inicial = (linha.character_name ?? linha.display_name).trim().charAt(0).toUpperCase();

  return (
    <article
      className={`flex w-full min-w-[15rem] flex-col gap-3 rounded-xl border bg-surface p-3 ${
        (vida === "caido" || vida === "morto") && linha.character_id ? "border-alert2/40" : "border-line"
      } ${status === "offline" ? "opacity-75" : ""}`}
    >
      <header className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
            ehMestre ? "bg-brand/10 text-brand" : "bg-surface2 text-inkSoft"
          }`}
        >
          {inicial}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="truncate font-medium text-ink">
              {linha.character_name ?? linha.display_name}
            </span>
            {souEu && <span className="text-xs text-inkSoft">(você)</span>}
            {ehMestre && (
              <span className="rounded-full border border-brand/30 bg-brand/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand">
                Mestre
              </span>
            )}
          </p>
          <p className="truncate text-sm text-inkSoft">
            {ehMestre
              ? linha.character_name
                ? `Conduz a mesa · também joga ${linha.character_name}`
                : "Conduz a mesa"
              : linha.character_name
                ? `${linha.class_name ?? "Sem classe"} nv ${linha.level ?? "?"} · ${linha.display_name}`
                : "(sem personagem)"}
          </p>
        </div>
        <PresenceIndicator
          status={status}
          desde={presenca?.desde ?? null}
          agora={agora}
          nome={linha.display_name}
          comTempo={false}
        />
      </header>

      {/* O mestre também pode ter um personagem vinculado (um NPC de apoio
          criado pela sala) — os vitais dele aparecem igual aos de qualquer
          jogador, só a etiqueta acima já deixou claro quem conduz a mesa. */}
      {linha.character_id && (
        <>
          <div className="flex flex-col gap-1.5">
            <Barra
              rotulo="PV"
              pct={percentual(pv, pvMax)}
              cor={COR_DA_VIDA[vida]}
              texto={textoDeVitais(pv, pvMax)}
            />
            <Barra rotulo="PM" pct={percentual(pm, pmMax)} cor="bg-pm" texto={textoDeVitais(pm, pmMax)} />
          </div>

          {vida === "caido" && (
            <p className="text-xs font-medium text-alert2">
              Caído — inconsciente e sangrando (Constituição CD 15 por turno).
            </p>
          )}
          {vida === "morto" && (
            <p className="text-xs font-medium text-alert2">
              Morto — chegou a {pisoDePv(pvMax)} PV.
            </p>
          )}

          {/* Ficha ainda não salva depois desta mudança: sem teto, não há barra
              honesta pra desenhar. Melhor dizer do que mostrar barra vazia. */}
          {pvMax === null && (
            <p className="text-xs text-inkSoft">
              Vitais aparecem quando o jogador salvar a ficha.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {podeVerFicha && hrefFicha && (
              <Link
                href={hrefFicha}
                prefetch
                className="rounded-lg border border-line px-2.5 py-1 text-sm text-inkSoft transition-colors hover:border-brand/40 hover:text-brand"
              >
                Ver ficha
              </Link>
            )}
            {isMestre && pvMax !== null && (
              <button
                onClick={() => setEditando((v) => !v)}
                aria-expanded={editando}
                className="rounded-lg border border-line px-2.5 py-1 text-sm text-inkSoft transition-colors hover:border-brand/40 hover:text-brand"
              >
                {editando ? "Fechar" : "Ajustar PV/PM"}
              </button>
            )}
          </div>

          {isMestre && editando && pvMax !== null && (
            <div className="flex flex-col gap-2 rounded-lg border border-line bg-surface2 p-2">
              {(
                [
                  { rotulo: "PV", atual: pv, max: pvMax, piso: "morte" as const, campo: "current_hp" as const },
                  { rotulo: "PM", atual: pm, max: pmMax, piso: "zero" as const, campo: "current_pm" as const },
                ] as const
              ).map(({ rotulo, atual, max, piso, campo }) => (
                <div key={rotulo} className="flex flex-wrap items-center gap-1.5">
                  <span className="w-6 text-[10px] font-semibold uppercase tracking-wide text-inkSoft">
                    {rotulo}
                  </span>
                  {PASSOS.map((passo) => (
                    <button
                      key={passo}
                      onClick={() =>
                        onAjustarVitais?.(linha, {
                          [campo]: aplicarDelta(atual, max, passo, piso),
                        })
                      }
                      disabled={ocupado || max === null}
                      aria-label={`${passo > 0 ? "Recuperar" : "Tirar"} ${Math.abs(passo)} de ${rotulo} de ${
                        linha.character_name ?? linha.display_name
                      }`}
                      className="inline-flex items-center gap-0.5 rounded-md border border-line bg-canvas px-2 py-1 text-xs tabular-nums text-inkSoft transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-50"
                    >
                      {passo > 0 ? (
                        <Plus className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Minus className="h-3 w-3" aria-hidden="true" />
                      )}
                      {Math.abs(passo)}
                    </button>
                  ))}
                </div>
              ))}
              <p className="text-[11px] text-inkSoft">
                Vale na ficha do jogador na hora. Cai em 0 PV; morre em {pisoDePv(pvMax)}
                {" "}(−10 ou metade dos PV, o que for menor).
              </p>
            </div>
          )}
        </>
      )}
    </article>
  );
}
