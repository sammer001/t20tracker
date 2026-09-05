"use client";

// Ordem de turno. Apresentacional: recebe as entradas já do banco e devolve as
// ações por callback. Todo mundo da mesa vê a mesma lista; só o mestre recebe
// os controles.

import { useState } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus, Swords, Trash2 } from "lucide-react";
import {
  detalheDaRolagem,
  ehMonstroComStatus,
  ordenarEntradas,
  resumoDaIniciativa,
  type EntradaDeIniciativa,
  type EstadoDaIniciativa,
} from "@/lib/mesa/iniciativa";
import { aplicarDelta, COR_DA_VIDA, estadoDeVida, percentual, textoDeVitais } from "@/lib/mesa/vitais";

/** Passo do ajuste: 1 pra acerto miúdo, 5 pra dano de verdade. */
const PASSOS = [-5, -1, 1, 5];

function StatusDoMonstro({
  entrada,
  isMestre,
  ocupado,
  onAjustarVitaisDoMonstro,
}: {
  entrada: EntradaDeIniciativa;
  isMestre: boolean;
  ocupado: boolean;
  onAjustarVitaisDoMonstro?: (
    entrada: EntradaDeIniciativa,
    vitais: { pv_atual?: number; pm_atual?: number }
  ) => void;
}) {
  const [editando, setEditando] = useState(false);
  const pv = entrada.pv_atual;
  const pvMax = entrada.pv_max;
  const pm = entrada.pm_atual;
  const pmMax = entrada.pm_max;
  const vida = estadoDeVida(pv, pvMax);

  return (
    <div className="ml-11 flex flex-col gap-1.5 border-t border-line/60 pt-1.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-inkSoft">
        <span className="inline-flex items-center gap-1">
          <span className="font-semibold uppercase tracking-wide">PV</span>
          <span
            className={`inline-block h-1.5 w-16 overflow-hidden rounded-full bg-surface2 align-middle`}
          >
            <span
              className={`block h-full rounded-full ${COR_DA_VIDA[vida]}`}
              style={{ width: `${percentual(pv, pvMax) ?? 0}%` }}
            />
          </span>
          <span className="tabular-nums">{textoDeVitais(pv, pvMax)}</span>
        </span>
        {pmMax !== null && (
          <span className="tabular-nums">
            <span className="font-semibold uppercase tracking-wide">PM</span> {textoDeVitais(pm, pmMax)}
          </span>
        )}
        {entrada.defesa !== null && (
          <span>
            <span className="font-semibold uppercase tracking-wide">Defesa</span> {entrada.defesa}
          </span>
        )}
        {entrada.ataque && (
          <span className="truncate">
            <span className="font-semibold uppercase tracking-wide">Ataque</span> {entrada.ataque}
          </span>
        )}
        {isMestre && (
          <button
            onClick={() => setEditando((v) => !v)}
            aria-expanded={editando}
            className="text-brand hover:underline"
          >
            {editando ? "Fechar" : "Ajustar PV/PM"}
          </button>
        )}
      </div>

      {isMestre && editando && (
        <div className="flex flex-col gap-1.5 rounded-lg border border-line bg-surface2 p-2">
          {(
            [
              { rotulo: "PV", atual: pv, max: pvMax, campo: "pv_atual" as const },
              ...(pmMax !== null
                ? [{ rotulo: "PM", atual: pm, max: pmMax, campo: "pm_atual" as const }]
                : []),
            ] as const
          ).map(({ rotulo, atual, max, campo }) => (
            <div key={rotulo} className="flex flex-wrap items-center gap-1.5">
              <span className="w-6 text-[10px] font-semibold uppercase tracking-wide text-inkSoft">
                {rotulo}
              </span>
              {PASSOS.map((passo) => (
                <button
                  key={passo}
                  onClick={() =>
                    onAjustarVitaisDoMonstro?.(entrada, {
                      [campo]: aplicarDelta(atual, max, passo, "zero"),
                    })
                  }
                  disabled={ocupado}
                  aria-label={`${passo > 0 ? "Recuperar" : "Tirar"} ${Math.abs(passo)} de ${rotulo} de ${entrada.nome}`}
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
        </div>
      )}
    </div>
  );
}

export function IniciativaLista({
  entradas,
  estado,
  isMestre,
  meuUserId,
  ocupado = false,
  onPassarTurno,
  onVoltarTurno,
  onRemover,
  onEditarValor,
  onAjustarVitaisDoMonstro,
}: {
  entradas: EntradaDeIniciativa[];
  estado: EstadoDaIniciativa | null;
  isMestre: boolean;
  meuUserId?: string | null;
  ocupado?: boolean;
  onPassarTurno?: () => void;
  onVoltarTurno?: () => void;
  onRemover?: (entrada: EntradaDeIniciativa) => void;
  onEditarValor?: (entrada: EntradaDeIniciativa, valor: number) => void;
  onAjustarVitaisDoMonstro?: (
    entrada: EntradaDeIniciativa,
    vitais: { pv_atual?: number; pm_atual?: number }
  ) => void;
}) {
  const ordem = ordenarEntradas(entradas);

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-ink" aria-live="polite">
          {resumoDaIniciativa(entradas, estado)}
        </p>
        {isMestre && ordem.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              onClick={onVoltarTurno}
              disabled={ocupado}
              aria-label="Voltar um turno"
              className="rounded-lg border border-line p-1.5 text-inkSoft transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              onClick={onPassarTurno}
              disabled={ocupado}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              Passar turno
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {ordem.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line p-4 text-sm text-inkSoft">
          {isMestre
            ? "Monte a ordem: traga os jogadores da mesa e acrescente os monstros."
            : "O mestre ainda não montou a ordem de turno."}
        </p>
      ) : (
        <ol className="flex flex-col gap-1.5">
          {ordem.map((e) => {
            const daVez = e.id === estado?.turno_de;
            const meu = !!meuUserId && e.user_id === meuUserId;
            return (
              <li
                key={e.id}
                aria-current={daVez ? "step" : undefined}
                className={`flex flex-col gap-1.5 rounded-lg border px-3 py-2 transition-colors ${
                  daVez ? "border-brand bg-brand/5" : "border-line bg-surface"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-9 shrink-0 items-center justify-center rounded-md text-sm font-semibold ${
                      daVez ? "bg-brand text-white" : "bg-surface2 text-inkSoft"
                    }`}
                  >
                    {e.valor}
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium text-ink">{e.nome}</span>
                    {meu && <span className="ml-1.5 text-xs text-inkSoft">(você)</span>}
                    {/* A conta à vista é o que faz a rolagem do jogador valer:
                        a mesa inteira confere o dado e o bônus da ficha. */}
                    {detalheDaRolagem(e) ? (
                      <span className="ml-1.5 text-xs text-inkSoft">· {detalheDaRolagem(e)}</span>
                    ) : (
                      !e.character_id &&
                      !e.user_id &&
                      !ehMonstroComStatus(e) && (
                        <span className="ml-1.5 text-xs text-inkSoft">· do mestre</span>
                      )
                    )}
                  </span>
                  {daVez && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-brand">
                      <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                      joga agora
                    </span>
                  )}
                  {isMestre && (
                    <>
                      <input
                        type="number"
                        defaultValue={e.valor}
                        onBlur={(ev) => {
                          const valor = Number(ev.target.value);
                          if (Number.isInteger(valor) && valor !== e.valor) onEditarValor?.(e, valor);
                        }}
                        aria-label={`Iniciativa de ${e.nome}`}
                        className="w-16 rounded-lg border border-line bg-canvas px-2 py-1 text-sm text-ink focus:border-brand/50 focus:outline-none"
                      />
                      <button
                        onClick={() => onRemover?.(e)}
                        disabled={ocupado}
                        aria-label={`Tirar ${e.nome} da ordem`}
                        className="rounded p-1 text-inkSoft transition-colors hover:text-alert2 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
                {ehMonstroComStatus(e) && (
                  <StatusDoMonstro
                    entrada={e}
                    isMestre={isMestre}
                    ocupado={ocupado}
                    onAjustarVitaisDoMonstro={onAjustarVitaisDoMonstro}
                  />
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
