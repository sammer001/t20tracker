-- ============================================================
-- MONSTROS NA INICIATIVA — PV, PM, Defesa e Ataque on demand
-- ============================================================
-- Até aqui, um monstro na ordem de turno era só nome + valor: pra saber
-- quantos PV faltavam, o mestre tinha que anotar em outro lugar. Agora a
-- própria entrada carrega o bloco de status, e vira o mesmo tipo de card que
-- os jogadores já têm na sala (barra de PV/PM ajustável).
--
-- Fica tudo nulo pra entradas de jogador (character_id/user_id preenchidos):
-- a ficha deles é quem manda em PV/PM, e `definir_vitais` já cuida disso.
alter table public.mesa_iniciativa_entradas
  add column pv_atual int,
  add column pv_max   int check (pv_max is null or pv_max >= 0),
  add column pm_atual int,
  add column pm_max   int check (pm_max is null or pm_max >= 0),
  add column defesa   int check (defesa is null or defesa between 0 and 99),
  add column ataque   text check (ataque is null or char_length(ataque) <= 120);

-- RLS já cobre: só o mestre insere/atualiza linha de iniciativa (ver
-- 20260827220000_mesa_iniciativa.sql), então ajustar PV/PM de monstro passa
-- direto pela policy existente — sem RPC própria, diferente de
-- `definir_vitais` (que protege a ficha do jogador de qualquer um da mesa).
