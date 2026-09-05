"use client";

// ============================================================
// Playground da iniciativa (apenas DEV)
// ============================================================
// A ordem de turno nas duas visões, sem Supabase de pé.
// Rota: /dev/mesa-iniciativa — pode ser apagada quando não precisar mais.

import { IniciativaLista } from "@/components/mesa/IniciativaLista";
import type { EntradaDeIniciativa, EstadoDaIniciativa } from "@/lib/mesa/iniciativa";

const T0 = Date.parse("2026-08-27T21:00:00.000Z");

const entrada = (
  id: string,
  nome: string,
  valor: number,
  extra: Partial<EntradaDeIniciativa> = {},
  minuto = 0
): EntradaDeIniciativa => ({
  id,
  mesa_id: "m1",
  nome,
  valor,
  dado: null,
  bonus: null,
  character_id: null,
  user_id: null,
  created_at: new Date(T0 + minuto * 60_000).toISOString(),
  pv_atual: null,
  pv_max: null,
  pm_atual: null,
  pm_max: null,
  defesa: null,
  ataque: null,
  ...extra,
});

const ORDEM: EntradaDeIniciativa[] = [
  // Os jogadores rolaram na própria ficha: dado + modificador de Iniciativa.
  entrada("e1", "Arus", 21, { character_id: "c1", user_id: "u1", dado: 14, bonus: 7 }, 0),
  entrada("e2", "Nimb", 18, { character_id: "c2", user_id: "u2", dado: 16, bonus: 2 }, 1),
  // Monstros continuam entrando pela mão do mestre, sem conta a conferir; o
  // Ogro já tem o bloco de status criado na hora.
  entrada(
    "e3",
    "Ogro",
    18,
    { pv_atual: 22, pv_max: 34, pm_atual: 0, pm_max: 0, defesa: 15, ataque: "Machado +9 (1d12+6)" },
    2
  ),
  entrada("e4", "Capanga 2", 7, {}, 3),
];

const estado: EstadoDaIniciativa = {
  mesa_id: "m1",
  rodada: 3,
  turno_de: "e2",
  atualizada_em: new Date(T0).toISOString(),
};

const nada = () => {};

export default function DevMesaIniciativaPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-8 p-8">
      <div>
        <h1 className="font-serif text-2xl font-bold text-ink">Iniciativa</h1>
        <p className="mt-1 text-sm text-inkSoft">
          Jogadores rolam na própria ficha (d20 + Iniciativa, com a conta à vista); o mestre
          põe os monstros na mão. Nimb e o Ogro empataram em 18 — quem entrou antes joga antes.
        </p>
      </div>

      <section>
        <h2 className="mb-2 font-semibold text-ink">Visão do mestre</h2>
        <IniciativaLista
          entradas={ORDEM}
          estado={estado}
          isMestre
          meuUserId="u9"
          onPassarTurno={nada}
          onVoltarTurno={nada}
          onRemover={nada}
          onEditarValor={nada}
        />
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-ink">Visão do jogador (é a vez dele)</h2>
        <IniciativaLista
          entradas={ORDEM}
          estado={{ ...estado, turno_de: "e2" }}
          isMestre={false}
          meuUserId="u2"
        />
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-ink">Sem combate</h2>
        <IniciativaLista entradas={[]} estado={null} isMestre={false} />
      </section>
    </main>
  );
}
