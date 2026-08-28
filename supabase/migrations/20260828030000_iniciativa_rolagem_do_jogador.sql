-- ============================================================
-- INICIATIVA ROLADA PELO JOGADOR
-- ============================================================
-- Antes só o mestre montava a ordem, com 1d20 puro — o que ignora o
-- modificador de Iniciativa da ficha (treinamento, DES, itens, poderes) e
-- portanto não era a iniciativa de ninguém.
--
-- Agora o jogador rola a própria, e a rolagem guarda as duas parcelas: `dado`
-- (o d20) e `bonus` (o modificador que veio do motor). Com as duas à vista,
-- a mesa inteira confere a conta — que é o que torna a rolagem confiável numa
-- mesa de amigos, mais do que qualquer travamento.
--
-- Nulos nas duas colunas = linha posta na mão pelo mestre (monstro, PdM, ou o
-- jogador que não estava on-line na hora).
alter table public.mesa_iniciativa_entradas
  add column dado  int check (dado between 1 and 20),
  add column bonus int check (bonus between -20 and 60);

-- Um jogador tem UMA linha por mesa: rolar de novo substitui a anterior (a
-- rota confere se o combate já começou antes de deixar). O índice único é o
-- que garante isso mesmo se duas abas clicarem junto.
create unique index mesa_iniciativa_entradas_um_por_jogador
  on public.mesa_iniciativa_entradas (mesa_id, user_id)
  where user_id is not null;
