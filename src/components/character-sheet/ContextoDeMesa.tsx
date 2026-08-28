"use client";

// ─── O wizard aberto pela sala ─────────────────────────────────
// Quando a criação de personagem vem de uma campanha
// (/personagens/criar?mesa=<id>), duas coisas mudam: o catálogo já chega
// filtrado pelos livros da mesa (isso acontece no servidor, na página) e o
// botão de salvar, no fim, entra na mesa com o personagem recém-criado.
//
// Contexto e não prop: o botão de salvar está quatro níveis abaixo
// (Loader → CharacterSheet → CharacterSheetView → SaveCharacterButton), e
// atravessar isso com prop obrigaria toda ficha — inclusive a de fora da sala
// — a carregar um campo que só faz sentido aqui.

import { createContext, useContext, type ReactNode } from "react";

export type MesaDoWizard = { id: string; nome: string };

const Contexto = createContext<MesaDoWizard | null>(null);

export function MesaDoWizardProvider({
  mesa,
  children,
}: {
  mesa: MesaDoWizard | null;
  children: ReactNode;
}) {
  return <Contexto.Provider value={mesa}>{children}</Contexto.Provider>;
}

/** null = wizard aberto fora de qualquer campanha (o caso comum). */
export function useMesaDoWizard(): MesaDoWizard | null {
  return useContext(Contexto);
}
