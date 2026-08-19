import { prisma } from '@/lib/prisma';
import { entitledBooks } from '@/lib/entitlements';
import { Carousel } from "@/components/site/Carousel";
import { raceCard } from "@/lib/site/catalogCards";
import type { RaceOption } from "@/lib/character/buildCharacter";

// Catálogo de raças vem do banco por request — NÃO pré-renderizar no build.
export const dynamic = 'force-dynamic';

export default async function RacasPage() {
  const raceData = await prisma.race.findMany({
    where: { isActive: true, supplementSource: { in: await entitledBooks() } },
    select: {
      id: true,
      name: true,
      description: true,
      strBonus: true,
      dexBonus: true,
      conBonus: true,
      intBonus: true,
      wisBonus: true,
      chaBonus: true,
      flexibleAttrCount: true,
      restrictedAttrs: true,
      supplementSource: true,
      creatureType: true,
      size: true,
    },
    orderBy: { name: 'asc' },
  });

  // Cast Prisma enum strings to proper union types
  const races = raceData as RaceOption[];

  const uuidPattern = /^[a-z]+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const cards = races.filter((r) => !uuidPattern.test(r.name)).map(raceCard);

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
