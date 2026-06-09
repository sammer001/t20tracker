import type { Character } from "../../types/index";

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
};

// Mapeia o personagem montado na store para o esqueleto persistível.
// Usa a classe primária (primeira) — multiclasse fica para a persistência completa.
export function buildCreateCharacterPayload(character: Character): CreateCharacterPayload {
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
  };
}
