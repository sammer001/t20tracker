"use client";

// ============================================================
// DOCK FLUTUANTE DE ROLAGEM — Ficha Final (gameplay, não a criação)
// ============================================================
// FAB vermelho (primário) expande em 3 atalhos: Ataque Físico (Luta/
// Pontaria), Grimório (magias conhecidas) e Perícias (tudo o mais —
// resistências, iniciativa, perícias gerais). Cada um abre um SelectionDrawer
// já existente no design system reaproveitando o motor de rolagem do
// SkillsRollPanel (filtrado por perícia) em vez de um sistema novo.
// history/pushRoll vêm de cima — o mesmo log da aba "Perícias" da ficha.

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Dices, Swords, WandSparkles, ListChecks, X } from "lucide-react";
import { SelectionDrawer } from "../ui/SelectionDrawer";
import { SkillsRollPanel, type RollEntry, type SituationalOption } from "./SkillsRollPanel";
import { SPELLS, SCHOOL_COLORS, type SpellDef } from "../../lib/constants/spells";
import type { DerivedCharacter } from "../../lib/engine/character";
import type { AttrKey } from "../../types/grants";

type DrawerId = "attack" | "spell" | "skills" | null;

const ATTACK_SKILLS = new Set(["Luta", "Pontaria"]);

export function FloatingRollDock({
  skillModifiers,
  situationalOptions,
  knownSpells,
  derived,
  sheetIsCaster,
  history,
  pushRoll,
}: {
  skillModifiers: Record<string, number>;
  situationalOptions: SituationalOption[];
  knownSpells: string[];
  derived: DerivedCharacter | null;
  sheetIsCaster: boolean;
  history: RollEntry[];
  pushRoll: (e: RollEntry) => void;
}) {
  const [open, setOpen] = useState(false);
  const [drawer, setDrawer] = useState<DrawerId>(null);
  const reduce = useReducedMotion();

  function openDrawer(id: DrawerId) {
    setDrawer(id);
    setOpen(false);
  }

  // Últimas 3 no dock — o log completo (5) continua na aba Perícias.
  const compactHistory = history.slice(0, 3);

  return (
    <>
      {/* Canto oposto ao FAB de "escolhas pendentes" (PendingChoicesDrawer,
          fixed bottom-4 right-4) — dois flutuantes independentes não devem
          disputar o mesmo canto. */}
      <div className="fixed bottom-6 left-6 z-40 flex flex-col items-start gap-3">
        <AnimatePresence>
          {open && (
            <>
              <DockButton
                label="Rolar ataque físico"
                Icon={Swords}
                bg="rgb(var(--accentBlue))"
                delay={0}
                onClick={() => openDrawer("attack")}
              />
              <DockButton
                label="Rolar magia do grimório"
                Icon={WandSparkles}
                bg="rgb(var(--pmInk))"
                delay={reduce ? 0 : 0.04}
                onClick={() => openDrawer("spell")}
              />
              <DockButton
                label="Rolar perícia"
                Icon={ListChecks}
                bg="rgb(var(--accentPurple))"
                delay={reduce ? 0 : 0.08}
                onClick={() => openDrawer("skills")}
              />
            </>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? "Fechar menu de rolagem" : "Abrir menu de rolagem"}
          aria-expanded={open}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-brand shadow-lg shadow-ink/20 transition-transform motion-safe:active:scale-90 hover:bg-brandDark"
        >
          <motion.span
            animate={{ rotate: open ? 135 : 0 }}
            transition={{ duration: reduce ? 0.1 : 0.2, ease: "easeOut" }}
            className="flex items-center justify-center"
          >
            {open ? (
              <X className="h-6 w-6 text-surface" strokeWidth={2} aria-hidden />
            ) : (
              <Dices className="h-6 w-6 text-surface" strokeWidth={1.75} aria-hidden />
            )}
          </motion.span>
        </button>
      </div>

      <SelectionDrawer open={drawer === "attack"} onClose={() => setDrawer(null)} title="Ataque Físico">
        <SkillsRollPanel
          skillModifiers={skillModifiers}
          situationalOptions={situationalOptions}
          history={compactHistory}
          pushRoll={pushRoll}
          filter={(name) => ATTACK_SKILLS.has(name)}
        />
      </SelectionDrawer>

      <SelectionDrawer open={drawer === "spell"} onClose={() => setDrawer(null)} title="Grimório">
        <SpellRollPicker
          knownSpells={knownSpells}
          derived={derived}
          sheetIsCaster={sheetIsCaster}
          history={compactHistory}
          pushRoll={pushRoll}
        />
      </SelectionDrawer>

      <SelectionDrawer open={drawer === "skills"} onClose={() => setDrawer(null)} title="Perícias">
        <SkillsRollPanel
          skillModifiers={skillModifiers}
          situationalOptions={situationalOptions}
          history={compactHistory}
          pushRoll={pushRoll}
          filter={(name) => !ATTACK_SKILLS.has(name)}
        />
      </SelectionDrawer>
    </>
  );
}

function DockButton({
  label,
  Icon,
  bg,
  delay,
  onClick,
}: {
  label: string;
  Icon: typeof Swords;
  bg: string;
  delay: number;
  onClick: () => void;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 8 }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 8 }}
      transition={{ duration: reduce ? 0.1 : 0.22, ease: "easeOut", delay }}
      style={{ backgroundColor: bg }}
      className="flex h-12 w-12 items-center justify-center rounded-full shadow-lg shadow-ink/15 transition-transform motion-safe:active:scale-90"
    >
      <Icon className="h-5 w-5 text-surface" strokeWidth={1.75} aria-hidden />
    </motion.button>
  );
}

