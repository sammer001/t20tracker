-- ============================================================
-- CATÁLOGO DA CAMPANHA — quais livros valem nesta mesa
-- ============================================================
-- Até aqui o filtro de conteúdo era só por USUÁRIO (user_entitlements: os
-- livros que a pessoa tem). Falta o outro eixo, que é decisão do mestre: o que
-- vale NESTA campanha. "Só Livro Básico" é regra que mestre usa desde a
-- primeira sessão, e não tem nada a ver com quem comprou o quê.
--
-- O que o jogador vê ao criar um personagem pela sala é a INTERSEÇÃO dos dois:
-- ter o livro não obriga o mestre a aceitá-lo, e o mestre liberar não dá o
-- livro pra quem não tem.
--
-- null (o padrão) = mesa sem restrição, vale tudo o que o jogador tiver. É
-- diferente de array vazio, que seria "nada permitido" — por isso nullable, e
-- não `default '{}'`.
alter table public.mesa_settings
  add column livros_permitidos text[];
