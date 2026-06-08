"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Swords, Shirt, Shield } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getProficiencies } from "../../lib/constants/proficiencies";
import type { ProficiencyIcon } from "../../lib/constants/proficiencies";

// Ícone metálico por categoria de proficiência.
const ICON_BY_TYPE: Record<ProficiencyIcon, LucideIcon> = {
  weapon: Swords,
  armor:  Shirt,
  shield: Shield,
};

// ─── Lista reutilizável de proficiências (badges + tooltip) ──────
// Recebe só IDs e cruza com o dicionário global — desacoplado da classe.
export function ProficiencyList({ proficiencyIds }: { proficiencyIds: string[] }) {
  const proficiencies = getProficiencies(proficiencyIds);
  const [hovered, setHovered] = useState<string | null>(null);

  if (proficiencies.length === 0) {
    return (
      <p className="text-[11px] font-sans italic text-inkSoft">
        Nenhuma proficiência.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {proficiencies.map((prof) => {
        const Icon = ICON_BY_TYPE[prof.iconType];
        const isHovered = hovered === prof.id;

        return (
          // `relative` ancora o tooltip absoluto a esta badge.
          <div key={prof.id} className="relative">
            <button
              type="button"
              onMouseEnter={() => setHovered(prof.id)}
              onMouseLeave={() => setHovered((h) => (h === prof.id ? null : h))}
              onFocus={() => setHovered(prof.id)}
              onBlur={() => setHovered((h) => (h === prof.id ? null : h))}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-surface2 px-2.5 py-1.5 text-[11px] font-sans text-ink transition-colors hover:border-brand hover:text-brand"
            >
              <Icon className="w-3.5 h-3.5 text-inkSoft" strokeWidth={1.75} aria-hidden />
              <span className="font-semibold">{prof.name}</span>
            </button>

            {/* Tooltip de vidro — emerge suave no hover (Framer Motion).
                absolute + z-50 → flutua sem empurrar o layout. */}
            <AnimatePresence>
              {isHovered && (
                <motion.div
                  initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="absolute z-50 top-full left-0 mt-2 w-60 pointer-events-none
                             rounded-xl border border-line bg-surface
                             shadow-xl shadow-ink/10 p-3"
                >
                  {/* Seta de vidro apontando para a badge */}
                  <span
                    aria-hidden
                    className="absolute bottom-full left-5 border-[6px] border-transparent border-b-surface"
                  />
                  <div className="flex items-center gap-2 mb-1">
                    <Icon className="w-4 h-4 text-brand" strokeWidth={1.75} aria-hidden />
                    <p className="text-[12px] font-serif font-bold text-ink">
                      {prof.name}
                    </p>
                  </div>
                  <p className="text-[11px] font-sans text-ink leading-relaxed">
                    {prof.description}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
