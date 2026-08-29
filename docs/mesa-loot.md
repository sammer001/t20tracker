# Espólios — loot fase 1

Implementa a seção 3 da spec inteira: **fase 1** (baú compartilhado, liberação
pelo mestre, botão "Pegar", divisão de tibares) e **fase 2** (need/greed ao
vivo).

## A fronteira, resolvida

Era o que travava a feature: o baú é da **mesa** (Supabase, com RLS) e a
mochila é do **personagem** (tabelas do Prisma). A saída não foi sincronizar
dois mundos — foi notar que eles moram no **mesmo Postgres**. Então "pegar um
item" é uma função `SECURITY DEFINER` (`pegar_item_do_loot`) que faz as duas
escritas na mesma transação, no mesmo padrão de `join_mesa`/`set_my_character`.
O cliente nunca escreve na mochila.

Detalhe que decidiu o formato dos dados: a mochila que a ficha mostra **não é**
`character_inventory` — é `characters.creation_state -> creationInventory`, uma
lista de refs `{name, instanceId}` contra o catálogo estático
(`lib/constants/items.ts`), e o dinheiro é `creation_state -> tibares`. Por isso
o baú guarda o **nome do item do catálogo**, não uma FK pra `items`, e a tela só
aceita nome que exista no catálogo (`itemExisteNoCatalogo`) — item que a ficha
não saiba reidratar não entra no baú.

Pegar leva a pilha inteira (`quantidade`) e gera uma ref por unidade, cada uma
com `instanceId` próprio prefixado com `loot-` — dá pra rastrear no JSON de onde
o item veio.

## Corrida entre dois jogadores

O `select … for update` na linha do item é o que impede duas pessoas levarem a
mesma espada ao clicar junto: a segunda transação espera, relê `claimed_by` e
recebe `item_ja_pego`, que a tela traduz para "alguém pegou esse item primeiro"
e recarrega o baú. Tem teste de integração pra isso.

## Divisão dos tibares

Divisão inteira entre os jogadores **com personagem na mesa**; o resto vai pro
primeiro. Quem é o primeiro: a spec manda usar a ordem de iniciativa e, na falta
dela (ainda não existe), a ordem de entrada na campanha — `joined_at`, que é a
mesma ordem que `get_mesa_roster` já devolve, então a previsão da tela bate com
o que o banco faz.

A regra existe duas vezes de propósito: `dividir_tibares_do_loot()` **executa**
(transação, autorização) e `dividirTibares()` **prevê**, pro mestre ler "cada um
leva T$ 33 — Ana leva T$ 34, com o resto da divisão" antes de clicar, e pra tela
dizer quem levou o resto depois. Os testes unitários fixam a mesma regra dos
dois lados. A divisão soma ao dinheiro que o personagem já tinha, nunca
substitui.

## Quem vê o quê

| Tabela | Lê | Escreve |
|---|---|---|
| `mesa_loot_containers` | mestre sempre; jogador só quando `visible_to_players` | só o mestre |
| `mesa_loot_items` | mesma visibilidade do baú | só o mestre (o jogador passa por `pegar_item_do_loot`) |

Além da RLS, a tela esconde do jogador o baú liberado **e vazio**
(`bauVisivelPara`): baú anunciado sem nada dentro é provocação. O mesmo cálculo
decide se a sala mostra o atalho "Espólios" pra quem não é mestre — o atalho e a
tela nunca discordam porque é a mesma função.

`tests/integration/mesa-loot.test.ts` prova pelo Data API: jogador não vê baú
fechado, não marca item como pego na mão, não zera tibares, não divide o baú;
estranho não vê nem cria nada; e o item some do baú e aparece na mochila certa.
Rodam com `npm run test:int` (precisam de Supabase de pé).

## Need/greed (fase 2)

O mestre marca um item como disputado ("Disputar") e abre a votação. Cada
jogador com personagem na mesa escolhe **Preciso** (need), **Cobiço** (greed) ou
**Passo**. Hierarquia: need ganha de greed, sempre; dentro do grupo vencedor
decide o maior d100.

Três decisões que valem registro:

