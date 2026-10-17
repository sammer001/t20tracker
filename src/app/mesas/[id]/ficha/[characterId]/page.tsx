// ============================================================
// FICHA ABERTA DE DENTRO DA SALA
// ============================================================
// Mesma ficha de /herois/[id], só que sob o layout de /mesas/[id]: o canal
// de presença fica de pé enquanto se olha a ficha, então consultar o próprio
// personagem no meio da sessão não faz o jogador piscar como off-line pros
// outros. Autorização é a mesma de sempre (carregarFichaVisivel) MAIS a
// exigência de que o personagem esteja nesta mesa — uma ficha de outra mesa não
// abre por esta URL, mesmo que o mestre pudesse vê-la pela rota normal.

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CharacterSheetFromDb } from "@/components/character-sheet/CharacterSheetFromDb";
import { carregarFichaVisivel } from "@/lib/character/loadForView";
import type { RosterRow } from "@/lib/mesa/api";

export const dynamic = "force-dynamic";

export default async function FichaNaMesaPage({
  params,
}: {
  params: Promise<{ id: string; characterId: string }>;
}) {
  const { id, characterId } = await params;

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/mesas/${id}/ficha/${characterId}`);

  // get_mesa_roster já explode com not_a_member pra quem não é da mesa.
  const { data: roster, error } = await supabase.rpc("get_mesa_roster", { _mesa_id: id });
  if (error) notFound();
  const naMesa = ((roster ?? []) as RosterRow[]).some((r) => r.character_id === characterId);
  if (!naMesa) notFound();

  const ficha = await carregarFichaVisivel(characterId, user.id);
  if (!ficha) notFound();

  return (
    <main className="min-h-screen bg-canvas">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 pt-3 font-sans">
        <Link
          href={`/mesas/${id}`}
          className="inline-flex items-center gap-1.5 text-sm text-inkSoft transition-colors hover:text-brand"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Voltar pra sala
        </Link>
        <p className="rounded-lg border border-line bg-surface2 px-3 py-1.5 text-xs text-inkSoft">
          {ficha.readOnly
            ? "Ficha de jogador (somente leitura) — mestre da mesa."
            : "Sua ficha, aberta pela sala — você continua on-line pra mesa."}
        </p>
      </div>
      <CharacterSheetFromDb
        character={ficha.character}
        resolvedChoices={ficha.resolvedChoices}
        creationState={ficha.creationState}
        carregadoEm={ficha.carregadoEm}
        readOnly={ficha.readOnly}
      />
    </main>
  );
}
