"use client";

// Card de votação need/greed de UM item. Apresentacional: recebe disputa,
// votos e callbacks — quem fala com o banco é a página.
//
// O d100 não é rolado aqui: vem do servidor junto do voto (ver
// votar_na_disputa). Esta tela só mostra o que saiu.

import { useEffect, useRef, useState } from "react";
import {
  EXPLICACAO_ESCOLHA,
  ROTULO_ESCOLHA,
  descreverDesfecho,
  faltamVotar,
  podeEncerrar,
  resolverDisputa,
  rolagemValida,
  segundosRestantes,
  type Disputa,
  type EscolhaNeedGreed,
  type VotoDaDisputa,
} from "@/lib/mesa/needGreed";

const ESCOLHAS: EscolhaNeedGreed[] = ["need", "greed", "pass"];

const CORES: Record<EscolhaNeedGreed, string> = {
  need: "border-brand/40 bg-brand/5 text-brand hover:bg-brand/10",
  greed: "border-accentGold/50 bg-accentGold/10 text-ink hover:bg-accentGold/20",
  pass: "border-line text-inkSoft hover:border-inkSoft/40",
};

/** Relógio de segundo em segundo — só enquanto há prazo correndo. */
function useSegundoAtual(ativo: boolean): number {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    if (!ativo) return;
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [ativo]);
  return agora;
}

export function DisputaPanel({
  disputa,
  votos,
  elegiveis,
  meuUserId,
  isMestre,
  nomePorUsuario,
  ocupado = false,
  onVotar,
  onEncerrar,
  onCancelar,
}: {
  disputa: Disputa;
  votos: VotoDaDisputa[];
  /** Jogadores com personagem na mesa — quem tem direito a voto. */
  elegiveis: { userId: string; nome: string }[];
  meuUserId: string | null;
  isMestre: boolean;
  nomePorUsuario: (userId: string) => string;
  ocupado?: boolean;
  onVotar: (escolha: EscolhaNeedGreed) => void;
  onEncerrar: () => void;
  onCancelar: () => void;
}) {
  const aberta = disputa.status === "aberta";
  const agora = useSegundoAtual(aberta && disputa.prazo !== null);
  const restam = segundosRestantes(disputa, agora);
  const meuVoto = votos.find((v) => v.user_id === meuUserId) ?? null;
  const pendentes = faltamVotar(elegiveis, votos);
  const parcial = resolverDisputa(votos);

  // Prazo estourado: o primeiro cliente que percebe fecha a votação. A função
  // reconfere a condição no banco e é idempotente, então a corrida entre vários
  // navegadores fazendo isso ao mesmo tempo é inofensiva.
  //
  // A trava é ref, não estado: só serve para não pedir duas vezes, e nada na
  // tela depende dela — como estado, custava um render à toa.
  const pediuEncerrar = useRef(false);
  useEffect(() => {
    if (!aberta || restam === null || restam > 0 || pediuEncerrar.current) return;
    pediuEncerrar.current = true;
    onEncerrar();
  }, [aberta, restam, onEncerrar]);

  return (
    <div className="rounded-lg border border-brand/30 bg-brand/5 p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-ink">
          {aberta ? "Em disputa" : "Disputa encerrada"}
        </p>
        {aberta && (
          <p className="text-sm text-inkSoft" aria-live="polite">
            {restam === null
              ? "sem timer — encerra quando todos votarem"
              : `${restam}s pra votar`}
          </p>
        )}
      </div>

      {aberta ? (
        <>
          {meuVoto ? (
            <p className="mt-2 text-sm text-ink">
              Você votou <strong>{ROTULO_ESCOLHA[meuVoto.escolha]}</strong>
              {rolagemValida(meuVoto) !== null && ` — rolou ${rolagemValida(meuVoto)}`}.
            </p>
          ) : elegiveis.some((e) => e.userId === meuUserId) ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {ESCOLHAS.map((escolha) => (
                <button
                  key={escolha}
                  onClick={() => onVotar(escolha)}
                  disabled={ocupado}
                  title={EXPLICACAO_ESCOLHA[escolha]}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 ${CORES[escolha]}`}
                >
                  {ROTULO_ESCOLHA[escolha]}
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-inkSoft">
              {isMestre
                ? "Você conduz a mesa — a disputa é entre os jogadores."
                : "Você está na mesa sem personagem, então não entra na disputa."}
            </p>
          )}

          <p className="mt-2 text-xs text-inkSoft">
            {votos.length} de {elegiveis.length} votaram
            {pendentes.length > 0 &&
              ` · faltam ${pendentes.map((p) => p.nome).join(", ")} (silêncio conta como passe)`}
          </p>
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-ink">
            {descreverDesfecho(
              disputa,
              disputa.vencedor_user_id ? nomePorUsuario(disputa.vencedor_user_id) : null
            )}
          </p>
          {votos.length > 0 && (
            <ul className="mt-2 flex flex-col gap-0.5 text-xs text-inkSoft">
              {votos.map((v) => (
                <li key={v.id}>
                  {nomePorUsuario(v.user_id)}: {ROTULO_ESCOLHA[v.escolha]}
                  {v.rolagem !== null && ` — d100 ${v.rolagem}`}
                  {v.desempate !== null && ` · desempate ${v.desempate}`}
                  {disputa.vencedor_user_id === v.user_id && " · levou"}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {aberta && parcial.empatados.length > 1 && (
        <p className="mt-2 text-xs text-inkSoft">
          Empate no topo entre {parcial.empatados.map((v) => nomePorUsuario(v.user_id)).join(" e ")} —
          quem levar vai sair de uma nova rolagem só entre eles.
        </p>
      )}

      {isMestre && aberta && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={onEncerrar}
            disabled={ocupado || !podeEncerrar(disputa, elegiveis.length, votos.length, true, agora)}
            className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            Encerrar e entregar
          </button>
          <button
            onClick={onCancelar}
            disabled={ocupado}
            className="rounded-lg border border-line px-3 py-1.5 text-sm text-inkSoft transition-colors hover:border-alert2/40 hover:text-alert2 disabled:opacity-50"
          >
            Cancelar disputa
          </button>
        </div>
      )}
    </div>
  );
}
