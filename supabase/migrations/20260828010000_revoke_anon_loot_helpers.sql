-- Fecha uma brecha de superfície aberta pela migração do loot: pode_ver_loot()
-- e e_mestre_do_loot() são helpers das POLICIES, mas nasceram executáveis pelo
-- role `anon` via /rest/v1/rpc/... (o revoke da migração original cobriu só os
-- RPCs de ação). Sem login elas respondem sempre false — auth.uid() é null e
-- is_mesa_member cai —, então não vazavam nada; mesmo assim, endpoint que não
-- serve a ninguém não fica de pé.
--
-- `authenticated` continua com EXECUTE de propósito: as policies de
-- mesa_loot_items chamam essas funções em nome de quem faz a consulta, e sem o
-- grant toda leitura do baú viraria permission denied. É o mesmo desenho de
-- is_mesa_member/is_mesa_mestre (ver revoke_anon_execute_mesa_functions).
revoke execute on function public.pode_ver_loot(uuid)    from public, anon;
revoke execute on function public.e_mestre_do_loot(uuid) from public, anon;
grant  execute on function public.pode_ver_loot(uuid)    to authenticated;
grant  execute on function public.e_mestre_do_loot(uuid) to authenticated;
