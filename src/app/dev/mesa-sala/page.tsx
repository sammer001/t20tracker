"use client";

// ============================================================
// Playground da sala (apenas DEV)
// ============================================================
// A sala inteira com um contexto de mentira: roster, presença e a bancada do
// mestre. Serve pra olhar o layout no mobile sem dois navegadores logados e um
// Supabase de pé — foi por aqui que a lista de participantes deixou de rolar
// na horizontal e as ferramentas viraram botão flutuante.
// Rota: /dev/mesa-sala — pode ser apagada quando não precisar mais.

import MesaRoomPage from "@/app/mesas/[id]/page";
import { MesaSalaContext, type MesaSala } from "@/components/mesa/MesaSalaProvider";
import type { RosterRow } from "@/lib/mesa/api";
import type { Presenca } from "@/lib/mesa/presence";
import { CONFIG_PADRAO } from "@/lib/mesa/settings";

const PARAMS = Promise.resolve({ id: "demo" });

const linha = (over: Partial<RosterRow>): RosterRow => ({
  user_id: "u1",
  display_name: "benjizin",
  role: "mestre",
  character_id: null,
  character_name: null,
  class_name: null,
  level: null,
  current_hp: null,
  max_hp: null,
  current_pm: null,
  max_pm: null,
  espectador: false,
  ...over,
});

const ROSTER: RosterRow[] = [
  linha({}),
  linha({
    user_id: "u2",
    display_name: "nerthazin",
    role: "jogador",
    character_id: "c2",
    character_name: "Nerthaz",
    class_name: "Arcanista",
    level: 3,
    current_hp: 14,
    max_hp: 18,
    current_pm: 6,
    max_pm: 9,
  }),
  linha({
    user_id: "u3",
    display_name: "arus",
    role: "jogador",
    character_id: "c3",
    character_name: "Arus",
    class_name: "Guerreiro",
    level: 3,
    current_hp: 4,
    max_hp: 26,
    current_pm: 0,
    max_pm: 3,
  }),
];

const PRESENCAS = new Map<string, Presenca>([
  ["u1", { status: "online", desde: Date.now() - 60_000 }],
  ["u2", { status: "ausente", desde: Date.now() - 600_000 }],
]);

const CONTEXTO: MesaSala = {
  mesaId: "demo",
  mesa: { nome: "A Maldição de Vectorius", inviteCode: "7UJBP4", status: "active" },
  roster: ROSTER,
  presencas: PRESENCAS,
  meuUserId: "u1",
  isMestre: true,
  config: CONFIG_PADRAO,
  temEspolios: true,
  temIniciativa: true,
  temLoja: true,
  papel: "mestre",
  precisaEscolher: false,
  recarregar: () => {},
  sair: () => {},
};

export default function DevMesaSalaPage() {
  return (
    <MesaSalaContext.Provider value={CONTEXTO}>
      <MesaRoomPage params={PARAMS} />
    </MesaSalaContext.Provider>
  );
}
