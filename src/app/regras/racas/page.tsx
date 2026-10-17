import { prisma } from '@/lib/prisma';
import { entitledBooks } from '@/lib/entitlements';
import { Catalogo } from "@/components/site/Catalogo";
import { CabecalhoDePagina } from "@/components/ui/CabecalhoDePagina";
import { pagina } from "@/components/ui/estilos";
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
    <main className={pagina}>
      <CabecalhoDePagina
        voltar={{ href: "/regras", rotulo: "Regras" }}
        sobretitulo="Regras · Raças"
        titulo="Escolha sua herança"
        descricao="Os povos de Arton e os atributos que cada um traz."
      />
      <Catalogo cards={cards} />
    </main>
  );
}
