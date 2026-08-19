import { prisma } from '@/lib/prisma';
import { entitledBooks } from '@/lib/entitlements';
import { CharacterSheetLoader } from '@/components/character-sheet/CharacterSheetLoader';
import type { RaceOption, ClassOption } from '@/lib/character/buildCharacter';

// Catálogo (raças/classes) vem do banco a cada request — NÃO pré-renderizar no
// build (o DB pode estar inacessível em build time). Ver nota sobre o pooler
// IPv4 do Supabase para a conexão funcionar no runtime do Vercel.
export const dynamic = 'force-dynamic';

export default async function CriarPersonagemPage() {
  // Livros não comprados nem chegam ao client: filtramos antes do select.
  const books = await entitledBooks();

  const [raceData, classData] = await Promise.all([
    prisma.race.findMany({
      where: { isActive: true, supplementSource: { in: books } },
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
    }),
    prisma.class.findMany({
      where: { isActive: true, supplementSource: { in: books } },
      select: {
        id: true,
        name: true,
        description: true,
        hitDie: true,
        primaryAttribute: true,
        initialHp: true,
        hpPerLevel: true,
        initialMana: true,
        manaPerLevel: true,
        fixedSkills: true,
        classSkills: true,
        flexibleSkillChoices: true,
        initialEquipment: true,
        supplementSource: true,
      },
      orderBy: { name: 'asc' },
    }),
  ]);

  // Cast Prisma enum strings to proper union types
  const races = raceData as RaceOption[];
  const classes = classData as ClassOption[];

  const uuidPattern = /^[a-z]+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const filteredRaces = races.filter((r) => !uuidPattern.test(r.name));
  const filteredClasses = classes.filter((c) => !uuidPattern.test(c.name));

  return (
    <main className="min-h-screen bg-canvas">
      <CharacterSheetLoader races={filteredRaces} classes={filteredClasses} />
    </main>
  );
}
