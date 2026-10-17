"use client";

// ============================================================
// CARTEIRA DE TIBARES — dinheiro do personagem (T$)
// ============================================================
// Dois usos, mesma fonte de verdade (store.tibares):
//
// • <StartingTibaresRoll/> — passo de criação: rola o dinheiro inicial de 1º
//   nível (T$ 4d6) e mostra os dados rolados.
// • <TibaresWallet/> — mochila da ficha: +/− para gastar e ganhar depois da
//   criação. Numa ficha JÁ SALVA a mudança é persistida sozinha (PATCH do
//   creationState, com debounce) — sem isso o botão só mexeria na store viva
//   e o saldo voltaria ao antigo no próximo carregamento da página. O PATCH
//   manda o creationState INTEIRO (o contrato da rota é substituir, não
//   mesclar), então ele carrega junto o que mais tiver mudado na store desde
//   o carregamento — equipar/desequipar, por exemplo, que hoje não tem
//   autosave próprio.

import { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useCharacterStore, selectCreationSource } from "../../store/character-store";
import { useSheetReadOnly } from "./sheetMode";
import { serializeCreationState } from "../../lib/character/creationState";
import {
  STARTING_TIBARES_FORMULA,
  TIBARES_POR_ESPACO,
  formatTibares,
  tibaresSpaces,
  type TibaresRoll,
} from "../../lib/character/tibares";
import { registrarFalha } from "../../lib/log";

// Passos dos botões: ±1 para trocados, ±10 para compras do dia a dia.
const STEPS = [10, 1] as const;

type SaveStatus = "idle" | "saving" | "saved" | "error";

// ─── Carteira (mochila da ficha) ──────────────────────────────
export function TibaresWallet({ className }: { className?: string }) {
  const tibares = useCharacterStore((s) => s.tibares);
  const setTibares = useCharacterStore((s) => s.setTibares);
  const adjustTibares = useCharacterStore((s) => s.adjustTibares);
  const status = usePersistTibares(tibares);
  // Mestre consultando ficha alheia: a carteira vira só leitura (ver sheetMode).
  const readOnly = useSheetReadOnly();

  // Rascunho do input: enquanto o campo está focado, o texto é do usuário
  // (permite apagar tudo pra digitar outro número sem virar 0 na hora).
  const [draft, setDraft] = useState<string | null>(null);
  const espacos = tibaresSpaces(tibares);

  function commitDraft() {
    if (!readOnly && draft !== null) setTibares(Number(draft.replace(/\D/g, "")) || 0);
    setDraft(null);
  }

  return (
    <div className={`rounded-lg border border-line bg-canvas px-3 py-2 ${className ?? ""}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">
          Tibares
        </span>
        <span className="text-[9px] font-sans text-inkSoft">
          {espacos > 0
            ? `${espacos} espaço${espacos !== 1 ? "s" : ""} de carga`
            : `1 espaço a cada ${formatTibares(TIBARES_POR_ESPACO)} T$`}
        </span>
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {STEPS.map((step) => (
            <StepButton
              key={`menos-${step}`}
              label={`−${step}`}
              title={`Gastar T$ ${step}`}
              disabled={readOnly || tibares === 0}
              onClick={() => adjustTibares(-step)}
              icon={<Minus className="w-3 h-3" strokeWidth={2.5} aria-hidden />}
              step={step}
            />
          ))}
        </div>

        <label className="flex items-baseline gap-1 min-w-0">
          <span className="text-[11px] font-sans text-inkSoft">T$</span>
          <input
            type="text"
            inputMode="numeric"
            aria-label="Tibares"
            value={draft ?? formatTibares(tibares)}
            readOnly={readOnly}
            onFocus={() => { if (!readOnly) setDraft(String(tibares)); }}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") setDraft(null);
            }}
            className="w-24 bg-transparent text-center font-serif font-bold text-ink tabular-nums
                       border-b border-line focus:border-brand focus:outline-none"
          />
        </label>

        <div className="flex items-center gap-1">
          {[...STEPS].reverse().map((step) => (
            <StepButton
              key={`mais-${step}`}
              label={`+${step}`}
              title={`Receber T$ ${step}`}
              disabled={readOnly}
              onClick={() => adjustTibares(step)}
              icon={<Plus className="w-3 h-3" strokeWidth={2.5} aria-hidden />}
              step={step}
            />
          ))}
        </div>
      </div>

      {status !== "idle" && (
        <p
          className={`mt-1 text-[9px] font-sans text-right ${
            status === "error" ? "text-alert2" : "text-inkSoft"
          }`}
        >
          {status === "saving" ? "salvando…" : status === "saved" ? "salvo ✓" : "não foi possível salvar"}
        </p>
      )}
    </div>
  );
}

function StepButton({
  label,
  title,
  icon,
  step,
  disabled,
  onClick,
}: {
  label: string;
  title: string;
  icon: React.ReactNode;
  step: number;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex items-center gap-0.5 rounded-md border border-line bg-surface px-1.5 py-1
                 text-[10px] font-sans font-semibold text-inkSoft tabular-nums
                 transition-colors hover:border-brand/50 hover:text-brand
                 disabled:opacity-40 disabled:hover:border-line disabled:hover:text-inkSoft"
    >
      {icon}
      {step}
      <span className="sr-only">{label}</span>
    </button>
  );
}

// ─── Persistência automática (só em ficha já salva) ───────────
// Debounce: segurar o +1 dispara uma sequência de mudanças; sem isso seria um
// PATCH por clique. O ref guarda o último valor gravado para não mandar nada
// na hidratação nem repetir a gravação do mesmo saldo.
function usePersistTibares(tibares: number): SaveStatus {
  const isPersisted = useCharacterStore((s) => s.isPersisted);
  const characterId = useCharacterStore((s) => s.character?.id ?? null);
  // O status pertence a UM personagem: trocar de ficha volta a "idle" sem
  // precisar de efeito — o status gravado para outra ficha simplesmente não
  // vale para esta.
  const [salvo, setSalvo] = useState<{ de: string | null; status: SaveStatus }>({ de: characterId, status: "idle" });
  const status: SaveStatus = salvo.de === characterId ? salvo.status : "idle";
  const setStatus = useCallback((s: SaveStatus) => setSalvo({ de: characterId, status: s }), [characterId]);
  const savedRef = useRef(tibares);

  // Trocar de personagem (ou hidratar outro) rebaseia o "último salvo".
  useEffect(() => {
    savedRef.current = useCharacterStore.getState().tibares;
  }, [characterId]);

  useEffect(() => {
    if (!isPersisted || !characterId) return;
    if (tibares === savedRef.current) return;

    let cancelado = false;
    const timer = setTimeout(async () => {
      setStatus("saving");
      const creationState = serializeCreationState(selectCreationSource(useCharacterStore.getState()));
      try {
        const res = await fetch(`/api/characters/${characterId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ creationState }),
        });
        if (cancelado) return;
        if (!res.ok) return setStatus("error");
        savedRef.current = creationState.tibares;
        setStatus("saved");
      } catch (e) {
        registrarFalha("ficha: salvar tibares", e);
        if (!cancelado) setStatus("error");
      }
    }, 700);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [tibares, isPersisted, characterId, setStatus]);

  return status;
}

