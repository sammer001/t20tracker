# Iniciativa — ordem de turno compartilhada

Última ferramenta da bancada do mestre (seção 2 da spec). Uma lista por mesa,
montada pelo mestre e vista ao vivo por todo mundo.

## O que existe

Em `/mesas/[id]/iniciativa`: a ordem, quem joga agora, a rodada, e — pro mestre
— passar/voltar turno, editar valores, tirar gente da lista e encerrar o
combate.

**Quem rola é o jogador.** Cada um clica em "Rolar minha iniciativa" e o
resultado aparece na mesa na hora (realtime). Monstros e ausentes entram pela
mão do mestre, com o botão "Preencher quem faltou (d20 puro)" — que nunca
sobrescreve quem já rolou.

Ordenação: maior iniciativa primeiro, empate desempatado por quem entrou antes
na lista. Determinístico de propósito — a ordem não pode dançar entre dois
renders nem discordar do que o banco fez.

Passar do último volta ao primeiro e sobe a rodada; voltar do primeiro desce
(nunca abaixo de 1). Se a entrada que estava jogando some no meio do combate, o
turno vai pro topo em vez de travar.

Quando há combate rolando, a sala mostra um atalho "Combate em andamento" pra
mesa inteira — mestre incluído, porque é a tela que todo mundo fica olhando
durante a luta.

## O cabo solto do loot, amarrado

A spec manda o resto da divisão de tibares ir pro **primeiro na ordem de
iniciativa**, caindo pra ordem de entrada na campanha quando não há iniciativa
definida. Até agora só existia o fallback. Agora `dividir_tibares_do_loot()`
ordena por iniciativa (via `left join lateral` nas entradas, casando por
`character_id` ou `user_id`) e cai pra `joined_at` pra quem está fora do
combate — que também é o desempate dentro da iniciativa.

A previsão da tela (`ordenarJogadoresPorIniciativa`) espelha esse `ORDER BY`,
pra a frase "Fulano leva T$ 34, com o resto" apontar a pessoa certa antes do
clique. Os dois lados têm teste.

## Por que a rolagem do jogador não é um RPC

O número não é 1d20: é 1d20 + o modificador da perícia **Iniciativa**, que sai
do motor (treinamento, DES, itens equipados, poderes, tamanho). O motor é
TypeScript, então quem rola é a rota `POST /api/mesas/[id]/iniciativa`, no
servidor Node — não o banco (que não sabe calcular perícia) e não o cliente
(que é parte interessada). O cliente só pede pra rolar: não manda dado nem
bônus.

Pra isso, o corpo de `useDerivedCharacter` virou `derivarDeFatias()`, uma função
pura, e `derivarFichaSalva()` faz fora do navegador o que `hydrateFromDb` +
`useDerivedCharacter` fazem juntos. Reimplementar a regra de perícia no servidor
seria a maneira certa de as duas contas divergirem com o tempo.

A entrada guarda `dado` e `bonus` separados, e a lista mostra "d20 14 +7" ao
lado do total. Numa mesa de amigos, o que sustenta uma rolagem não é
travamento — é a mesa inteira vendo a conta. Um bônus estranho salta aos olhos
do mestre, que pode corrigir o valor na mão.

Uma consequência de derivar a ficha "parada": **bônus condicional que depende de
toggle não entra** (a ficha aberta tem chaves como Fúria e mira que o servidor
não conhece). Se um poder desses valer na iniciativa, o mestre ajusta o número.

Rolar de novo substitui a própria linha, mas só **antes de o combate começar**
(`turno_de` nulo) — depois disso, quem chega entra pela mão do mestre, no lugar
que ele decidir.

## Segurança

| Tabela | Lê | Escreve |
|---|---|---|
| `mesa_iniciativa` | qualquer membro | só o mestre |
| `mesa_iniciativa_entradas` | qualquer membro | só o mestre (o jogador passa pela rota, que roda no servidor) |

Aqui não há RPC: a escrita vai direta com RLS porque não existe regra de
negócio no meio — quem decide ordem e turno é lógica pura no cliente, e o banco
só guarda. É diferente do loot, onde pegar um item mexe na ficha de alguém.
`tests/integration/mesa-iniciativa.test.ts` prova que jogador lê e não escreve,
que estranho não vê, e que o resto da divisão segue a iniciativa.

## Limites conhecidos

- **O d20 do mestre continua puro.** "Preencher quem faltou" não soma bônus
  nenhum: serve pra monstro e pra quem não está on-line. O número dá pra
  ajustar na mão depois.
- **Uma lista por mesa.** Não dá pra guardar a ordem de dois combates ao mesmo
  tempo; encerrar limpa tudo.
- **Sem condições nem contadores** (envenenado, concentração, N rodadas). A
  lista é ordem de turno, não um rastreador de efeitos.

## Estado no banco

Aplicada no projeto de produção (`t20tracker`) em 28/08/2026, pelo conector do
Supabase. Verificado depois: RLS ligada em todas as tabelas novas, policies no
número esperado e as funções com `anon` sem EXECUTE.

## Playground

`/dev/mesa-iniciativa` mostra as duas visões e o estado sem combate.
