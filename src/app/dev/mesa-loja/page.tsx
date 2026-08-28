"use client";

// ============================================================
// Playground das lojas da mesa (apenas DEV)
// ============================================================
// Os estados do card lado a lado, nas duas visões, sem Supabase de pé. As
// ações só logam no console — quem mexe em dinheiro é o RPC.
// Rota: /dev/mesa-loja — pode ser apagada quando não precisar mais.

import { CatalogoDeItensDatalist } from "@/components/mesa/BauCard";
import { LojaCard } from "@/components/mesa/LojaCard";
import { VenderPanel } from "@/components/mesa/VenderPanel";
import type { ItemDaLoja, ItemVendavel, Loja } from "@/lib/mesa/loja";

const AGORA = "2026-08-29T20:00:00Z";

const loja = (over: Partial<Loja> = {}): Loja => ({
  id: "l1",
  mesa_id: "m1",
  nome: "Ferreiro de Valkaria",
  descricao: "Armas e armaduras, sem perguntas sobre a procedência.",
  aberta: true,
  taxa_recompra: 50,
  created_at: AGORA,
  updated_at: AGORA,
  ...over,
});

const item = (over: Partial<ItemDaLoja> = {}): ItemDaLoja => ({
  id: "i1",
  shop_id: "l1",
  item_nome: "Espada Longa",
  preco_centavos: 1500,
  estoque: 2,
  created_at: AGORA,
  ...over,
});

const PRATELEIRA: ItemDaLoja[] = [
  item(),
  item({ id: "i2", item_nome: "Tocha", preco_centavos: 10, estoque: null }),
  item({ id: "i3", item_nome: "Armadura Completa", preco_centavos: 300000, estoque: 1 }),
  item({ id: "i4", item_nome: "Adaga", preco_centavos: 200, estoque: 0 }),
];

const MOCHILA: ItemVendavel[] = [
  { instanceId: "a", nome: "Espada Longa", precoCentavos: 1500 },
  { instanceId: "b", nome: "Adaga", precoCentavos: 200 },
  { instanceId: "c", nome: "Adaga", precoCentavos: 200 },
  { instanceId: "d", nome: "Tocha", precoCentavos: 10 },
  { instanceId: "e", nome: "Lembrança da vovó", precoCentavos: null },
];

const nada = () => {};

export default function DevLojaPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-8 p-8">
      <section className="flex flex-col gap-2">
        <h2 className="font-serif text-lg font-bold text-ink">Jogador · loja aberta, T$ 40</h2>
        <p className="text-sm text-inkSoft">
          A espada cabe no bolso; a armadura completa não; a adaga está esgotada.
        </p>
        <LojaCard
          loja={loja()}
          itens={PRATELEIRA}
          isMestre={false}
          temPersonagem
          tibaresDoJogador={40}
          onComprar={nada}
        />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-serif text-lg font-bold text-ink">Jogador · vender</h2>
        <VenderPanel loja={loja()} itens={MOCHILA} tibares={40} onVender={nada} />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-serif text-lg font-bold text-ink">Jogador · loja fechada</h2>
        <LojaCard
          loja={loja({ aberta: false })}
          itens={PRATELEIRA}
          isMestre={false}
          temPersonagem
          tibaresDoJogador={40}
          onComprar={nada}
        />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-serif text-lg font-bold text-ink">Jogador · sem personagem</h2>
        <LojaCard
          loja={loja()}
          itens={[item()]}
          isMestre={false}
          temPersonagem={false}
          tibaresDoJogador={0}
          onComprar={nada}
        />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-serif text-lg font-bold text-ink">Mestre · montando a prateleira</h2>
        <LojaCard
          loja={loja({ aberta: false })}
          itens={PRATELEIRA}
          isMestre
          temPersonagem={false}
          tibaresDoJogador={0}
          onComprar={nada}
          onAbrir={nada}
          onAdicionarItem={nada}
          onEditarItem={nada}
          onRemoverItem={nada}
          onSalvarTaxa={nada}
          onApagar={nada}
        />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-serif text-lg font-bold text-ink">Mestre · loja vazia e aberta</h2>
        <LojaCard
          loja={loja({ nome: "Boticário", descricao: "", aberta: true, taxa_recompra: 30 })}
          itens={[]}
          isMestre
          temPersonagem={false}
          tibaresDoJogador={0}
          onComprar={nada}
          onAbrir={nada}
          onAdicionarItem={nada}
          onEditarItem={nada}
          onRemoverItem={nada}
          onSalvarTaxa={nada}
          onApagar={nada}
        />
      </section>

      <CatalogoDeItensDatalist />
    </main>
  );
}