// ─── Rolagem do dinheiro inicial (passo de criação) ───────────
export function StartingTibaresRoll() {
  const tibares = useCharacterStore((s) => s.tibares);
  const rollTibares = useCharacterStore((s) => s.rollTibares);
  const [roll, setRoll] = useState<TibaresRoll | null>(null);

  // Rola sozinho na primeira vez que o passo abre (personagem novo, bolsa
  // vazia): o jogador vê o resultado em vez de um zero que ele pode esquecer
  // de rolar. Voltar ao passo depois preserva o valor já rolado.
  //
  // Efeito de propósito: rolar MUDA a store (é um evento "o passo abriu"), e
  // isso não pode ir para o render nem para um inicializador de useState —
  // o StrictMode os executa duas vezes e rolaria duas vezes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (useCharacterStore.getState().tibares === 0) setRoll(rollTibares());
  }, [rollTibares]);

  return (
    <div>
      <label className="block text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
        Dinheiro inicial
      </label>
      <div className="flex items-center justify-between gap-3 bg-surface2 border border-line rounded-lg px-3 py-2.5">
        <div className="min-w-0">
          <p className="font-serif font-bold text-brand text-lg tabular-nums leading-none">
            T$ {formatTibares(tibares)}
          </p>
          <p className="text-[10px] font-sans text-inkSoft mt-1">
            {/* Só mostra os dados enquanto eles EXPLICAM o saldo exibido: se algo
                mexeu no valor por fora (voltar/refazer o passo), a linha volta a
                ser a legenda em vez de justificar um total que não é o dela. */}
            {roll && roll.total === tibares
              ? `${STARTING_TIBARES_FORMULA}: ${roll.rolls.join(" + ")}`
              : `Rolagem de ${STARTING_TIBARES_FORMULA} do 1º nível`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRoll(rollTibares())}
          className="shrink-0 rounded-lg border border-brand/60 px-3 py-1.5 text-[11px] font-sans font-semibold
                     text-brand transition-colors hover:bg-brand hover:text-insetInk"
        >
          Rolar {STARTING_TIBARES_FORMULA}
        </button>
      </div>
    </div>
  );
}
