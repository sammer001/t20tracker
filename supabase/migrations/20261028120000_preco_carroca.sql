-- Carroça passa a custar T$ 30 (conferido com o livro; antes estava T$ 100).
-- A migração de seed (20260829120000) é regerada para refletir o catálogo,
-- mas bancos que já a aplicaram precisam deste ajuste.
update public.item_precos set preco_centavos = 3000 where nome = 'Carroça';
