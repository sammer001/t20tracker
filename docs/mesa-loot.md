# Espólios — loot fase 1

Implementa a fase 1 da seção 3 da spec: baú compartilhado, com liberação
controlada pelo mestre, botão "Pegar" e divisão de tibares. Need/greed (fase 2)
continua fora.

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

## Limites conhecidos

- **Pegar leva a pilha inteira.** "Pegar 2 de 5" exigiria dividir a linha em
  duas dentro da mesma transação; fase 1 não precisa disso.
- **Não há desfazer.** Item pego vai pra mochila e o baú marca `claimed_by`;
  devolver é manual (o mestre remove da ficha, o jogador tira da mochila).
- **Sem realtime.** O baú não se atualiza sozinho na tela dos outros — quem
  chega atrasado descobre no clique, com a mensagem de "já foi". O canal
  `mesa:<id>` da presença é o caminho natural pra isso na fase 2, junto do
  need/greed.
- **Drag-and-drop não existe**, como a spec pede: o botão é o caminho
  principal, e arrastar fica pro enfeite de desktop depois.
- **Nome do item é a chave.** Se um item for renomeado no catálogo, baús antigos
  ficam com um nome que a ficha não resolve mais. Um alias em
  `ITEM_NAME_ALIASES` cobre; vale lembrar disso ao mexer no catálogo.

## Playground

`/dev/mesa-loot` mostra o baú nos quatro estados (mestre liberado, mestre
fechado e vazio, jogador, jogador sem personagem) sem Supabase de pé.
