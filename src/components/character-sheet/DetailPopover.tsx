"use client";

// ============================================================
// DetailPopover — gatilho ⓘ + hover/toque + a11y, genérico
// ============================================================
// Extraído de SpellDetailPopover/SkillDetailPopover (eram quase-idênticos).
// `children` = conteúdo visível do card (região de hover no desktop). O
// botão ⓘ é IRMÃO do conteúdo (nunca aninhado em outro <button>), então no
// toque "ver detalhe" e "selecionar" não colidem. Painel com largura
// clampada ao viewport (`w-[min(22rem,calc(100vw-2rem))]`) e ancorado à
// esquerda — nunca vaza pras laterais, mesmo em colunas de grid.

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export function useHoverCapable(): boolean {
  const [canHover, setCanHover] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setCanHover(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);
  return canHover;
}

export function DetailPopover({
  ariaLabel,
  panel,
  children,
  className,
  triggerClassName,
  panelClassName,
}: {
  /** Rótulo do gatilho ⓘ e do painel, ex.: "Ver detalhes da magia Bola de Fogo". */
  ariaLabel: string;
  /** Conteúdo completo exibido dentro do painel. */
  panel: React.ReactNode;
  /** Conteúdo visível do card (âncora de hover/posicionamento). */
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
        aria-label={ariaLabel}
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
            aria-label={ariaLabel}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(4px)" }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(4px)" }}
            transition={{ duration: reduce ? 0.12 : 0.2, ease: "easeOut" }}
            className={`absolute z-50 left-0 top-full pt-2 w-[min(22rem,calc(100vw-2rem))] ${
              panelClassName ?? ""
            }`}
          >
            <div className="rounded-lg border border-line bg-surface shadow-xl shadow-ink/10 max-h-[min(70vh,26rem)] overflow-y-auto">
              {panel}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
