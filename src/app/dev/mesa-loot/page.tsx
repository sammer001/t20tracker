"use client";

// ============================================================
// Playground do baú de espólios (apenas DEV)
// ============================================================
// Todos os estados do baú lado a lado, nas duas visões, sem Supabase de pé.
// As ações só logam no console — quem move item de verdade é o RPC.
// Rota: /dev/mesa-loot — pode ser apagada quando não precisar mais.

import { BauCard, CatalogoDeItensDatalist } from "@/components/mesa/BauCard";
import type { BauDeEspolios, ItemDoBau, JogadorDaDivisao } from "@/lib/mesa/loot";

const AGORA = "2026-08-27T20:00:00Z";

const bau = (over: Partial<BauDeEspolios> = {}): BauDeEspolios => ({
  id: "b1",
  mesa_id: "m1",
  nome: "Espólios do covil",
  tibares: 100,
  visible_to_players: true,
  created_at: AGORA,
  updated_at: AGORA,
  ...over,
});

const item = (over: Partial<ItemDoBau> = {}): ItemDoBau => ({
  id: "i1",
  container_id: "b1",
  item_nome: "Espada Longa",
  quantidade: 1,
  claimed_by: null,
  claimed_character_id: null,
  claimed_at: null,
  created_at: AGORA,
  ...over,
});

const ITENS: ItemDoBau[] = [
  item(),
  item({ id: "i2", item_nome: "Poção de Cura", quantidade: 3 }),
  item({ id: "i3", item_nome: "Adaga", claimed_by: "u2", claimed_character_id: "c2" }),
];

const JOGADORES: JogadorDaDivisao[] = [
  { userId: "u1", characterId: "c1", nome: "Arus" },
  { userId: "u2", characterId: "c2", nome: "Nimb" },
  { userId: "u3", characterId: "c3", nome: "Sszzaas" },
];

const nada = () => {};

export default function DevMesaLootPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 p-8">
      <CatalogoDeItensDatalist />
      <div>
        <h1 className="font-serif text-2xl font-bold text-ink">Baú de espólios</h1>
        <p className="mt-1 text-sm text-inkSoft">
          T$ 100 entre três personagens: 33 pra cada e o resto pro primeiro da ordem de entrada.
        </p>
      </div>

      <section>
        <h2 className="mb-2 font-semibold text-ink">Visão do mestre — baú liberado</h2>
        <BauCard
          bau={bau()}
          itens={ITENS}
          isMestre
          jogadores={JOGADORES}
          temPersonagem
          onPegar={nada}
          onLiberar={nada}
          onAdicionarItem={nada}
          onRemoverItem={nada}
          onDividirTibares={nada}
          onSalvarTibares={nada}
          onApagar={nada}
        />
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-ink">Visão do mestre — ainda fechado e vazio</h2>
        <BauCard
          bau={bau({ id: "b2", nome: "Tesouro do dragão", tibares: 0, visible_to_players: false })}
          itens={[]}
          isMestre
          jogadores={JOGADORES}
          temPersonagem
          onPegar={nada}
          onLiberar={nada}
          onAdicionarItem={nada}
          onRemoverItem={nada}
          onDividirTibares={nada}
          onSalvarTibares={nada}
          onApagar={nada}
        />
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-ink">Visão do jogador</h2>
        <BauCard
          bau={bau()}
          itens={ITENS}
          isMestre={false}
          jogadores={JOGADORES}
          temPersonagem
          nomeDeQuemPegou={(i) => (i.claimed_character_id === "c2" ? "Nimb" : null)}
          onPegar={nada}
        />
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-ink">Jogador sem personagem na mesa</h2>
        <BauCard
          bau={bau()}
          itens={ITENS}
          isMestre={false}
          jogadores={JOGADORES}
          temPersonagem={false}
          onPegar={nada}
        />
      </section>
    </main>
  );
}
