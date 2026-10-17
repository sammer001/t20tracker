// ============================================================
// FICHA DE UM PERSONAGEM SALVO — hidrata a store a partir do banco
// ============================================================
// Server Component: sessão + autorização em carregarFichaVisivel (dono edita,
// mestre da mesa vê read-only, resto toma 404 — sem revelar se o personagem
// existe). A mesma ficha também abre dentro da sala, em
// /mesas/[id]/ficha/[characterId], pra não derrubar a presença do jogador.

import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CharacterSheetFromDb } from "@/components/character-sheet/CharacterSheetFromDb";
import { DeleteCharacterButton } from "@/components/character-sheet/DeleteCharacterButton";
import { carregarFichaVisivel } from "@/lib/character/loadForView";

export const dynamic = "force-dynamic";

export default async function PersonagemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/herois/${id}`);

  const ficha = await carregarFichaVisivel(id, user.id);
  if (!ficha) notFound();

  return (
    <main className="min-h-screen bg-canvas">
      {ficha.readOnly && (
        <div className="mx-auto max-w-7xl px-4 pt-3">
          <p className="rounded-lg border border-line bg-surface2 px-3 py-2 font-sans text-sm text-inkSoft">
            Visualizando ficha de jogador (somente leitura) — mestre da mesa.
          </p>
        </div>
      )}
      <CharacterSheetFromDb
        character={ficha.character}
        resolvedChoices={ficha.resolvedChoices}
        creationState={ficha.creationState}
        carregadoEm={ficha.carregadoEm}
        readOnly={ficha.readOnly}
      />
      {/* Deletar mora no rodapé, longe do "Salvar": era um botão vermelho
          sozinho acima do nome, a primeira coisa que se via na ficha. O
          espaço embaixo deixa a linha acima do dock de rolagem (fixo). */}
      {!ficha.readOnly && (
        <div className="mx-auto flex max-w-7xl justify-end border-t border-line px-4 pb-28 pt-6">
          <DeleteCharacterButton
            characterId={ficha.id}
            characterName={ficha.nome}
            variant="full"
            redirectTo="/herois"
          />
        </div>
      )}
    </main>
  );
}
