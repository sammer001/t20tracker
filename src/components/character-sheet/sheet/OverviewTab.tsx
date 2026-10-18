"use client";

// Aba "Visão geral": atributos, combate e proficiências.

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { formatModifier } from "../sheetFormat";
import { ATTRIBUTE_LABELS, type AttributeKey } from "../../../types/index";
import { EditAttributesButton } from "../EditAttributesPanel";
import { ProficiencyList } from "../ProficiencyList";
import { SectionTitle } from "./SheetPrimitives";
import { type DerivedCharacter } from "../../../lib/engine/character";

// Em T20 o atributo É o modificador (escala 0, não a pontuação 10-base do
// D&D) — mesma convenção já usada no wizard (CharacterStatsDisplay). `base`
// é o modificador antes de bônus de raça/itens/grants; `final` já os inclui.
export function AttributeCard({
  label,
  base,
  final,
}: {
  label: string;
  base: number;
  final: number;
}) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const bonus = final - base;
  const hasBreakdown = bonus !== 0;

  return (
    <div
      className="relative bg-surface border border-line rounded-lg p-3 text-center cursor-pointer hover:border-brand/50 transition-colors"
      onClick={() => hasBreakdown && setShowBreakdown((prev) => !prev)}
      title={hasBreakdown ? "Clique para ver detalhamento" : undefined}
    >
      <div className="text-[10px] uppercase tracking-wider text-inkSoft font-sans mb-1">
        {label}
      </div>
      <div className={`text-2xl font-bold ${final >= 0 ? "text-ink" : "text-pv"}`}>
        {formatModifier(final)}
      </div>

      {/* Anchored a card-height below (top-full), not a magic offset — never
          overlaps the next grid row, same pattern as DefenseInset's tooltip. */}
      <AnimatePresence>
        {showBreakdown && hasBreakdown && (
          <motion.div
            initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="absolute z-50 top-full left-1/2 -translate-x-1/2 mt-2 w-36 pointer-events-none
                       rounded-lg border border-line bg-surface shadow-xl shadow-ink/10 p-2.5"
          >
            <span
              aria-hidden
              className="absolute bottom-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-b-surface"
            />
            <div className="space-y-0.5 text-[10px] font-sans">
              <div className="flex items-center justify-between gap-3">
                <span className="text-inkSoft">Base</span>
                <span className="text-ink font-semibold tabular-nums">{formatModifier(base)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-inkSoft">Bônus</span>
                <span className="text-ok font-semibold tabular-nums">{formatModifier(bonus)}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Formata metros sem casa decimal inútil (9m, 7,5m — vírgula, como o livro).
function fmtMeters(value: number): string {
  return `${value.toFixed(1).replace(/\.0$/, "").replace(".", ",")}m`;
}

const MOVEMENT_LABEL: Record<string, string> = {
  fly: "voo",
  swim: "natação",
  climb: "escalada",
};

export function CombatStats({ derived }: { derived: DerivedCharacter | null }) {
  // O deslocamento vem do motor de grants (raça + poderes + origem − armadura
  // pesada/sobrecarga). `stats.speed` é o legado fixo em 9m — só sobra como
  // fallback enquanto o derivado não existe.
  // `stats.speed` era o legado fixo em 9m. O motor entrega o real (raça +
  // poderes + origem − armadura pesada/sobrecarga), e o padrão de 9m do livro
  // já vive nele como base por tamanho.
  const walk = derived?.displacement.walk ?? 9;
  const luta = derived?.skillModifiers["Luta"] ?? 0;
  const pontaria = derived?.skillModifiers["Pontaria"] ?? 0;
  const d = derived?.displacement;
  const parts: string[] = [];
  if (d) {
    if (d.bonus > 0) parts.push(`base ${fmtMeters(d.base)} +${fmtMeters(d.bonus)} de poderes`);
    if (d.penalty > 0) parts.push(`−${fmtMeters(d.penalty)} por armadura/carga`);
    for (const other of d.others) {
      parts.push(`${MOVEMENT_LABEL[other.mode] ?? other.mode} ${fmtMeters(other.value)}`);
    }
  }
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Deslocamento", value: fmtMeters(walk) },
          // Em T20 não existe "bônus de ataque": ataca-se com um TESTE de
          // perícia — Luta (corpo a corpo) ou Pontaria (à distância). O card
          // aqui mostrava `stats.attackBonus`, do motor legado, que é
          // `bônus de proficiência + atributo principal` — conceito de D&D 5e
          // que o livro de T20 não tem em lugar nenhum. Agora mostra os dois
          // modificadores que a pessoa de fato rola.
          { label: "Luta", value: formatModifier(luta) },
          { label: "Pontaria", value: formatModifier(pontaria) },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-surface border border-line rounded-lg p-2 text-center"
          >
            <div className="text-[10px] uppercase text-inkSoft font-sans">{stat.label}</div>
            <div className="text-lg font-bold text-brand">{stat.value}</div>
          </div>
        ))}
      </div>
      {parts.length > 0 && (
        <p className="text-[10px] font-sans text-inkSoft px-1">{parts.join(" · ")}</p>
      )}
    </div>
  );
}

export function OverviewTab({
  derived,
  readOnly,
  proficiencyIds,
}: {
  derived: DerivedCharacter;
  readOnly: boolean;
  proficiencyIds: string[];
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-6 gap-y-5">
      <div className="lg:col-span-2">
        {/* Título e "Editar atributos" na MESMA linha: o bloco de
            atributos passou a ocupar a largura toda, e o botão
            alinhado à direita sozinho ficava a mais de mil pixels
            do rótulo a que pertence. */}
        <div className="flex min-h-11 items-center justify-between gap-3 border-b border-line pb-1 mb-2">
          <h2 className="text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold">
            Atributos
          </h2>
          {!readOnly && <EditAttributesButton />}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {(Object.keys(ATTRIBUTE_LABELS) as AttributeKey[]).map((attr) => (
            <AttributeCard
              key={attr}
              label={ATTRIBUTE_LABELS[attr]}
              base={derived.baseAttributes[attr]}
              final={derived.finalAttributes[attr]}
            />
          ))}
        </div>
      </div>

      <div>
        <SectionTitle>Combate</SectionTitle>
        <CombatStats derived={derived} />
      </div>

      <div>
        <SectionTitle>Proficiências</SectionTitle>
        <ProficiencyList proficiencyIds={proficiencyIds} />
      </div>

    </div>
  );
}
