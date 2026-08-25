// ============================================================
// FICHA DE UM PERSONAGEM SALVO — hidrata a store a partir do banco
// ============================================================
// Server Component: sessão + ownership via Prisma (mesmo padrão de
// /personagens). Dono sempre pode ver e editar. Não-dono só entra se for
// mestre de uma mesa onde esse personagem está ativo (mesa_members.character_id
// — ver can_view_character()), e nesse caso a ficha renderiza read-only: sem
// isso o mestre não teria como consultar a ficha do jogador na sessão.
// Nenhum dos dois casos deu match → 404 (não revela existência do
// personagem de outro usuário nem vaza dado — mesmo tratamento de "não
// encontrado" pra ambos).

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
    where: { id },
    include: {
      race: true,
      god: true,
      classes: { include: { class: true } },
      inventory: { include: { item: true } },
    },
  });
  if (!character) notFound();

  const isOwner = character.userId === user.id;
  let readOnly = false;
  if (!isOwner) {
    const { data: canView, error } = await supabase.rpc("can_view_character", { _character_id: id });
    // Erro no RPC continua virando 404 (fail-closed), mas não em silêncio: a
    // primeira vez que isso quebrou foi a função faltando no banco de produção
    // (migrations de supabase/migrations/ NÃO rodam lá — ver prod-hardening.sql),
    // e o sintoma era um 404 idêntico ao de "sem permissão", sem nada no log.
    if (error) {
      console.error("can_view_character falhou (a função existe no banco?):", error);
    }
    if (!canView) notFound();
    readOnly = true;
  }

  const { resolvedChoices, creationState, ...rest } = character;

  return (
    <main className="min-h-screen bg-canvas">
      {readOnly && (
        <div className="max-w-5xl mx-auto px-4 pt-3">
          <p className="rounded-lg border border-line bg-surface2 px-3 py-2 text-sm text-inkSoft">
            Visualizando ficha de jogador (somente leitura) — mestre da mesa.
          </p>
        </div>
      )}
      {!readOnly && (
        /* Em flow normal (não fixed): um `fixed top-4 right-4` cai bem em cima
           do botão de menu do SiteNav (sticky top-0, mesmo canto, mesmo
           z-50) no mobile — os dois brigando pelo mesmo pixel. */
        <div className="max-w-5xl mx-auto px-4 pt-3 flex justify-end">
          <DeleteCharacterButton
            characterId={character.id}
            characterName={character.name}
            variant="full"
            redirectTo="/personagens"
          />
        </div>
      )}
      <CharacterSheetFromDb
        character={characterFromDbRow(rest as unknown as DbCharacterRow)}
        resolvedChoices={resolvedChoices as Record<string, Grant[]>}
        creationState={creationState}
        readOnly={readOnly}
      />
    </main>
  );
}
