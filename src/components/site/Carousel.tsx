"use client";

// Carrossel scroll-snap nativo: setas fazem scrollBy de um card;
// dots refletem o índice via onScroll. Sem biblioteca.
import { useRef, useState } from "react";

export function Carousel({ children, count }: { children: React.ReactNode; count: number }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  function cardWidth(): number {
    const track = trackRef.current;
    if (!track || !track.firstElementChild) return 0;
    return (track.firstElementChild as HTMLElement).offsetWidth + 16; // 16 = gap-4
  }

  function go(delta: number) {
    trackRef.current?.scrollBy({ left: delta * cardWidth(), behavior: "smooth" });
  }

  function onScroll() {
    const w = cardWidth();
    if (w > 0 && trackRef.current) setIndex(Math.round(trackRef.current.scrollLeft / w));
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Anterior" onClick={() => go(-1)} className="hidden h-10 w-10 shrink-0 rounded-full border border-line bg-surface text-ink transition-colors hover:border-brand/60 md:block">‹</button>
        <div
          ref={trackRef}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {children}
        </div>
        <button type="button" aria-label="Próximo" onClick={() => go(1)} className="hidden h-10 w-10 shrink-0 rounded-full border border-line bg-surface text-ink transition-colors hover:border-brand/60 md:block">›</button>
      </div>
      <div className="mt-2 flex justify-center gap-1.5" aria-hidden>
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className={`h-1.5 w-1.5 rounded-full transition-colors ${i === index ? "bg-brand" : "bg-line"}`} />
        ))}
      </div>
    </div>
  );
}
