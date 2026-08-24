"use client";

// Ponte entre um personagem carregado do banco (Server Component) e a
// store client-side que CharacterSheetView já lê. hydrateFromDb roda uma
// vez no mount — depois disso a ficha se comporta como qualquer outra.
import { useEffect } from "react";
import { useCharacterStore } from "../../store/character-store";
import { CharacterSheetView } from "./CharacterSheetView";
import { parseCreationStateBlob } from "../../lib/character/creationState";
import type { Character } from "../../types/index";
import type { Grant } from "../../types/grants";

export function CharacterSheetFromDb({
  character,
  resolvedChoices,
  creationState,
  readOnly = false,
}: {
  character: Character;
  resolvedChoices: Record<string, Grant[]>;
  creationState: unknown;
  readOnly?: boolean;
}) {
  const hydrateFromDb = useCharacterStore((s) => s.hydrateFromDb);

  useEffect(() => {
    hydrateFromDb(character, resolvedChoices, parseCreationStateBlob(creationState));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hidrata 1x por personagem carregado, não a cada render
  }, [character.id]);

  return <CharacterSheetView readOnly={readOnly} />;
}
