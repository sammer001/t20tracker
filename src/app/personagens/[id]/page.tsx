// ============================================================
// FICHA DE UM PERSONAGEM SALVO — hidrata a store a partir do banco
// ============================================================
// Server Component: sessão + ownership via Prisma (mesmo padrão de
// /personagens). Deu match, mas não é dono → 404 (não revela existência do
// personagem de outro usuário nem vaza dado — mesmo tratamento de "não
// encontrado" pros dois casos).

import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { CharacterSheetFromDb } from "@/components/character-sheet/CharacterSheetFromDb";
import { DeleteCharacterButton } from "@/components/character-sheet/DeleteCharacterButton";
import { characterFromDbRow, type DbCharacterRow } from "@/lib/character/fromDb";
import type { Grant } from "@/types/grants";

export const dynamic = "force-dynamic";

export default async function PersonagemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/personagens/${id}`);

  const character = await prisma.character.findFirst({
    where: { id, userId: user.id },
    include: {
      race: true,
      god: true,
      classes: { include: { class: true } },
      inventory: { include: { item: true } },
    },
  });
  if (!character) notFound();

  const { resolvedChoices, creationState, ...rest } = character;

  return (
    <main className="min-h-screen bg-canvas">
      {/* Em flow normal (não fixed): um `fixed top-4 right-4` cai bem em cima
          do botão de menu do SiteNav (sticky top-0, mesmo canto, mesmo
          z-50) no mobile — os dois brigando pelo mesmo pixel. */}
      <div className="max-w-5xl mx-auto px-4 pt-3 flex justify-end">
        <DeleteCharacterButton
          characterId={character.id}
          characterName={character.name}
          variant="full"
          redirectTo="/personagens"
        />
      </div>
      <CharacterSheetFromDb
        character={characterFromDbRow(rest as unknown as DbCharacterRow)}
        resolvedChoices={resolvedChoices as Record<string, Grant[]>}
        creationState={creationState}
      />
    </main>
  );
}
