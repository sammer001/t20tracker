"use client";

// Faixa de vitais grudada no topo: PV, PM e Defesa, com dano/cura e gasto de PM.

import { AnimatePresence, motion } from "framer-motion";
import { Shield, Lock } from "lucide-react";
import { useState } from "react";
import { type DerivedCharacter } from "../../../lib/engine/character";
import { useCharacterStore } from "../../../store/character-store";
import { useSheetReadOnly } from "../sheetMode";

// ─── Faixa de vitais (PV + PM sobre painel escuro embutido) ───
// O glow bioluminescente só "acende" sobre fundo escuro, então a faixa vive
// num inset escuro DENTRO da ficha clara — o ciano pulsa, o carmesim ganha
// corpo, e vira o ponto focal mesmo no tema claro. Tudo deriva do estado:
// maxPm vem do seletor (maxMana); currentPm é play-state (clamp via updatePm).
//
// Layout EM LINHA (rótulo · barra · valor · ±) em vez do empilhado antigo.
// A faixa agora é sticky: cada linha precisa caber em ~28px, senão o topo
// grudado comeria um quinto da tela do celular.
export function VitalsBar({
  currentHp,
  maxHp,
  maxPm,
  derived,
}: {
  currentHp: number;
  maxHp: number;
  maxPm: number;
  derived: DerivedCharacter | null;
}) {
  const updateHp = useCharacterStore((s) => s.updateHp);
  const updatePm = useCharacterStore((s) => s.updatePm);
  const currentPmRaw = useCharacterStore((s) => s.currentPm);
  const pmBlocked = useCharacterStore((s) => !!s.devotion?.pmBlocked);
  const readOnly = useSheetReadOnly();

  // currentPm: null = ainda não rastreado → cheio; obrigação violada → 0.
  const currentPm = pmBlocked ? 0 : currentPmRaw ?? maxPm;
  const hpPct = maxHp > 0 ? Math.max(0, Math.min(100, (currentHp / maxHp) * 100)) : 0;
  const pmPct = maxPm > 0 ? Math.max(0, Math.min(100, (currentPm / maxPm) * 100)) : 0;
  const hpLow = hpPct <= 25;

  return (
    <div className="rounded-xl border border-insetLine bg-inset px-3 py-2.5 shadow-inner shadow-black/40">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          {/* PV — carmesim (sangue), glow bem discreto p/ hierarquia */}
          <VitalRow
            label="Pontos de Vida"
            short="PV"
            current={currentHp}
            max={maxHp}
            pct={hpPct}
            fillClass={`bg-gradient-to-r ${hpLow ? "from-alert2 to-pv" : "from-pv to-brand"} pv-glow`}
            minusLabel="Dano"
            plusLabel="Cura"
            // maxHp aqui É o do motor (derived.maxPv) — o clamp da store usa
            // exatamente o teto que a barra mostra.
            onMinus={() => updateHp(currentHp - 1, maxHp)}
            onPlus={() => updateHp(currentHp + 1, maxHp)}
            disabled={readOnly}
          />

          {/* PM — ciano bioluminescente: gradiente + glow + pulso (motion-safe) */}
          <VitalRow
            label="Pontos de Mana"
            short="PM"
            current={currentPm}
            max={maxPm}
            pct={pmPct}
            blocked={pmBlocked}
            fillClass="bg-gradient-to-r from-pmDeep to-pm mana-glow motion-safe:animate-mana-pulse"
            minusLabel="Gastar"
            plusLabel="Recuperar"
            onMinus={() => updatePm(currentPm - 1, maxPm)}
            onPlus={() => updatePm(currentPm + 1, maxPm)}
            disabled={readOnly || pmBlocked || maxPm === 0}
          />
        </div>

        {/* Defesa — badge de aço (neutro), com composição no hover */}
        <DefenseInset derived={derived} />
      </div>

      {pmBlocked && (
        <p className="mt-1.5 text-[10px] font-sans text-pm/70 leading-tight">
          PM bloqueado — obrigação da divindade violada. Recupera no próximo dia.
        </p>
      )}
    </div>
  );
}

// Uma linha de vital: rótulo · barra · valor · − / +. O rótulo encurta para
// "PV"/"PM" no celular e os botões perdem o texto, mantendo o aria-label —
// é o que faz a linha caber em 28px numa tela de 390px.
function VitalRow({
  label,
  short,
  current,
  max,
  pct,
  fillClass,
  blocked,
  minusLabel,
  plusLabel,
  onMinus,
  onPlus,
  disabled,
}: {
  label: string;
  short: string;
  current: number;
  max: number;
  pct: number;
  fillClass: string;
  blocked?: boolean;
  minusLabel: string;
  plusLabel: string;
  onMinus: () => void;
  onPlus: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <span className="shrink-0 whitespace-nowrap text-[10px] uppercase tracking-widest text-insetSoft font-sans sm:w-[124px]">
        <span className="sm:hidden">{short}</span>
        <span className="hidden sm:inline">{label}</span>
        {blocked && <Lock className="ml-1 inline h-2.5 w-2.5" strokeWidth={2} aria-hidden />}
      </span>

      {/* Trilho SEM overflow-hidden: o glow (box-shadow) precisa transbordar.
          O fill é uma pílula arredondada sobre o trilho. */}
      <div className="relative h-2.5 min-w-0 flex-1 rounded-full bg-insetLine/70">
        <motion.div
          className={`absolute left-0 top-0 h-full rounded-full ${fillClass}`}
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>

      <span className="shrink-0 text-sm font-serif text-insetInk tabular-nums">
        {current} <span className="text-insetSoft">/ {max}</span>
      </span>

      <div className="flex shrink-0 gap-1.5">
        <VitalButton onClick={onMinus} label={minusLabel} sign="−" disabled={disabled} />
        <VitalButton onClick={onPlus} label={plusLabel} sign="+" disabled={disabled} />
      </div>
    </div>
  );
}

