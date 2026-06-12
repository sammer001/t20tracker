import { Carousel } from "@/components/site/Carousel";
import { allRaceCards } from "@/lib/site/catalogCards";

export default function RacasPage() {
  const cards = allRaceCards();
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10">
      <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Regras · Raças de Arton</p>
      <h1 className="mb-6 font-serif text-3xl font-bold text-ink">Escolha sua herança</h1>
      <Carousel count={cards.length}>
        {cards.map((card) => (
          <article key={card.name} className="w-[280px] shrink-0 snap-center rounded-2xl border border-line bg-surface p-5 md:w-[320px]">
            <h2 className="font-serif text-xl font-bold text-ink">{card.name}</h2>
            <p className="mt-2 font-sans text-sm leading-relaxed text-inkSoft">{card.description}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {card.chips.map((chip) => (
                <span key={chip} className="rounded-full border border-line bg-surface2 px-2.5 py-1 font-sans text-[11px] font-semibold text-inkSoft">{chip}</span>
              ))}
            </div>
          </article>
        ))}
      </Carousel>
    </main>
  );
}
