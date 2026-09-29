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
import { sincronizarVitais } from "@/lib/character/espelharVitais";
import type { Character } from "@/types/index";
import type { Grant } from "@/types/grants";
import { registrarFalha } from "@/lib/log";

export type FichaParaVisualizacao = {
  id: string;
  nome: string;
  character: Character;
  resolvedChoices: Record<string, Grant[]>;
  creationState: unknown;
  /** true quando quem olha é o mestre, não o dono. */
  readOnly: boolean;
  /** Hora (ms, relógio do servidor) em que estes dados saíram do banco — ver lib/character/frescor.ts. */
  carregadoEm: number;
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
  const ficha = characterFromDbRow(rest as unknown as DbCharacterRow);
  const escolhas = resolvedChoices as Record<string, Grant[]>;

  // Toda ficha que passa por aqui reconcilia o espelho de vitais com o motor.
  // É o que impede `max_hp`/`max_pm` de envelhecerem no banco enquanto a ficha
  // aberta mostra outro número — a sala lê o espelho, e quem só joga não tem
  // como saber que precisa abrir a ficha e salvar pra consertar.
  //
  // Falha aqui não derruba a ficha: ver a ficha é mais importante que manter
  // o espelho em dia, e a próxima abertura tenta de novo.
  //
  // Por que na LEITURA, e como isso não pisa em escrita concorrente: ver
  // "Consulta e comando, separados" em espelharVitais.ts.
  try {
    const vitais = await sincronizarVitais(ficha, escolhas, creationState);
    if (vitais) {
      ficha.maxHp = vitais.maxHp;
      ficha.maxPm = vitais.maxPm;
      ficha.currentHp = vitais.currentHp;
      ficha.currentPm = vitais.currentPm;
    }
  } catch (e) {
    registrarFalha("ficha: reconciliar vitais", e, { characterId });
    // segue com o que veio do banco
  }

  return {
    id: character.id,
    nome: character.name,
    character: ficha,
    resolvedChoices: escolhas,
    creationState,
    readOnly,
    carregadoEm: Date.now(),
  };
}
