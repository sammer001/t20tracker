"use client";

import { Lock } from "lucide-react";
import { useDerivedCharacter } from "../../hooks/useDerivedCharacter";
import { useCharacterStore } from "../../store/character-store";
import type { AttributeKey } from "../../types";

// ─── Mapeamento de atributos ──────────────────────────────────
const ATTRS: { key: AttributeKey; abbr: string }[] = [
  { key: "str", abbr: "FOR" },
  { key: "dex", abbr: "DES" },
  { key: "con", abbr: "CON" },
  { key: "int", abbr: "INT" },
  { key: "wis", abbr: "SAB" },
  { key: "cha", abbr: "CAR" },
];

function t20Num(n: number): string {
  return `${n}`;
}
function bonus(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

// ─── Componente principal ─────────────────────────────────────
export function CharacterStatsDisplay() {
  // Vinha do motor legado (useCharacterStats), que calculava PV por média de
  // dado de vida e Defesa sem grants — regra de D&D 5e. Este passo do wizard
  // roda DEPOIS de raça e classe (ver CharacterWizard), então a ficha já foi
  // materializada e o motor de verdade está disponível aqui.
  const derived = useDerivedCharacter();
  const character = useCharacterStore((s) => s.character);
  const flexibleRacialBonuses = useCharacterStore((s) => s.flexibleRacialBonuses);
  const toggleFlexibleBonus = useCharacterStore((s) => s.toggleFlexibleBonus);
  const devotion = useCharacterStore((s) => s.devotion);
  const violateObligation = useCharacterStore((s) => s.violateObligation);
  const recoverObligation = useCharacterStore((s) => s.recoverObligation);

  if (!derived || !character) return null;

  const pmBlocked = !!devotion?.pmBlocked;

  const race = character.race;
  const hasFlexible = race.flexibleAttrCount > 0;
  const selectedCount = flexibleRacialBonuses.length;
  const limit = race.flexibleAttrCount;

  return (
    <div className="space-y-4">
      {/* ── Seletor de bônus flexíveis (Humano / Lefou) ── */}
      {hasFlexible && (
        <div className="bg-surface border border-line rounded-xl p-4">
          <h3 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold border-b border-line pb-1.5 mb-3">
            Bônus Racial — {race.name}
          </h3>
          <p className="text-[9px] text-inkSoft font-sans mb-3">
            Escolha{" "}
            <span className="text-brand font-semibold">{limit}</span>{" "}
            atributo{limit !== 1 ? "s" : ""} para receber{" "}
            <span className="text-brand font-semibold">+1</span>
            {race.restrictedAttrs.length > 0 && (
              <span className="text-pv">
                {" "}(exceto{" "}
                {race.restrictedAttrs
                  .map((a) => ATTRS.find((x) => x.key === a)?.abbr ?? a)
                  .join(", ")}
                )
              </span>
            )}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {ATTRS.map(({ key, abbr }) => {
              const isSelected = flexibleRacialBonuses.includes(key);
              const isRestricted = race.restrictedAttrs.includes(key);
              const isMaxed = !isSelected && selectedCount >= limit;
              const isDisabled = isRestricted || isMaxed;

              return (
                <button
                  key={key}
                  onClick={() => !isDisabled && toggleFlexibleBonus(key)}
                  disabled={isDisabled}
                  className={`rounded-lg p-2 text-center border transition-all text-[10px] font-sans font-semibold uppercase tracking-wider
                    ${isSelected
                      ? "bg-brand border-brand text-insetInk"
                      : isRestricted
                      ? "bg-canvas border-line text-inkSoft cursor-not-allowed line-through"
                      : isMaxed
                      ? "bg-canvas border-line text-inkSoft cursor-not-allowed opacity-40"
                      : "bg-canvas border-line text-inkSoft hover:border-brand hover:text-brand cursor-pointer"
                    }`}
                >
                  {abbr}
                  {isSelected && <span className="ml-1">+1</span>}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between text-[9px] font-sans text-inkSoft">
            <span>Selecionados</span>
            <span className={selectedCount === limit ? "text-ok" : "text-brand"}>
              {selectedCount} / {limit}
            </span>
          </div>
        </div>
      )}

      {/* ── Atributos Finais ── */}
      <div className="bg-surface border border-line rounded-xl p-4">
        <h3 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold border-b border-line pb-1.5 mb-3">
          Atributos Finais
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {ATTRS.map(({ key, abbr }) => {
            // O motor separa base (só a pontuação rolada) de final (com raça e
            // todo grant de atributo); o bônus exibido é a diferença entre os
            // dois, em vez de uma terceira contagem própria como era antes.
            const base  = derived.baseAttributes[key];
            const final = derived.finalAttributes[key];
            const rb    = final - base;

            return (
              <div
                key={key}
                className="bg-canvas border border-line rounded-lg p-2 text-center"
              >
                <div className="text-[10px] uppercase tracking-wider text-inkSoft font-sans mb-1">
                  {abbr}
                </div>

                <div
                  className={`text-xl font-bold font-serif ${
                    final > 0
                      ? "text-ink"
                      : final < 0
                      ? "text-pv"
                      : "text-inkSoft"
                  }`}
                >
                  {t20Num(final)}
                </div>

                {rb !== 0 && (
                  <div className="text-[9px] text-inkSoft font-sans mt-0.5 leading-tight">
                    {t20Num(base)}{" "}
                    <span className="text-brand">{bonus(rb)}</span>
                    {" raça"}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Estatísticas Secundárias ── */}
      <div className="bg-surface border border-line rounded-xl p-4">
        <h3 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold border-b border-line pb-1.5 mb-3">
          Estatísticas
        </h3>
        <div className="grid grid-cols-3 gap-3">
          <StatCard
            label="PV"
            value={derived.maxPv}
            sub={`classe + ${bonus(derived.modifiers.con)} CON por nível`}
            color="text-ok"
            borderColor="border-line"
          />
          <StatCard
            label="PM"
            value={pmBlocked ? 0 : derived.maxPm}
            sub={pmBlocked ? "obrigação violada" : "pontos de mana"}
            color="text-pmInk"
            borderColor="border-line"
            blocked={pmBlocked}
            title={
              pmBlocked
                ? "PM bloqueado: você violou uma obrigação da sua divindade. Recupera a partir do próximo dia."
                : undefined
            }
          />
          <StatCard
            label="Defesa"
            value={derived.defense}
            sub={`10 + ${bonus(derived.modifiers.dex)} DES`}
            color="text-brand"
            borderColor="border-line"
          />
        </div>

        {/* Controle de obrigação (play-state) — só para devotos. */}
        {devotion && (
          <div className="mt-3">
            {pmBlocked ? (
              <button
                onClick={recoverObligation}
                className="w-full text-[10px] font-sans text-ok border border-line bg-surface2 rounded-lg py-1.5 transition-colors hover:bg-surface2"
              >
                ✦ Recuperar (próximo dia) — desbloquear PM
              </button>
            ) : (
              <button
                onClick={violateObligation}
                className="w-full text-[10px] font-sans text-inkSoft border border-line bg-canvas rounded-lg py-1.5 transition-colors hover:bg-surface2 hover:text-pv"
              >
                ⚠ Violar obrigação (zera o PM atual)
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Card de estatística secundária ──────────────────────────
function StatCard({
  label,
  value,
  sub,
  color,
  borderColor,
  blocked,
  title,
}: {
  label: string;
  value: number;
  sub: string;
  color: string;
  borderColor: string;
  blocked?: boolean;
  title?: string;
}) {
  return (
    <div
      title={title}
      className={`border rounded-lg p-3 text-center relative transition-colors ${
        blocked
          ? "bg-canvas border-line grayscale opacity-60 cursor-help"
          : `bg-canvas ${borderColor}`
      }`}
    >
      <div className="text-[10px] uppercase tracking-wider text-inkSoft font-sans mb-1">
        {label}
        {blocked && <Lock className="inline w-3 h-3 ml-1 text-pv" aria-hidden />}
      </div>
      <div className={`text-2xl font-bold font-serif ${blocked ? "text-inkSoft" : color}`}>
        {value}
      </div>
      <div
        className={`text-[9px] font-sans mt-1 leading-tight ${
          blocked ? "text-pv" : "text-inkSoft"
        }`}
      >
        {sub}
      </div>
    </div>
  );
}
