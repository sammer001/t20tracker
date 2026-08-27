// ============================================================
// CARREGAMENTO DE FICHA PARA VISUALIZAÇÃO (server-only)
// ============================================================
// Mesma porta de entrada pras duas rotas que mostram uma ficha salva:
// /personagens/[id] e /mesas/[id]/ficha/[characterId]. O gate mora aqui pra
// não existir em duas versões que possam divergir — dono vê e edita; não-dono
// só entra se can_view_character() aprovar (mestre de uma mesa onde esse
// personagem está ativo) e, aí, em somente leitura.

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { characterFromDbRow, type DbCharacterRow } from "@/lib/character/fromDb";
import type { Character } from "@/types/index";
import type { Grant } from "@/types/grants";

export type FichaParaVisualizacao = {
  id: string;
  nome: string;
  character: Character;
  resolvedChoices: Record<string, Grant[]>;
  creationState: unknown;
  /** true quando quem olha é o mestre, não o dono. */
  readOnly: boolean;
};

/** null = não existe OU quem pediu não pode ver (mesma resposta pros dois, de propósito). */
export async function carregarFichaVisivel(
  characterId: string,
  userId: string
): Promise<FichaParaVisualizacao | null> {
  const character = await prisma.character.findFirst({
    where: { id: characterId },
    include: {
      race: true,
      god: true,
      classes: { include: { class: true } },
      inventory: { include: { item: true } },
    },
  });
  if (!character) return null;

  let readOnly = false;
  if (character.userId !== userId) {
    const supabase = await createSupabaseServerClient();
    const { data: canView } = await supabase.rpc("can_view_character", {
      _character_id: characterId,
    });
    if (!canView) return null;
    readOnly = true;
  }

  const { resolvedChoices, creationState, ...rest } = character;
  return {
    id: character.id,
    nome: character.name,
    character: characterFromDbRow(rest as unknown as DbCharacterRow),
    resolvedChoices: resolvedChoices as Record<string, Grant[]>,
    creationState,
    readOnly,
  };
}
