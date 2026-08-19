import type { Character } from "../../types/index";
import type { Grant } from "../../types/grants";
import type { CreationStateBlob, CreationStateSource } from "../../lib/character/creationState";
import { serializeCreationState } from "../../lib/character/creationState";
import { BEM_DEVOTION_ID, PANTEAO_DEVOTION_ID } from "../../types/devotion";

// "bem"/"panteao" são devoções sem deus específico (ver creationState.ts) —
// não são FK válida pra Character.godId. A devoção em si sempre vai no
// creationState; godId aqui é só a coluna de query pra devoção com deus real.
function realGodId(godId: string): string | undefined {
  return godId === BEM_DEVOTION_ID || godId === PANTEAO_DEVOTION_ID ? undefined : godId;
}

// Payload aceito por POST /api/characters (CreateCharacterSchema).
// O servidor carimba o userId a partir da sessão — o cliente só envia o build.
export type CreateCharacterPayload = {
  name: string;
  raceId: string;
  classId: string;
  level: number;
  baseStr: number;
  baseDex: number;
  baseCon: number;
  baseInt: number;
  baseWis: number;
  baseCha: number;
  godId?: string;
  resolvedChoices: Record<string, Grant[]>;
  creationState: CreationStateBlob;
};

// Mapeia o personagem + a fatia de criação da store para o payload
// persistível. Usa a classe primária (primeira) — multiclasse fica para
// depois (ver comentário em SaveCharacterButton).
export function buildCreateCharacterPayload(
  character: Character,
  resolvedChoices: Record<string, Grant[]>,
  creation: CreationStateSource
): CreateCharacterPayload {
  return {
    name: character.name.trim(),
    raceId: character.race.id,
    classId: character.classes[0]?.class.id,
    level: character.level,
    baseStr: character.baseStr,
    baseDex: character.baseDex,
    baseCon: character.baseCon,
    baseInt: character.baseInt,
    baseWis: character.baseWis,
    baseCha: character.baseCha,
    ...(creation.devotion && realGodId(creation.devotion.godId)
      ? { godId: realGodId(creation.devotion.godId) }
      : {}),
    resolvedChoices,
    creationState: serializeCreationState(creation),
  };
}