// ─── Grimório: escolhe uma magia conhecida e rola 1d20 + chave ───────────
function spellKeyAttrFor(sp: SpellDef, derived: DerivedCharacter | null): AttrKey {
  const override = derived?.spellCastingAttr[sp.id];
  if (override) return override;
  const isDivine = !!derived?.hasDivineSpellcasting;
  const tradicao: "arcana" | "divina" = isDivine ? "divina" : "arcana";
  const trad = sp.tradition === "ambas" ? tradicao : sp.tradition;
  return derived ? derived.castingKeyAttr[trad] : isDivine ? "wis" : "int";
}

function fmtMod(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

function SpellRollPicker({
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

  function roll(sp: SpellDef) {
    const keyAttr = spellKeyAttrFor(sp, derived);
    const modifier = derived?.modifiers[keyAttr] ?? 0;
    const d20 = 1 + Math.floor(Math.random() * 20);
    const total = d20 + modifier;
    const nat = d20 === 20 ? "crit" : d20 === 1 ? "fail" : null;
    pushRoll({
      id: `${sp.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: sp.name,
      d20,
      modifier,
      situational: 0,
      total,
      nat,
    });
  }

  if (!sheetIsCaster) {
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
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 ${colors.card}`}
              >
                <div className="min-w-0">
                  <span className="text-[12px] font-serif font-semibold text-ink truncate">{sp.name}</span>
                  <span className="text-[9px] font-sans text-inkSoft ml-1.5">{sp.cost} PM</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold text-ink tabular-nums w-7 text-right">{fmtMod(mod)}</span>
                  <button
                    type="button"
                    onClick={() => roll(sp)}
                    aria-label={`Rolar ${sp.name}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-brand/40 bg-brand/5 font-sans text-[11px] font-semibold text-brand transition-colors hover:bg-brand hover:text-surface motion-safe:active:scale-95"
                  >
                    <Dices className="h-3 w-3" strokeWidth={2} aria-hidden />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Resultado + histórico compacto (reduzido do ResultCard/HistoryList
// do SkillsRollPanel — o Grimório não precisa da mesma densidade). ────────
function CompactResult({ latest, history }: { latest: RollEntry | null; history: RollEntry[] }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3">
      {!latest ? (
        <p className="text-inkSoft text-xs font-sans italic text-center">
          Role uma magia para ver o resultado aqui.
        </p>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-serif font-bold text-ink truncate">{latest.label}</span>
          <span
            className={`text-2xl font-bold font-serif tabular-nums ${
              latest.nat === "crit" ? "text-ok" : latest.nat === "fail" ? "text-alert2" : "text-brand"
            }`}
          >
            {latest.total}
          </span>
        </div>
      )}
      {history.length > 1 && (
        <ul className="mt-2 space-y-0.5 border-t border-line pt-2">
          {history.slice(1).map((h) => (
            <li key={h.id} className="flex items-center justify-between text-[10px] font-sans text-inkSoft">
              <span className="truncate">{h.label}</span>
              <span className="tabular-nums">{h.total}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
