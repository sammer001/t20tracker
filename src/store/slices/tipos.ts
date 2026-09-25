// ============================================================
// TIPOS COMPARTILHADOS DAS FATIAS
// ============================================================
// As fatias não são módulos independentes: o Zustand mantém UM objeto de
// estado, e ações de uma fatia legitimamente tocam campos de outra (trocar de
// origem devolve itens à mochila; equipar um veículo move o que ele carregava).
// Isto aqui é organização por domínio, não isolamento — e o tipo abaixo é o que
// deixa isso explícito em vez de acidental.
//
// `CriadorDeFatia` é o StateCreator do Zustand já com o middleware immer e com
// o estado COMPLETO como contexto: uma fatia enxerga o todo, mas DECLARA só o
// que é dela. Trocar `CharacterState` por um tipo mais estreito aqui seria
// mentir sobre o que `set` e `get` alcançam.

import type { StateCreator } from "zustand";
import type { CharacterState } from "../character-store";

export type CriadorDeFatia<Fatia> = StateCreator<
  CharacterState,
  [["zustand/immer", never]],
  [],
  Fatia
>;
