import { prisma } from '@/lib/prisma';
import { CharacterSheetLoader } from '@/components/character-sheet/CharacterSheetLoader';
import type { RaceOption, ClassOption } from '@/components/character-sheet/CharacterSheet';
import { FALLBACK_RACES, FALLBACK_CLASSES } from '@/lib/data/fallbackCatalog';

export default async function CriarPersonagemPage() {
  let races: RaceOption[] = FALLBACK_RACES;
  let classes: ClassOption[] = FALLBACK_CLASSES;

  try {
    [races, classes] = await Promise.all([
      prisma.race.findMany({
        where: { isActive: true },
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
        },
        orderBy: { name: 'asc' },
      }),
      prisma.class.findMany({
        where: { isActive: true },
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
  } catch (err) {
    console.warn(
      '[catalog] Banco indisponível — usando catálogo local de fallback.',
      err instanceof Error ? err.message : err
    );
    races = FALLBACK_RACES;
    classes = FALLBACK_CLASSES;
  }

  if (races.length === 0) races = FALLBACK_RACES;
  if (classes.length === 0) classes = FALLBACK_CLASSES;

  return (
    <main className="min-h-screen bg-canvas">
      <CharacterSheetLoader races={races} classes={classes} />
    </main>
  );
}