1. **O d100 sai do servidor**, no instante do voto (`votar_na_disputa`). Rolagem
   no cliente é um número que o próprio interessado escolhe — não é sorteio, é
   confiança. O voto também não se troca: o dado já saiu.
2. **Empate desempata só entre os empatados.** A re-rolagem acontece dentro do
   grupo que empatou no topo, e a comparação seguinte é só entre eles. Comparar
   a rolagem nova contra o grupo inteiro deixaria um terceiro — que tinha
   rolagem alta mas já havia perdido o topo — ganhar do desempate. Vale nos dois
   lados: no SQL (`v_chaveia`) e no espelho de tela (`resolverDisputa`), com
   teste dos dois.
3. **Não existe cron.** O prazo é uma coluna; quem encerra é o primeiro cliente
   cujo relógio estoura, e `encerrar_disputa()` reconfere no banco (prazo
   vencido, todos votaram, ou é o mestre encerrando na mão). Chamada fora de
   hora não encerra nada, e encerrar duas vezes não entrega o item duas vezes.

Quem não votou até o prazo conta como passe — inclusive quem caiu da sessão. O
timer é o `need_greed_timeout_seconds` das configurações da mesa, que até agora
estava guardado sem uso; `null` ali significa "sem timer", e aí a votação fecha
quando todos votam ou quando o mestre encerra.

Ninguém escreve em `mesa_loot_disputes`/`mesa_loot_votes` pelo Data API — as
tabelas não têm policy de insert/update, só leitura. Toda escrita passa pelos
RPCs.

Item em disputa não pode ser pego por fora da votação (`item_em_disputa`), e um
resultado "ninguém quis" devolve o item pra prateleira: a tela continua
mostrando o placar da votação, mas o botão "Pegar" volta.

## Tempo real

As quatro tabelas do loot entram na publicação `supabase_realtime`, e
`useLootAoVivo` recarrega o baú quando qualquer uma muda — respeitando RLS, então
cada cliente só é avisado do que já podia ler. É o que faz a votação existir
como votação (o card aparece pros outros sem F5) e o que resolve o "quem chega
atrasado só descobre no clique" que era o limite da fase 1.

## Um susto do linter, registrado

Ao aplicar em produção, o advisor de segurança do Supabase apontou que
`pode_ver_loot()` e `e_mestre_do_loot()` — os helpers das policies — nasceram
executáveis pelo role `anon` via `/rest/v1/rpc/...`. O `revoke` da migração
original cobriu só os RPCs de ação e esqueceu dos dois. Sem login elas
respondem sempre `false` (`auth.uid()` é null e `is_mesa_member` cai), então
não havia vazamento; ainda assim, endpoint que não serve a ninguém não fica de
pé — `revoke_anon_loot_helpers` fecha isso. `authenticated` mantém o EXECUTE de
propósito: as policies chamam essas funções em nome de quem consulta, e sem o
grant toda leitura do baú viraria permission denied.

## Limites conhecidos

- **Pegar leva a pilha inteira.** "Pegar 2 de 5" exigiria dividir a linha em
  duas dentro da mesma transação; fase 1 não precisa disso.
- **Não há desfazer.** Item pego vai pra mochila e o baú marca `claimed_by`;
  devolver é manual (o mestre remove da ficha, o jogador tira da mochila).
- **O realtime depende da publicação `supabase_realtime`.** A migração adiciona
  as tabelas se ela existir; num self-hosted sem ela, a tela não quebra — só
  volta a depender de recarregar.
- **A votação não avisa fora da tela do baú.** Quem está na ficha não vê que
  abriram disputa; a presença sabe que a pessoa está on-line, mas não há
  notificação. Um aviso na sala é o próximo passo natural.
- **Drag-and-drop não existe**, como a spec pede: o botão é o caminho
  principal, e arrastar fica pro enfeite de desktop depois.
- **Nome do item é a chave.** Se um item for renomeado no catálogo, baús antigos
  ficam com um nome que a ficha não resolve mais. Um alias em
  `ITEM_NAME_ALIASES` cobre; vale lembrar disso ao mexer no catálogo.

