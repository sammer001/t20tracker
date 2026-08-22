"use client";

// ============================================================
// SkillDetailPopover — detalhe COMPLETO da perícia, mesmo padrão do grimório
// ============================================================
// Espelha SpellDetailPopover.tsx (ver aquele arquivo para o raciocínio de
// hover/toque/a11y — reutilizado aqui via useHoverCapable, não duplicado).

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ATTR_FULL, skillFull, type SkillDef } from "../../lib/constants/skills";
import { useHoverCapable } from "./SpellDetailPopover";

function MechRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-[9px] uppercase tracking-wider text-inkSoft font-sans pt-px">
        {label}
      </dt>
      <dd className="text-[11px] font-sans leading-snug text-ink">{children}</dd>
    </>
  );
}

// ─── Conteúdo puro do detalhe (sem gatilho/posicionamento) ────
export function SkillDetailContent({ skill }: { skill: SkillDef }) {
  const full = skillFull(skill);

  return (
    <div className="text-left">
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b bg-surface2 border-line">
        <span className="text-sm font-serif font-bold leading-tight">{skill.name}</span>
        <span className="text-[9px] font-sans font-semibold uppercase tracking-wider shrink-0 text-inkSoft">
          {ATTR_FULL[skill.attr]}
        </span>
      </div>

      <div className="px-3 py-2.5 space-y-2.5">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 items-baseline">
          <MechRow label="Atributo">{ATTR_FULL[skill.attr]}</MechRow>
          <MechRow label="Treinamento">
            {skill.untrained ? "Livre (usável sem treinamento)" : "Exige treinamento"}
          </MechRow>
        </dl>

        {full && (
          <div className="pt-2 border-t border-line/60">
            <p className="text-[11px] font-sans text-ink leading-relaxed whitespace-pre-line">
              {full}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Popover com gatilho ⓘ + hover + a11y ─────────────────────
export function SkillDetailPopover({
  skill,
  children,
  className,
  triggerClassName,
  panelClassName,
}: {
  skill: SkillDef;
  children: React.ReactNode;
  className?: string;
  triggerClassName?: string;
  panelClassName?: string;
}) {
  const canHover = useHoverCapable();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className={`relative ${open ? "z-30" : ""} ${className ?? ""}`}
      onMouseEnter={() => canHover && setOpen(true)}
      onMouseLeave={() => canHover && setOpen(false)}
    >
      {children}

      <button
        ref={triggerRef}
        type="button"
        aria-label={`Ver detalhes da perícia ${skill.name}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        onFocus={() => canHover && setOpen(true)}
        onBlur={() => canHover && setOpen(false)}
        className={`absolute z-10 inline-flex items-center justify-center w-6 h-6 rounded-full border border-pmInk/50 bg-surface/90 text-pmInk shadow-sm transition-colors hover:bg-pm/15 hover:border-pmInk focus:outline-none focus-visible:ring-2 focus-visible:ring-pmInk ${
          triggerClassName ?? "top-2 right-2"
        }`}
      >
        <span aria-hidden className="text-[12px] font-serif font-bold leading-none">
          i
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="group"
            aria-label={`Detalhes de ${skill.name}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(4px)" }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(4px)" }}
            transition={{ duration: reduce ? 0.12 : 0.2, ease: "easeOut" }}
            className={`absolute z-50 left-0 top-full pt-2 w-[min(22rem,calc(100vw-2rem))] ${
              panelClassName ?? ""
            }`}
          >
            <div className="rounded-lg border border-line bg-surface shadow-xl shadow-ink/10 max-h-[min(70vh,26rem)] overflow-y-auto">
              <SkillDetailContent skill={skill} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