// Badge de Defesa em tom AÇO sobre o painel escuro — leitura neutra, distinta
// do carmesim (PV) e do ciano (PM). Lê o motor (defenseBreakdown).
export function DefenseInset({ derived }: { derived: DerivedCharacter | null }) {
  const [hover, setHover] = useState(false);
  if (!derived) return null;

  const value = derived.defense;
  const breakdown = derived.defenseBreakdown;
  // "Outros" era um número só: o jogador via "+5" e não sabia de onde. Agora
  // cada efeito entra com o nome da sua fonte — o poder, a raça, o item —,
  // porque todo modificador passou a carregar `source`. Os fixos (base, DES,
  // armadura) continuam vindo do defenseBreakdown; eles não são grants.
  const parts = [
    // Estes não são grants: saem da armadura equipada, do atributo, do tamanho.
    { label: "Base",     value: breakdown.base },
    { label: "Destreza", value: breakdown.dex },
    { label: "Armadura", value: breakdown.armor },
    { label: "Escudo",   value: breakdown.shield },
    { label: "Tamanho",  value: breakdown.size },
    ...derived.defenseParts.map((p) => ({
      // Mesmo tipo de bônus não acumula, então dizer QUAL tipo é explica ao
      // jogador por que o outro bônus de esquiva dele não está na lista.
      label: p.bonusType ? `${p.label} (${p.bonusType})` : p.label,
      value: p.value,
    })),
  ].filter((p) => p.value !== 0 || p.label === "Base");

  return (
    // Encolheu junto com a faixa: a Defesa acompanha a ALTURA das duas linhas
    // de vital em vez de ditar a altura do bloco, como fazia o badge de 36px.
    <div
      className="relative flex shrink-0 flex-col items-center justify-center self-stretch rounded-lg border border-insetLine bg-white/5 px-2.5 sm:px-3.5 py-1.5 cursor-help"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="text-[9px] uppercase tracking-widest text-insetSoft font-sans flex items-center gap-1 leading-none">
        <Shield className="h-3 w-3" strokeWidth={1.5} aria-hidden />
        <span className="hidden sm:inline">Defesa</span>
        <span className="sm:hidden">Def</span>
      </div>
      {/* Aço = insetInk (neutro claro), não carmesim/ciano. */}
      <div className="text-2xl sm:text-3xl font-bold font-serif text-insetInk leading-none mt-0.5 tabular-nums">
        {value}
      </div>
      {derived.armorPenalty > 0 && (
        <p className="text-[9px] font-sans text-alert1 text-center mt-0.5 leading-tight">
          armadura −{derived.armorPenalty}
          {!derived.armorProficient && (
            <span className="block text-alert2">não-proficiente: também ataque/Reflexos</span>
          )}
        </p>
      )}

      <AnimatePresence>
        {hover && (
          <motion.div
            initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="absolute z-50 top-full right-0 mt-2 w-56 pointer-events-none
                       rounded-lg border border-line bg-surface shadow-xl shadow-ink/10 p-3"
          >
            <span
              aria-hidden
              className="absolute bottom-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-b-surface"
            />
            <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-1.5">
              Composição
            </p>
            <div className="space-y-0.5">
              {parts.map((p, i) => (
                <div key={`${p.label}-${i}`} className="flex items-start justify-between text-[11px] font-sans gap-1">
                  {/* Nome de poder é longo e o tooltip não recebe ponteiro
                      (pointer-events-none), então `title` não apareceria:
                      melhor quebrar a linha do que truncar sem recurso. */}
                  <span className="text-inkSoft pr-2 leading-tight">{p.label}</span>
                  <span className={`shrink-0 ${p.value >= 0 ? "text-ink" : "text-pv"}`}>
                    {p.value >= 0 ? "+" : ""}{p.value}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between text-[11px] font-sans border-t border-line pt-1 mt-1">
                <span className="text-ink font-semibold">Total</span>
                <span className="text-ink font-bold">{value}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function VitalButton({
  onClick,
  label,
  sign,
  disabled,
}: {
  onClick: () => void;
  /** "Dano", "Cura"… — vira aria-label e some visualmente no celular. */
  label: string;
  sign: "−" | "+";
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={`${sign === "−" ? "Diminuir" : "Aumentar"}: ${label}`}
      className="inline-flex h-7 min-w-[28px] items-center justify-center gap-1 rounded-md border border-insetLine bg-white/5 px-1.5 sm:px-2 text-[11px] font-sans text-insetSoft transition-colors hover:bg-white/10 hover:text-insetInk disabled:opacity-40 disabled:cursor-not-allowed"
    >
      <span aria-hidden>{sign}</span>
      <span aria-hidden className="hidden sm:inline">{label}</span>
    </button>
  );
}
