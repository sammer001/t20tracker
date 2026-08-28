// Gera a migração com os preços do catálogo estático.
//
// Por que o banco precisa saber preço: a loja da mesa deixa o jogador VENDER
// o que está na mochila, e o valor de venda não pode vir do cliente (seria
// digitar o próprio saldo). O catálogo, porém, mora em TypeScript
// (lib/constants/items.ts) — então ele é espelhado no Postgres por este
// script, e um teste (precosDoCatalogo.test.ts) falha se os dois divergirem.
//
//   npx tsx scripts/gerarPrecosDoCatalogo.ts
//
// Regerar quando o catálogo mudar de preço ou ganhar item: o comando reescreve
// a migração de seed inteira, que é idempotente (on conflict do update).

import { writeFileSync } from "node:fs";
import { CREATION_ITEMS } from "../src/lib/constants/items";
import { precoEmCentavos } from "../src/lib/mesa/loja";

const DESTINO = "supabase/migrations/20260829120000_precos_do_catalogo.sql";

const linhas = Object.values(CREATION_ITEMS)
  .map((item) => ({ nome: item.name, centavos: precoEmCentavos(item.price) }))
  .filter((l) => l.centavos !== null)
  .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
  .map((l) => `  (${aspas(l.nome)}, ${l.centavos})`);

function aspas(texto: string) {
  return `'${texto.replace(/'/g, "''")}'`;
}

const sql = `-- ============================================================
-- PREÇOS DO CATÁLOGO — espelho de lib/constants/items.ts
-- ============================================================
-- GERADO por scripts/gerarPrecosDoCatalogo.ts. Não editar à mão: rode o
-- script de novo depois de mexer no catálogo.
--
-- Por que existe: a loja da mesa deixa o jogador vender item da mochila, e o
-- valor não pode vir do cliente. O catálogo vive em TypeScript, então o preço
-- é espelhado aqui — em CENTAVOS de tibar, porque o livro tem itens de T$ 0,1
-- e a carteira do personagem é inteira (ver lib/character/tibares.ts).
--
-- Leitura livre pra quem está logado: é tabela de regra, igual ao livro.

create table if not exists public.item_precos (
  nome            text primary key,
  preco_centavos  int not null check (preco_centavos >= 0)
);

alter table public.item_precos enable row level security;

drop policy if exists "item_precos_select" on public.item_precos;
create policy "item_precos_select" on public.item_precos for select
  to authenticated using (true);
-- Sem policy de escrita: só migração (e service_role) mexe aqui.

insert into public.item_precos (nome, preco_centavos) values
${linhas.join(",\n")}
on conflict (nome) do update set preco_centavos = excluded.preco_centavos;
`;

writeFileSync(DESTINO, sql);
console.log(`${linhas.length} itens → ${DESTINO}`);
