"use client";

// ============================================================
// MODO DA FICHA — leitura vs. edição
// ============================================================
// A ficha de um jogador aberta pelo MESTRE (mesa) é somente leitura: ele
// consulta, não joga por ninguém. Antes, `readOnly` só chegava ao botão de
// salvar, ao nível e às perícias — dano/cura, PM, equipar item, rolar dado,
// escolhas pendentes e sub-escolhas de classe continuavam clicáveis, e o
// mestre alterava a ficha alheia (em memória, e daí para o banco no próximo
// save do dono).
//
// Um contexto em vez de prop drilling: os mutadores estão espalhados por
// EquipmentSheet/ClassAbilitiesManager/PendingChoicesDrawer/dock de rolagem, e
// nenhum deles precisa saber DE ONDE veio a restrição. Default = editável,
// então qualquer componente montado fora da ficha (wizard de criação) segue
// funcionando sem provider.

import { createContext, useContext } from "react";

const SheetReadOnlyContext = createContext(false);

export function SheetModeProvider({
  readOnly,
  children,
}: {
  readOnly: boolean;
  children: React.ReactNode;
}) {
  return (
    <SheetReadOnlyContext.Provider value={readOnly}>{children}</SheetReadOnlyContext.Provider>
  );
}

// true = ficha em consulta (mestre). Todo handler que ESCREVE na store deve
// checar isto antes de agir — o `disabled` visual é a primeira barreira, este
// hook é a segunda (mesmo padrão de canToggleOption no picker).
export function useSheetReadOnly(): boolean {
  return useContext(SheetReadOnlyContext);
}
