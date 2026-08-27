"use client";

// Selo de procedência: marca conteúdo que vem de suplemento, não do Livro
// Básico. Existe porque nem todo jogador tem o suplemento — ver um espadim
// na lista sem saber de onde ele vem leva a montar uma ficha que a mesa não
// aceita. Item do básico não recebe selo nenhum (o silêncio é o default).

import { CORE_BOOK_LABEL } from "../../lib/constants/items";

export function SupplementBadge({
  source,
  className,
}: {
  source?: string;
  className?: string;
}) {
  if (!source || source === CORE_BOOK_LABEL) return null;
  return (
    <span
      title={`Item do suplemento ${source} — pode não estar disponível na sua mesa`}
      className={`inline-flex items-center shrink-0 rounded-full border border-pmInk/30 bg-pmInk/10
                  px-1.5 py-[1px] text-[8px] font-sans uppercase tracking-wider text-pmInk ${className ?? ""}`}
    >
      {source}
    </span>
  );
}
