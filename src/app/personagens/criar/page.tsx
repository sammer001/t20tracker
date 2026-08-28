import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { entitledBooks } from '@/lib/entitlements';
import { CharacterSheetLoader } from '@/components/character-sheet/CharacterSheetLoader';
import { MesaDoWizardProvider } from '@/components/character-sheet/ContextoDeMesa';
import { carregarMesaDaCriacao } from '@/lib/mesa/mesaNoServidor';
import { listarLivros, livrosBloqueados, livrosValidos } from '@/lib/mesa/catalogo';
import type { RaceOption, ClassOption } from '@/lib/character/buildCharacter';

// Catálogo (raças/classes) vem do banco a cada request — NÃO pré-renderizar no
// build (o DB pode estar inacessível em build time). Ver nota sobre o pooler
// IPv4 do Supabase para a conexão funcionar no runtime do Vercel.
export const dynamic = 'force-dynamic';

export default async function CriarPersonagemPage({
  searchParams,
}: {
  searchParams: Promise<{ mesa?: string }>;
}) {
  const { mesa: mesaParam } = await searchParams;

  // Livros não comprados nem chegam ao client: filtramos antes do select.
  // Dentro de uma campanha valem DOIS filtros — o que a pessoa tem e o que o
  // mestre liberou —, e o jogador vê a interseção (ver lib/mesa/catalogo.ts).
  const [meusLivros, mesa] = await Promise.all([
    entitledBooks(),
    carregarMesaDaCriacao(mesaParam),
  ]);
  const books = livrosValidos(meusLivros, mesa?.livrosPermitidos ?? null);
  const bloqueados = livrosBloqueados(meusLivros, mesa?.livrosPermitidos ?? null);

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
      {/* Por que este aviso existe: sem ele, um jogador que TEM Heróis de Arton
          abriria o wizard pela sala e simplesmente não acharia a raça que
          esperava — parece bug, é regra da campanha. */}
      {mesa && (
        <div className="mx-auto max-w-5xl px-4 pt-3">
          <div className="rounded-lg border border-line bg-surface px-3 py-2 text-sm text-inkSoft">
            <p>
              Criando personagem para{' '}
              <Link href={`/mesas/${mesa.id}`} className="font-medium text-brand hover:underline">
                {mesa.nome}
              </Link>
              . Ao salvar, ele entra na campanha como o seu personagem.
            </p>
            {mesa.livrosPermitidos && (
              <p className="mt-1">
                Esta campanha usa {listarLivros(mesa.livrosPermitidos)}.
                {bloqueados.length > 0 &&
                  ` ${listarLivros(bloqueados)} ${bloqueados.length > 1 ? 'ficam' : 'fica'} de fora aqui.`}
              </p>
            )}
          </div>
        </div>
      )}
      <MesaDoWizardProvider mesa={mesa && { id: mesa.id, nome: mesa.nome }}>
        <CharacterSheetLoader races={filteredRaces} classes={filteredClasses} />
      </MesaDoWizardProvider>
    </main>
  );
}
