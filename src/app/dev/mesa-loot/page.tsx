"use client";

// ============================================================
// Playground do baú de espólios (apenas DEV)
// ============================================================
// Todos os estados do baú lado a lado, nas duas visões, sem Supabase de pé.
// As ações só logam no console — quem move item de verdade é o RPC.
// Rota: /dev/mesa-loot — pode ser apagada quando não precisar mais.

import { BauCard, CatalogoDeItensDatalist } from "@/components/mesa/BauCard";
import { DisputaPanel } from "@/components/mesa/DisputaPanel";
import type { BauDeEspolios, ItemDoBau, JogadorDaDivisao } from "@/lib/mesa/loot";
import type { Disputa, VotoDaDisputa } from "@/lib/mesa/needGreed";

const AGORA = "2026-08-27T20:00:00Z";

const bau = (over: Partial<BauDeEspolios> = {}): BauDeEspolios => ({
  id: "b1",
  mesa_id: "m1",
  nome: "Espólios do covil",
  tibares: 100,
  visible_to_players: true,
  limite_por_jogador: null,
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

const disputa = (over: Partial<Disputa> = {}): Disputa => ({
  id: "d1",
  item_id: "i1",
  container_id: "b1",
  status: "aberta",
  // Longe o suficiente pra não encerrar sozinho enquanto se olha a tela.
  prazo: new Date(Date.now() + 25_000).toISOString(),
  vencedor_user_id: null,
  vencedor_character_id: null,
  desfecho: null,
  created_at: AGORA,
  encerrada_em: null,
  ...over,
});

const votoDe = (
  user_id: string,
  escolha: VotoDaDisputa["escolha"],
  rolagem: number | null,
  desempate: number | null = null
): VotoDaDisputa => ({
  id: `v-${user_id}`,
  dispute_id: "d1",
  user_id,
  character_id: `c-${user_id.slice(1)}`,
  escolha,
  rolagem,
  desempate,
  created_at: AGORA,
});

const ELEGIVEIS = JOGADORES.map((j) => ({ userId: j.userId, nome: j.nome }));
const NOME = (uid: string) => JOGADORES.find((j) => j.userId === uid)?.nome ?? "Alguém";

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
        <h2 className="mb-2 font-semibold text-ink">
          Recompensa de quest — jogador que ainda não escolheu
        </h2>
        <BauCard
          bau={bau({ id: "b4", nome: "Recompensa da quest", tibares: 0, limite_por_jogador: 1 })}
          itens={[item({ id: "r1", item_nome: "Espada Longa" }), item({ id: "r2", item_nome: "Cota de Malha" })]}
          isMestre={false}
          jogadores={JOGADORES}
          temPersonagem
          meuUserId="u1"
          onPegar={nada}
        />
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-ink">
          Recompensa de quest — jogador que já escolheu
        </h2>
        <BauCard
          bau={bau({ id: "b5", nome: "Recompensa da quest", tibares: 0, limite_por_jogador: 1 })}
          itens={[
            item({ id: "r3", item_nome: "Espada Longa", claimed_by: "u1", claimed_character_id: "c1" }),
            item({ id: "r4", item_nome: "Cota de Malha" }),
          ]}
          isMestre={false}
          jogadores={JOGADORES}
          temPersonagem
          meuUserId="u1"
          nomeDeQuemPegou={() => "Arus"}
          onPegar={nada}
        />
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-ink">Recompensa de quest — visão do mestre</h2>
        <BauCard
          bau={bau({ id: "b6", nome: "Recompensa da quest", tibares: 0, limite_por_jogador: 1 })}
          itens={[item({ id: "r5", item_nome: "Espada Longa" })]}
          isMestre
          jogadores={JOGADORES}
          temPersonagem
          meuUserId="u0"
          onPegar={nada}
          onLiberar={nada}
          onDisputar={nada}
          onAdicionarItem={nada}
          onRemoverItem={nada}
          onDividirTibares={nada}
          onSalvarTibares={nada}
          onSalvarLimite={nada}
          onApagar={nada}
        />
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-ink">
          Visão do mestre — liberado e vazio (o jogador não vê)
        </h2>
        <BauCard
          bau={bau({ id: "b7", nome: "Espólios", tibares: 0, visible_to_players: true })}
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
          onSalvarLimite={nada}
          onApagar={nada}
        />
      </section>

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
          onSalvarLimite={nada}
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
          onSalvarLimite={nada}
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
        <h2 className="mb-2 font-semibold text-ink">Votação — ainda não votei</h2>
        <DisputaPanel
          disputa={disputa()}
          votos={[votoDe("u2", "greed", 40)]}
          elegiveis={ELEGIVEIS}
          meuUserId="u1"
          isMestre={false}
          nomePorUsuario={NOME}
          onVotar={nada}
          onEncerrar={nada}
          onCancelar={nada}
        />
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-ink">Votação — já votei, e o mestre acompanha</h2>
        <DisputaPanel
          disputa={disputa({ prazo: null })}
          votos={[votoDe("u1", "need", 88), votoDe("u2", "need", 88)]}
          elegiveis={ELEGIVEIS}
          meuUserId="u1"
          isMestre
          nomePorUsuario={NOME}
          onVotar={nada}
          onEncerrar={nada}
          onCancelar={nada}
        />
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-ink">Votação encerrada — need ganha de greed</h2>
        <DisputaPanel
          disputa={disputa({
            status: "encerrada",
            desfecho: "need",
            vencedor_user_id: "u1",
            vencedor_character_id: "c1",
            encerrada_em: AGORA,
          })}
          votos={[votoDe("u1", "need", 88, 71), votoDe("u2", "need", 88, 30), votoDe("u3", "greed", 99)]}
          elegiveis={ELEGIVEIS}
          meuUserId="u3"
          isMestre={false}
          nomePorUsuario={NOME}
          onVotar={nada}
          onEncerrar={nada}
          onCancelar={nada}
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
