"use client";

// ============================================================
// DetailPopover — gatilho ⓘ + hover/toque + a11y, genérico
// ============================================================
// Extraído de SpellDetailPopover/SkillDetailPopover (eram quase-idênticos).
// `children` = conteúdo visível do card (região de hover no desktop). O
// botão ⓘ é IRMÃO do conteúdo (nunca aninhado em outro <button>), então no
// toque "ver detalhe" e "selecionar" não colidem.
//
// DUAS APRESENTAÇÕES, decididas por `useHoverCapable`:
//
//   • Toque (sem hover) → FOLHA INFERIOR (bottom sheet) fixa ao viewport,
//     com backdrop e botão de fechar. A ancoragem antiga (`absolute left-0`)
//     media a partir da COLUNA do card, não da tela: num grid de 3 colunas
//     de ~110px, um painel de 22rem começava na 2ª/3ª coluna e vazava pela
//     direita — e, sendo z-50, ainda cobria o botão primário do rodapé.
//     A folha resolve os dois: nasce da borda de baixo, ocupa a largura
//     toda, é modal e o jogador a fecha antes de confirmar.
//
//   • Mouse/teclado → popover ancorado ao card, como antes, mas agora com
//     CLAMP MEDIDO: depois de abrir, mede o painel e desloca no eixo X só o
//     necessário para caber na janela (margem de 8px). O clamp por CSS
//     sozinho limitava a largura, não a posição.
//
// O deslocamento entra por `marginLeft` (não `transform`): o transform é do
// Framer Motion na animação de entrada, e sobrescrevê-lo mataria a animação.

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMontado } from "../../hooks/useMontado";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

/** Folga mínima entre o painel e a borda da janela. */
const VIEWPORT_GUTTER = 8;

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
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  // Deslocamento horizontal do popover ancorado (desktop) para caber na tela.
  const [shiftX, setShiftX] = useState(0);
  // O portal precisa de `document`, que não existe no render do servidor.
  const mounted = useMontado();

  // Mede DEPOIS de montar o painel e antes da pintura, senão o primeiro frame
  // aparece vazando para fora da janela.
  useLayoutEffect(() => {
    // Fechado ou sem hover, o render ignora shiftX (ver o `style` do painel)
    // — não precisa zerar o estado aqui.
    if (!open || !canHover) return;
    const el = panelRef.current;
    if (!el) return;
    // Mede com deslocamento zerado para não acumular correções a cada abertura.
    el.style.marginLeft = "0px";
    const rect = el.getBoundingClientRect();
    const overflowRight = rect.right - (window.innerWidth - VIEWPORT_GUTTER);
    const overflowLeft = VIEWPORT_GUTTER - rect.left;
    // Sobra dos dois lados (painel maior que a janela): encosta na esquerda —
    // a largura já está clampada por CSS, então isto é só uma salvaguarda.
    const delta = overflowRight > 0 ? -overflowRight : overflowLeft > 0 ? overflowLeft : 0;
    el.style.marginLeft = "";
    setShiftX(delta);
  }, [open, canHover]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const alvo = e.target as Node;
      // A folha inferior vive FORA de rootRef (é fixed, irmã do card): sem
      // checá-la também, tocar dentro da própria folha a fechava na hora.
      const dentro =
        rootRef.current?.contains(alvo) || panelRef.current?.contains(alvo);
      if (!dentro) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  // Folha aberta trava a rolagem do fundo — senão o jogador rola a página
  // atrás dela achando que rola o texto da linhagem.
  useEffect(() => {
    if (!open || canHover) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = anterior;
    };
  }, [open, canHover]);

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

      {/* ── Desktop: popover ancorado ao card, deslocado p/ caber ── */}
      <AnimatePresence>
        {open && canHover && (
          <motion.div
            key="popover"
            ref={panelRef}
            id={panelId}
            role="group"
            aria-label={ariaLabel}
            style={{ marginLeft: open && canHover ? shiftX : 0 }}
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

      {/* ── Toque: folha inferior modal, montada no <body> ──
          O portal envolve o AnimatePresence, e NÃO o contrário: um portal
          como filho do AnimatePresence não é reconhecido como elemento
          animável e a folha simplesmente não chegava a montar.
          Vai para o <body> porque o card de habilidade vive dentro de um
          motion.div — um ancestral com transform faz o `fixed` se ancorar
          NELE em vez de na janela.
          Backdrop e folha são UM só filho animado (overlay externo + folha
          dentro): dois irmãos dentro de um Fragment esbarrariam na mesma
          limitação do AnimatePresence. */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && !canHover && (
              <motion.div
                key="folha"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0.12 : 0.2, ease: "easeOut" }}
                className="fixed inset-0 z-[60] flex items-end bg-ink/50 backdrop-blur-[1px]"
              >
                <motion.div
                  ref={panelRef}
                  id={panelId}
                  role="dialog"
                  aria-modal="true"
                  aria-label={ariaLabel}
                  initial={reduce ? false : { y: 24 }}
                  animate={reduce ? false : { y: 0 }}
                  transition={{ duration: reduce ? 0 : 0.22, ease: "easeOut" }}
                  className="flex w-full max-h-[80vh] flex-col rounded-t-2xl border-t border-line bg-surface shadow-2xl shadow-ink/40"
                >
                  <div className="flex shrink-0 items-center justify-between gap-2 px-3 pt-2 pb-1">
                    <span aria-hidden className="h-1 w-10 rounded-full bg-line" />
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        triggerRef.current?.focus();
                      }}
                      className="rounded-lg px-3 py-2 text-sm font-sans font-semibold text-inkSoft transition-colors hover:text-ink"
                    >
                      Fechar
                    </button>
                  </div>
                  {/* pb com safe-area: no iOS a barra do navegador comeria a
                      última linha do texto. */}
                  <div className="min-h-0 flex-1 overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]">
                    {panel}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
