"use client";

// ============================================================
// Playground da presença na mesa (apenas DEV)
// ============================================================
// Renderiza a lista de participantes com todos os estados de presença lado a
// lado, sem precisar de dois navegadores logados e um Supabase de pé.
// Rota: /dev/mesa-presenca — pode ser apagada quando não precisar mais.

import { RosterList } from "@/components/mesa/RosterList";
import type { RosterRow } from "@/lib/mesa/api";
import { frasePresenca, resumirPresenca, type Presenca } from "@/lib/mesa/presence";

const AGORA = Date.now();
const minAtras = (n: number) => AGORA - n * 60_000;

const ROSTER: RosterRow[] = [
  { user_id: "u1", display_name: "Mestre Vectorius", role: "mestre", character_id: null, character_name: null, class_name: null, level: null },
  { user_id: "u2", display_name: "Ana", role: "jogador", character_id: "c1", character_name: "Arus", class_name: "Caçador", level: 3 },
  { user_id: "u3", display_name: "Beto", role: "jogador", character_id: "c2", character_name: "Nimb", class_name: "Bardo", level: 3 },
  { user_id: "u4", display_name: "Carla", role: "jogador", character_id: "c3", character_name: "Sszzaas", class_name: "Arcanista", level: 4 },
  { user_id: "u5", display_name: "Dado", role: "jogador", character_id: null, character_name: null, class_name: null, level: null },
];

const PRESENCAS = new Map<string, Presenca>([
  ["u1", { status: "online", desde: minAtras(42) }],
  ["u2", { status: "online", desde: minAtras(0.2) }],
  ["u3", { status: "ausente", desde: minAtras(7) }],
  ["u4", { status: "online", desde: null }],
]);

export default function DevMesaPresencaPage() {
  const resumo = resumirPresenca(ROSTER.map((r) => r.user_id), PRESENCAS);

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-8 p-8">
      <div>
        <h1 className="font-serif text-2xl font-bold text-ink">Presença na mesa</h1>
        <p className="mt-1 text-sm text-inkSoft">
          Mestre olhando a sala: Ana acabou de chegar, Beto está com a aba em segundo plano,
          Carla veio de uma aba antiga (sem timestamp) e Dado nem abriu a mesa.
        </p>
      </div>

      <section>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 className="font-semibold text-ink">Participantes</h2>
          <p className="text-sm text-inkSoft">{frasePresenca(resumo)}</p>
        </div>
        <RosterList roster={ROSTER} presencas={PRESENCAS} isMestre meuUserId="u1" mesaId="demo" />
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-ink">Visão do jogador (só a própria ficha abre)</h2>
        <RosterList roster={ROSTER} presencas={PRESENCAS} meuUserId="u2" mesaId="demo" />
      </section>
    </main>
  );
}
