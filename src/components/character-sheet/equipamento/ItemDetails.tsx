"use client";

// Peças de exibição de um item: descrição, traços, nível e o fantasma do arrasto.

import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { CATEGORY_LABEL, EQUIP_SLOT_LABEL, TIER_META, itemDisplayName, itemDisplayDescription, isReskinned, type CreationItem, type ItemTier } from "../../../lib/constants/items";
import { getTraits } from "../../../lib/constants/itemTraits";
import { SeloDaForja } from "../../forja/SeloDaForja";

// ─── Nome + descrição em popover ──────────────────────────────
// A descrição do item não tinha onde aparecer na ficha; sem isso o
// customDescription seria invisível. Mesmo padrão de tooltip das traits.
// O item reskinado ganha um asterisco discreto e mostra o nome de catálogo
// no popover — senão não dá pra saber o que a "Lâmina do Vovô" é de verdade.
export function DescriptionPopover({ item }: { item: CreationItem }) {
  const [open, setOpen] = useState(false);
  const descricao = itemDisplayDescription(item);
  const reskinado = isReskinned(item);

  if (!descricao && !reskinado && !item.forja) {
    return <span className="truncate">{itemDisplayName(item)}</span>;
  }

  return (
    <span
      className="relative inline-flex min-w-0"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        setOpen((v) => !v);
      }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <span className="truncate cursor-help">
        {itemDisplayName(item)}
        {reskinado && <span className="text-brand" title="Item customizado"> *</span>}
      </span>

      <AnimatePresence>
        {open && (
          <motion.span
            initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="absolute z-50 bottom-full left-0 mb-2 w-56 block pointer-events-none
                       rounded-lg border border-line bg-surface shadow-xl shadow-ink/10 p-2.5"
          >
            <span className="block text-[11px] font-serif font-bold text-brand mb-0.5">
              {itemDisplayName(item)}
            </span>
            {reskinado && (
              <span className="block text-[9px] font-sans italic text-inkSoft mb-1">
                Customizado · original: {item.name}
              </span>
            )}
            {item.forja && <SeloDaForja referencia={item.forja} />}
            {descricao && (
              <span className="block text-[10px] font-sans text-inkSoft leading-relaxed">
                {descricao}
              </span>
            )}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

// ─── Badges de Traits (com tooltip Framer Motion) ─────────────
// Cruza os IDs com o dicionário e renderiza tags minimalistas; no hover,
// um tooltip de vidro flutua (absolute z-50) explicando a regra da trait.
export function TraitBadges({ traits }: { traits?: string[] }) {
  const list = getTraits(traits);
  const [hovered, setHovered] = useState<string | null>(null);
  if (list.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {list.map((t) => (
        <span
          key={t.id}
          className="relative inline-flex"
          // Impede que interagir com a badge inicie o drag ou (des)equipe o item.
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onMouseEnter={() => setHovered(t.id)}
          onMouseLeave={() => setHovered((h) => (h === t.id ? null : h))}
        >
          <span className="inline-flex items-center rounded-md border border-line bg-surface2 px-1.5 py-[1px] text-[9px] font-sans text-inkSoft cursor-help">
            {t.name}
          </span>

          <AnimatePresence>
            {hovered === t.id && (
              <motion.div
                initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-52 pointer-events-none
                           rounded-lg border border-line bg-surface
                           shadow-xl shadow-ink/10 p-2.5"
              >
                {/* Seta de vidro apontando para a badge */}
                <span
                  aria-hidden
                  className="absolute top-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-t-surface"
                />
                <p className="text-[11px] font-serif font-bold text-brand mb-0.5">{t.name}</p>
                <p className="text-[10px] font-sans text-inkSoft leading-relaxed">
                  {t.description}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </span>
      ))}
    </div>
  );
}

// ─── Ponto de raridade (color-coding discreto por tier) ───────
// Um ponto de cor antes do nome — sutil, não pinta o card inteiro.
export function TierDot({ tier }: { tier?: ItemTier }) {
  if (!tier) return null;
  const meta = TIER_META[tier];
  return (
    <span
      className={`inline-block w-2 h-2 rounded-full shrink-0 ${meta.dot}`}
      title={`Raridade: ${meta.label}`}
      aria-label={`Raridade ${meta.label}`}
    />
  );
}

// ─── Ghost durante o arraste ──────────────────────────────────

export function DragGhost({ item }: { item: CreationItem }) {
  return (
    <div className="bg-surface border border-brand rounded-xl px-3 py-2.5 shadow-2xl shadow-black/70 rotate-2 w-48 pointer-events-none">
      <p className="text-sm text-brand font-semibold">{itemDisplayName(item)}</p>
      <p className="text-[9px] font-sans text-inkSoft">
        {CATEGORY_LABEL[item.category]}
        {item.equipSlot !== "none" ? ` · ${EQUIP_SLOT_LABEL[item.equipSlot]}` : " · mochila"}
      </p>
    </div>
  );
}
