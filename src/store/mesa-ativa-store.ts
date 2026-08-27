// ============================================================
// MESA ATIVA — Zustand
// ============================================================
// Estado global mínimo: em qual mesa esta aba está. Quem liga o canal de
// presença é o MesaSalaProvider (layout raiz), que só olha pra cá — assim
// navegar pra fora de /mesas/[id] não derruba a presença, e "sair da sala"
// é um clique explícito.

import { create } from "zustand";
import { gravarMesaAtiva, lerMesaAtiva, type MesaAtiva } from "@/lib/mesa/mesaAtiva";

const armazenamento = () => (typeof window === "undefined" ? null : window.sessionStorage);

interface MesaAtivaState {
  mesa: MesaAtiva | null;
  /** false até ler o sessionStorage no cliente — evita descasar SSR e hidratação. */
  hidratada: boolean;
  hidratar: () => void;
  entrar: (id: string, nome?: string | null) => void;
  definirNome: (nome: string | null) => void;
  sair: () => void;
}

export const useMesaAtivaStore = create<MesaAtivaState>((set, get) => ({
  mesa: null,
  hidratada: false,

  hidratar: () => {
    if (get().hidratada) return;
    set({ mesa: lerMesaAtiva(armazenamento()), hidratada: true });
  },

  entrar: (id, nome = null) => {
    const atual = get().mesa;
    if (atual?.id === id && (nome === null || atual.nome === nome)) return;
    // Entrar numa mesa nova não herda o nome da anterior.
    const mesa: MesaAtiva = { id, nome: nome ?? (atual?.id === id ? atual.nome : null) };
    gravarMesaAtiva(armazenamento(), mesa);
    set({ mesa, hidratada: true });
  },

  definirNome: (nome) => {
    const atual = get().mesa;
    if (!atual || atual.nome === nome) return;
    const mesa: MesaAtiva = { ...atual, nome };
    gravarMesaAtiva(armazenamento(), mesa);
    set({ mesa });
  },

  sair: () => {
    if (!get().mesa) return;
    gravarMesaAtiva(armazenamento(), null);
    set({ mesa: null, hidratada: true });
  },
}));
