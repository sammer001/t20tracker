-- ============================================================
-- ROTEIRO DE RLS DA FORJA — conferência manual
-- ============================================================
-- Não roda no CI (o CI não tem Postgres). Serve para repetir a conferência
-- das permissões da Forja num Postgres local, sem Supabase:
--
--   createdb forja_rls
--   psql -d forja_rls -f supabase/roteiros/stub_auth.sql
--   for f in 20260608220715_mesas_tables 20260608221254_mesas_policies \
--            20260608223251_mesas_functions 20260609100000_harden_mesa_members \
--            20260724100000_entitlements_homebrew 20260930120000_forja; do
--     psql -d forja_rls -v ON_ERROR_STOP=1 -f supabase/migrations/$f.sql
--   done
--   psql -d forja_rls -f supabase/roteiros/forja_rls.sql
--
-- Usuários: …a = mestre da mesa, …b = jogador da mesa, …c = de fora.
-- Cada bloco diz o que deve acontecer; os ERROR esperados estão no título.

\set ON_ERROR_STOP 0
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c');
insert into public.mesas (id,name,mestre_id,invite_code) values ('11111111-1111-1111-1111-111111111111','Mesa','00000000-0000-0000-0000-00000000000a','ABC');
insert into public.mesa_members (mesa_id,user_id,role) values ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-00000000000a','mestre'),('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-00000000000b','jogador');
create or replace function pg_temp.como(u text) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub', u, false); perform set_config('role','authenticated',false); end $$;
\echo '--- 1. jogador cria o proprio (ok) e tenta criar em nome do mestre (falha)'
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into public.homebrew_content (id,owner_id,kind,name,payload,version) values ('22222222-2222-2222-2222-222222222222','00000000-0000-0000-0000-00000000000b','poder','Poder J','{"grants":[]}',99);
select version as "versao forcada 99 vira" from public.homebrew_content where id='22222222-2222-2222-2222-222222222222';
insert into public.homebrew_content (owner_id,kind,name) values ('00000000-0000-0000-0000-00000000000a','poder','Falso');
\echo '--- 2. de fora nao ve'
reset role; select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select count(*) as "fora ve" from public.homebrew_content;
\echo '--- 3. de fora nao propoe'
select public.forja_propor('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222');
\echo '--- 4. jogador propoe o seu (proposto); mestre ainda nao'
reset role; select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select public.forja_propor('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222') as status;
\echo '--- 5. insert/update direto na relacao (negado)'
insert into public.mesa_homebrew (mesa_id,homebrew_id,status,proposto_por) values ('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222','aprovado','00000000-0000-0000-0000-00000000000b');
update public.mesa_homebrew set status='aprovado';
\echo '--- 6. jogador nao decide'
select public.forja_decidir('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222',true);
\echo '--- 7. mestre ve o conteudo proposto; aprova'
reset role; select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select name as "mestre ve" from public.homebrew_content;
select public.forja_decidir('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222',true);
select status, versao_aprovada, decidido_por is not null as decidido from public.mesa_homebrew;
\echo '--- 8. mestre nao edita conteudo alheio'
update public.homebrew_content set name='Hack';
select name from public.homebrew_content;
\echo '--- 9. jogador edita: versao 2, volta para proposto, versao_aprovada 1'
reset role; select pg_temp.como('00000000-0000-0000-0000-00000000000b');
update public.homebrew_content set payload='{"grants":[{"type":"defense","value":1}]}' where id='22222222-2222-2222-2222-222222222222';
update public.homebrew_content set name=name where id='22222222-2222-2222-2222-222222222222';
select version from public.homebrew_content;
select status, versao_aprovada from public.mesa_homebrew;
\echo '--- 10. trocar tipo / dono falha'
update public.homebrew_content set kind='item';
update public.homebrew_content set owner_id='00000000-0000-0000-0000-00000000000a';
\echo '--- 11. mestre propoe o proprio: aprovado direto; recusa v2 do jogador mantendo v1'
reset role; select pg_temp.como('00000000-0000-0000-0000-00000000000a');
insert into public.homebrew_content (id,owner_id,kind,name) values ('33333333-3333-3333-3333-333333333333','00000000-0000-0000-0000-00000000000a','item','Item M');
select public.forja_propor('11111111-1111-1111-1111-111111111111','33333333-3333-3333-3333-333333333333') as status;
select public.forja_decidir('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222',false);
select homebrew_id, status, versao_aprovada from public.mesa_homebrew order by homebrew_id;
\echo '--- 12. jogador ve o item do mestre (aprovado na mesa)'
reset role; select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select name from public.homebrew_content order by name;
\echo '--- 13. de fora nao retira; jogador nao retira o do mestre; jogador retira o seu'
reset role; select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select public.forja_retirar('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222');
reset role; select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select public.forja_retirar('11111111-1111-1111-1111-111111111111','33333333-3333-3333-3333-333333333333');
select public.forja_retirar('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222');
select count(*) as "relacoes restantes" from public.mesa_homebrew;
\echo '--- 14. anon nao executa'
reset role; set role anon;
select public.forja_propor('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222');
\echo '--- 15. payload grande demais'
reset role; select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into public.homebrew_content (owner_id,kind,name,payload) values ('00000000-0000-0000-0000-00000000000b','poder','Grande', jsonb_build_object('x', repeat(md5(random()::text), 2000)));
