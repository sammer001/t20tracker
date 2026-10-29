-- Preços conferidos com o livro (Itens Gerais). A migração de seed
-- (20260829120000) é regerada, mas bancos que já a aplicaram precisam disto.
update public.item_precos set preco_centavos = 500 where nome = 'Símbolo Sagrado';
update public.item_precos set preco_centavos = 3500 where nome = 'Instrumento Musical';
update public.item_precos set preco_centavos = 200 where nome = 'Mochila';
