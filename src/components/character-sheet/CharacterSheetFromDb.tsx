"use client";

// Ponte entre um personagem carregado do banco (Server Component) e a
// store client-side que CharacterSheetView já lê. hydrateFromDb roda no
// mount — depois disso a ficha se comporta como qualquer outra.
//
// Os links para a ficha pré-carregam a página (o JavaScript dela é a parte
// lenta no celular), e isso traz junto dados que podem ter minutos de idade.
// Quando a ficha monta com dados velhos, pede os atuais ao servidor e
// reidrata ao recebê-los — ver lib/character/frescor.ts.
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useCharacterStore } from "../../store/character-store";
import { CharacterSheetView } from "./CharacterSheetView";
import { parseCreationStateBlob } from "../../lib/character/creationState";
import { precisaDadosAtuais } from "../../lib/character/frescor";
import type { Character } from "../../types/index";
import type { Grant } from "../../types/grants";

export function CharacterSheetFromDb({
  character,
  resolvedChoices,
  creationState,
  carregadoEm,
  readOnly = false,
}: {
  character: Character;
  resolvedChoices: Record<string, Grant[]>;
  creationState: unknown;
  carregadoEm: number;
  readOnly?: boolean;
}) {
  const hydrateFromDb = useCharacterStore((s) => s.hydrateFromDb);
  const router = useRouter();
  const hidratouNesteMount = useRef(false);
  const pediuDadosAtuais = useRef(false);

  useEffect(() => {
    // Primeira hidratação do mount: sempre, como sempre foi — reabrir a ficha
    // descarta edição local não salva e mostra o que está no banco.
    // Hidratações seguintes (os dados atuais chegaram): só se o jogador ainda
    // não mexeu em nada; se mexeu, a edição local vence, como em qualquer
    // outra escrita concorrente da ficha.
    if (hidratouNesteMount.current && useCharacterStore.getState().isDirty) return;
    hidratouNesteMount.current = true;
    hydrateFromDb(character, resolvedChoices, parseCreationStateBlob(creationState));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hidrata por personagem carregado e por versão dos dados, não a cada render
  }, [character.id, carregadoEm]);

  useEffect(() => {
    if (pediuDadosAtuais.current || !precisaDadosAtuais(carregadoEm, Date.now())) return;
    pediuDadosAtuais.current = true;
    router.refresh();
  }, [carregadoEm, router]);

  return <CharacterSheetView readOnly={readOnly} />;
}
