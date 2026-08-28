"use client";

// Iniciativa — ordem de turno compartilhada.
// O mestre monta e conduz; todo mundo da mesa vê ao vivo. Fica sob o layout de
// /mesas/[id], então acompanhar o combate não derruba a presença de ninguém.

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useMesaSala } from "@/components/mesa/MesaSalaProvider";
import { IniciativaLista } from "@/components/mesa/IniciativaLista";
import {
  addEntradaDeIniciativa,
  getIniciativa,
  limparIniciativa,
  listEntradasDeIniciativa,
  removeEntradaDeIniciativa,
  salvarEstadoDaIniciativa,
  updateEntradaDeIniciativa,
} from "@/lib/mesa/api";
import {
  proximoTurno,
  turnoAnterior,
  type EntradaDeIniciativa,
  validarEntrada,
  type EstadoDaIniciativa,
} from "@/lib/mesa/iniciativa";
import { TABELAS_DA_INICIATIVA, useMesaAoVivo } from "@/hooks/useMesaAoVivo";
import { comLimiteDeTempo } from "@/lib/utils/comLimiteDeTempo";
import { rollFormula } from "@/lib/dice";

const campo =
  "rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-inkSoft focus:border-brand/50 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors";

export default function IniciativaDaMesaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { mesaId, roster, meuUserId, isMestre } = useMesaSala();
  const pronta = mesaId === id;

  const [entradas, setEntradas] = useState<EntradaDeIniciativa[]>([]);
  const [estado, setEstado] = useState<EstadoDaIniciativa | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroAoCarregar, setErroAoCarregar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState("");

  const carregar = useCallback(() => {
    if (!pronta) return;
    setErroAoCarregar(false);
    comLimiteDeTempo(
      Promise.all([listEntradasDeIniciativa(id), getIniciativa(id)]),
      10_000
    )
      .then(([lista, st]) => {
        setEntradas(lista);
        setEstado(st);
      })
      .catch(() => setErroAoCarregar(true))
      .finally(() => setCarregando(false));
  }, [id, pronta]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Ordem de turno só serve se todos veem a mesma — e na hora.
  useMesaAoVivo(pronta ? id : null, TABELAS_DA_INICIATIVA, carregar, "iniciativa");

  async function acao<T>(fn: () => Promise<T>, depois?: (r: T) => void) {
    setErro(null);
    setOcupado(true);
    try {
      const r = await fn();
      depois?.(r);
    } catch (e) {
      setErro((e as Error).message);
      carregar();
    } finally {
      setOcupado(false);
    }
  }

  async function adicionar(e: React.FormEvent) {
    e.preventDefault();
    const entrada = validarEntrada({ nome, valor: Number(valor) });
    if (!entrada) {
      return setErro("Nome de 1 a 60 caracteres e iniciativa inteira entre -20 e 100.");
    }
    await acao(
      () => addEntradaDeIniciativa(id, entrada),
      (nova) => {
        setEntradas((atuais) => [...atuais, nova]);
        setNome("");
        setValor("");
      }
    );
  }

  /** Traz quem ainda não está na ordem, com o d20 já rolado pra agilizar. */
  async function trazerJogadores() {
    const faltando = roster.filter(
      (r) =>
        r.role === "jogador" &&
        r.character_id &&
        !entradas.some((e) => e.character_id === r.character_id)
    );
    if (faltando.length === 0) return setErro("Todos os jogadores com personagem já estão na ordem.");
    await acao(
      async () => {
        const novas: EntradaDeIniciativa[] = [];
        for (const r of faltando) {
          novas.push(
            await addEntradaDeIniciativa(id, {
              nome: r.character_name ?? r.display_name,
              valor: rollFormula("1d20").total,
              character_id: r.character_id,
              user_id: r.user_id,
            })
          );
        }
        return novas;
      },
      (novas) => setEntradas((atuais) => [...atuais, ...novas])
    );
  }

  function mover(calcular: typeof proximoTurno) {
    const proximo = calcular(entradas, { rodada: estado?.rodada ?? 1, turno_de: estado?.turno_de ?? null });
    return acao(
      () => salvarEstadoDaIniciativa(id, { rodada: proximo.rodada, turno_de: proximo.turnoDe }),
      () =>
        setEstado((atual) => ({
          mesa_id: id,
          rodada: proximo.rodada,
          turno_de: proximo.turnoDe,
          atualizada_em: new Date().toISOString(),
          ...(atual ? {} : {}),
        }))
    );
  }

  return (
    <main className="mx-auto max-w-2xl p-8">
      <Link href={`/mesas/${id}`} className="text-sm font-medium text-brand hover:underline">
        ← Voltar pra sala
      </Link>
      <h1 className="mt-2 font-serif text-2xl font-bold text-ink">Iniciativa</h1>
      <p className="mb-6 mt-1 text-sm text-inkSoft">
        {isMestre
          ? "A ordem aparece na hora pra mesa inteira. Ela também decide quem leva o resto na divisão de tibares."
          : "A ordem do combate, ao vivo. Quem conduz é o mestre."}
      </p>

      {isMestre && (
        <div className="mb-6 flex flex-col gap-3">
          <form onSubmit={adicionar} noValidate className="flex flex-wrap gap-2">
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Nome (ex: Ogro, Capanga 2)"
              maxLength={60}
              aria-label="Nome na ordem de iniciativa"
              className={`${campo} min-w-0 flex-1`}
            />
            <input
              type="number"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder="d20"
              aria-label="Valor da iniciativa"
              className={`${campo} w-24`}
            />
            <button
              type="button"
              onClick={() => setValor(String(rollFormula("1d20").total))}
              className="rounded-lg border border-line px-3 py-2 text-sm text-inkSoft transition-colors hover:border-brand/40 hover:text-brand"
            >
              Rolar d20
            </button>
            <button
              type="submit"
              disabled={ocupado}
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              Adicionar
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={trazerJogadores}
              disabled={ocupado}
              className="rounded-lg border border-line px-3 py-1.5 text-sm text-inkSoft transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-50"
            >
              Trazer os jogadores (rolando d20)
            </button>
            {entradas.length > 0 && (
              <button
                onClick={() => {
                  if (!window.confirm("Encerrar o combate e limpar a ordem?")) return;
                  return acao(
                    () => limparIniciativa(id),
                    () => {
                      setEntradas([]);
                      setEstado(null);
                    }
                  );
                }}
                className="rounded-lg border border-line px-3 py-1.5 text-sm text-inkSoft transition-colors hover:border-alert2/40 hover:text-alert2 disabled:opacity-50"
              >
                Encerrar combate
              </button>
            )}
          </div>
        </div>
      )}

      {erro && (
        <p className="mb-4 rounded-lg border border-alert2/30 bg-alert2/10 px-3 py-2 text-sm text-alert2">
          {erro}
        </p>
      )}

      {carregando ? (
        <p className="text-sm text-inkSoft">Carregando…</p>
      ) : erroAoCarregar ? (
        <div className="rounded-lg border border-line bg-surface2 p-3 text-sm text-inkSoft">
          <p>Não deu pra carregar a ordem de turno.</p>
          <button onClick={carregar} className="mt-2 font-medium text-brand hover:underline">
            Tentar de novo
          </button>
        </div>
      ) : (
        <IniciativaLista
          entradas={entradas}
          estado={estado}
          isMestre={isMestre}
          meuUserId={meuUserId}
          ocupado={ocupado}
          onPassarTurno={() => mover(proximoTurno)}
          onVoltarTurno={() => mover(turnoAnterior)}
          onRemover={(entrada) =>
            acao(
              () => removeEntradaDeIniciativa(entrada.id),
              () => setEntradas((atuais) => atuais.filter((x) => x.id !== entrada.id))
            )
          }
          onEditarValor={(entrada, novoValor) =>
            acao(
              () => updateEntradaDeIniciativa(entrada.id, { valor: novoValor }),
              () =>
                setEntradas((atuais) =>
                  atuais.map((x) => (x.id === entrada.id ? { ...x, valor: novoValor } : x))
                )
            )
          }
        />
      )}
    </main>
  );
}
