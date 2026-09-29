"use client";

// Gaveta de magia: escolha da magia, aprimoramentos, CD e dano/cura.

import { Dices } from "lucide-react";
import { CompactResult } from "./DockParts";
import { SPELLS, SCHOOL_COLORS, type SpellDef } from "../../../lib/constants/spells";
import { formatModifier } from "../sheetFormat";
import { healModifiers, sumHealModifiers } from "../../../lib/engine/healing";
import { rollFormula, rollD20, scaleDiceByCircle } from "../../../lib/dice";
import { rollId, type RollEntry } from "../SkillsRollPanel";
import { type AttrKey } from "../../../types/grants";
import { type DerivedCharacter } from "../../../lib/engine/character";

// ─── Grimório: escolhe uma magia conhecida e rola 1d20 + chave ───────────
function spellKeyAttrFor(sp: SpellDef, derived: DerivedCharacter | null): AttrKey {
  const override = derived?.spellCastingAttr[sp.id];
  if (override) return override;
  const isDivine = !!derived?.hasDivineSpellcasting;
  const tradicao: "arcana" | "divina" = isDivine ? "divina" : "arcana";
  const trad = sp.tradition === "ambas" ? tradicao : sp.tradition;
  return derived ? derived.castingKeyAttr[trad] : isDivine ? "wis" : "int";
}

export function SpellRollPicker({
  knownSpells,
  derived,
  sheetIsCaster,
  history,
  pushRoll,
}: {
  knownSpells: string[];
  derived: DerivedCharacter | null;
  sheetIsCaster: boolean;
  history: RollEntry[];
  pushRoll: (e: RollEntry) => void;
}) {
  const spells = knownSpells
    .map((id) => SPELLS.find((s) => s.id === id))
    .filter((s): s is SpellDef => !!s)
    .sort((a, b) => a.circle - b.circle || a.name.localeCompare(b.name, "pt-BR"));

  // Dano com perCircle (Raio Arcano e futuras magias no mesmo padrão) escala
  // com o círculo máximo do conjurador, não com o círculo mínimo da magia —
  // "1d6, +1d6 a cada círculo acima do 1º" vira Nd6 pro conjurador de Nº
  // círculo. sp.circle é o piso (o círculo em que a magia é aprendida).
  function diceFor(sp: SpellDef): string {
    if (!sp.damage) return "";
    if (!sp.damage.perCircle) return sp.damage.dice;
    const passos = Math.max(0, (derived?.maxCircle ?? sp.circle) - Math.max(1, sp.circle));
    return scaleDiceByCircle(sp.damage.dice, sp.damage.perCircle, passos);
  }

  // Mesmo destino do teste de conjuração: o campo de resultado lá em cima.
  function rollDamage(sp: SpellDef) {
    if (!sp.damage) return;
    const dice = diceFor(sp);
    const { rolls, flat, total } = rollFormula(dice);
    // Magia de cura soma os bonus de cura (Cura Gentil, Aura Restauradora);
    // magia de dano nao. Magia e sempre habilidade magica, entao magical=true.
    const mods =
      sp.damage.type === "cura"
        ? healModifiers(
            dice,
            derived?.modifiers ?? {},
            derived?.resolved.healBonuses ?? [],
            derived?.resolved.healPerDie ?? 0,
            true
          )
        : [];
    pushRoll({
      kind: "dano",
      id: rollId(sp.name),
      label: sp.name,
      dice,
      rolls,
      flat,
      mods,
      total: total + sumHealModifiers(mods),
      detail: sp.damage.type,
    });
  }

  function roll(sp: SpellDef) {
    const keyAttr = spellKeyAttrFor(sp, derived);
    const modifier = derived?.modifiers[keyAttr] ?? 0;
    const d20 = rollD20();
    const total = d20 + modifier;
    const nat = d20 === 20 ? "crit" : d20 === 1 ? "fail" : null;
    pushRoll({ kind: "d20", id: rollId(sp.name), label: sp.name, d20, modifier, situational: 0, total, nat });
  }

  // Classe que não conjura mas TEM magia (Orar do paladino, dom de devoção)
  // continua podendo rolar o que ganhou — o aviso só vale quando não há magia
  // nenhuma para lançar.
  if (!sheetIsCaster && spells.length === 0) {
    return <p className="text-[11px] font-sans text-inkSoft px-1">Esta classe não conjura magias.</p>;
  }

  return (
    <div className="space-y-4">
      <CompactResult latest={history[0] ?? null} history={history} />

      {spells.length === 0 ? (
        <p className="text-[11px] font-sans text-inkSoft px-1">Nenhuma magia conhecida ainda.</p>
      ) : (
        <div className="space-y-1.5">
          {spells.map((sp) => {
            const colors = SCHOOL_COLORS[sp.school];
            const keyAttr = spellKeyAttrFor(sp, derived);
            const mod = derived?.modifiers[keyAttr] ?? 0;
            return (
              <div
                key={sp.id}
                className={`rounded-lg border px-3 py-1.5 ${colors.card}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[12px] font-serif font-semibold text-ink truncate">{sp.name}</span>
                    <span className="text-[9px] font-sans text-inkSoft ml-1.5">{sp.cost} PM</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-ink tabular-nums w-7 text-right">{formatModifier(mod)}</span>
                    <button
                      type="button"
                      onClick={() => roll(sp)}
                      aria-label={`Rolar teste de ${sp.name}`}
                      title="Rolar 1d20 + atributo-chave"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-brand/40 bg-brand/5 font-sans text-[11px] font-semibold text-brand transition-colors hover:bg-brand hover:text-surface motion-safe:active:scale-95"
                    >
                      <Dices className="h-3 w-3" strokeWidth={2} aria-hidden />
                    </button>
                    {sp.damage && (
                      <button
                        type="button"
                        onClick={() => rollDamage(sp)}
                        aria-label={`Rolar ${sp.damage.type === "cura" ? "cura" : "dano"} de ${sp.name}`}
                        title={`Rolar ${diceFor(sp)} (${sp.damage.type})`}
                        className="inline-flex h-11 items-center justify-center rounded-md border border-pmInk/40 bg-pmInk/5 px-2 font-sans text-[10px] font-semibold text-pmInk transition-colors hover:bg-pmInk hover:text-surface motion-safe:active:scale-95"
                      >
                        {diceFor(sp)}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
