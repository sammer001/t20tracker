// ============================================================
// ADAPTADOR REACT DO MOTOR
// ============================================================
// Este hook morava DENTRO de `lib/engine/character.ts`, e era o único motivo
// de o motor importar React e a store — fechando um ciclo engine → store →
// engine e impedindo que o núcleo rodasse fora do render (servidor, worker,
// script de validação de conteúdo).
//
// A separação é a de Ports & Adapters: `FatiasDaFicha` é a PORTA (o motor diz
// de que precisa, sem saber quem preenche) e este arquivo é um ADAPTADOR (sabe
// que o estado vem do Zustand). O outro adaptador é `derivarDaStore.ts`, para
// quem precisa do resultado dentro de um handler; o terceiro é
// `derivarFichaSalva.ts`, no servidor.

import { useMemo } from "react";
import { shallow } from "zustand/shallow";
import { derivarDeFatias, type DerivedCharacter } from "../lib/engine/character";
import { montarFatias } from "../lib/character/fatiasDaFicha";
import { useCharacterStore, selectCreationSource } from "../store/character-store";

export function useDerivedCharacter(): DerivedCharacter | null {
  // `selectCreationSource` devolve um objeto NOVO a cada chamada, então como
  // seletor puro ele re-renderizaria para sempre. `shallow` resolve: a
  // assinatura só muda quando alguma das fatias muda de referência.
  //
  // A tentação aqui é assinar as fatias uma a uma e ler o estado com
  // `getState()` dentro do memo. Funciona e é mais curto — e é errado: as
  // dependências ficam invisíveis para a análise do React (e para o
  // exhaustive-deps, que acusa), então o memo passa a depender de uma
  // coincidência entre a lista que alguém escreveu à mão e o que a função
  // realmente lê. É a mesma divergência de duas listas que este refactor veio
  // eliminar, só que dentro do hook.
  const fonte = useCharacterStore(selectCreationSource, shallow);
  const character = useCharacterStore((s) => s.character);
  const resolvedChoices = useCharacterStore((s) => s.resolvedChoices);
  const activeToggles = useCharacterStore((s) => s.activeToggles);

  return useMemo(
    () => derivarDeFatias(montarFatias({ character, resolvedChoices, activeToggles, fonte })),
    [character, resolvedChoices, activeToggles, fonte]
  );
}