## Baú de escolha (recompensa de quest)

"Cada um escolhe um item, e o escolhido some pro próximo" já era metade do baú
desde a fase 1: `claimed_by` mais o `for update` na linha do item fazem
exatamente isso. O que faltava era o **teto por pessoa** — sem ele, o primeiro
a clicar leva a recompensa inteira.

### Uma coluna, não duas

`mesa_loot_containers.limite_por_jogador`:

- **`null` = baú livre** (o de sempre): pega à vontade, need/greed disponível;
- **`N` = recompensa**: cada jogador leva no máximo N itens **deste** baú, e
  disputa não se abre.

A alternativa óbvia era `modo text` + `limite int`, mas isso admite estado
inválido (`modo='escolha'` com limite nulo) que alguém teria que defender em
todo lugar que lê a coluna. Aqui **o limite é o modo**, e não existe combinação
impossível de representar.

Um terceiro modo "disputa" chegou a ser cogitado e não existe: need/greed já
vive **por item** dentro do baú livre, então um modo exclusivo só serviria pra
*remover* a opção de pegar direto — nada que alguém tenha pedido.

### Por que a contagem trava o baú

A trava na linha do **item** não basta: duas abas pegando itens **diferentes**
do mesmo baú travam linhas diferentes, cada uma conta zero escolhas, e as duas
passam — o jogador leva dois. Então, **só quando há limite**, a contagem
acontece com a linha do **baú** travada: quem chegar depois espera e reconta com
a escolha anterior já registrada. Baú livre segue sem serialização nenhuma, como
antes.

### Disputa e escolha não convivem

`abrir_disputa()` recusa com `bau_de_escolha` num baú limitado. São dois jeitos
de resolver a mesma briga — "role o dado" e "cada um pega o seu" — e ligar os
dois no mesmo baú produz a pergunta sem resposta: disputar um item que já seria
seu por direito de vez?

### O que a fase A **não** faz

Não há **rodízio**: não existe "vez de fulano", ninguém é obrigado a esperar, e
quem chegar primeiro escolhe primeiro. O teto impede o acidente (alguém levar
tudo), que é o problema real numa mesa em call; ordem formal de escolha —
com passar a vez, pular quem está offline e o mestre forçando o andamento — é a
fase B, e custa mais ou menos um need/greed.

O mestre pode **apertar o limite** depois que alguém já pegou mais do que o novo
teto. Ninguém perde o que levou: a pessoa só não pega mais nada (a conta é
`>= limite`, e a tela mostra zero em vez de número negativo).

## Baú liberado e vazio

`bauVisivelPara()` esconde do jogador o baú que não tem nada dentro, mesmo
liberado. A regra é boa (não anunciar prateleira vazia) e produziu um bug de
uso: o mestre criou um baú, clicou em "Liberado", olhou a tela do jogador, não
viu nada e concluiu que a feature estava quebrada. Estava certa — o baú não
tinha item nem tibar.

O que faltava era a tela do mestre **dizer isso**. Agora um baú liberado e
vazio mostra o aviso pra ele, e só pra ele: `liberadoMasVazio()` é verdadeira
exatamente quando `bauVisivelPara()` é falsa pro jogador, e há teste fixando
esse par.

O mesmo vale depois que todo mundo se serve: baú sem item disponível volta a
sumir da tela dos jogadores.

A mensagem de lista vazia do jogador também mudou. Dizia "o mestre ainda não
liberou nenhum espólio", o que podia ser mentira — pode haver baú liberado que
não chega até ele. Agora diz só "nada pra pegar por aqui ainda", que é o que a
tela realmente sabe.

## Estado no banco

Aplicada no projeto de produção (`t20tracker`) em 28/08/2026, pelo conector do
Supabase. Verificado depois: RLS ligada em todas as tabelas novas, policies no
número esperado e as funções com `anon` sem EXECUTE.

## Playground

`/dev/mesa-loot` mostra o baú em todos os estados sem Supabase de pé: mestre
liberado, mestre fechado e vazio, jogador, jogador sem personagem, e os três da
recompensa de quest (antes de escolher, depois de escolher, e a visão do
mestre).
