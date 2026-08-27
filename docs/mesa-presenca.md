# Presença na mesa — quem está on-line agora

Complementa a especificação da sala do mestre, que descreve os cards de jogador
mas não diz nada sobre presença. Este documento registra o que foi implementado
e por quê.

## O que aparece na tela

Cada participante do roster (`/mesas/[id]`) carrega um indicador com três
estados:

| Estado | Cor | Significa |
|---|---|---|
| On-line | verde (`ok`) | com a mesa aberta e ativo |
| Ausente | âmbar (`alert1`) | mesa aberta, mas com a aba em segundo plano ou 5 min sem interação |
| Off-line | cinza (`inkSoft/40`) | não está com a sala aberta |

Além do ponto colorido vai o rótulo em texto (cor sozinha não é informação
acessível) e, quando dá, há quanto tempo aquele estado vale — "On-line · há 42
min". No mobile sobra só o ponto; a frase completa continua no `title` e num
`sr-only`, que é o que o leitor de tela anuncia.

O cabeçalho da lista resume tudo em uma linha — "3 de 5 on-line · 1 ausente" —
dentro de um `aria-live="polite"`, pra o mestre não precisar estar olhando pra
lista quando alguém entra ou cai no meio da sessão.

## Como funciona

Presença do Supabase Realtime, canal `mesa:<id>`, chaveado por `user_id`
(`useMesaPresence`). Cada aba publica um meta
`{ user_id, display_name, status, desde }`.

O canal é aberto pelo `MesaSalaProvider`, que mora no **layout raiz** — acima
de todas as rotas. Ele não olha pra URL: o alvo do canal é a *mesa ativa*, um
estado global (`useMesaAtivaStore`) gravado em `sessionStorage`. Quem declara a
mesa ativa é o layout de `/mesas/[id]`, ao montar.

O efeito prático é que a presença não depende de onde a pessoa está no site:
o jogador que abre a própria ficha pelo menu, consulta uma raça no meio da
sessão ou dá F5 continua on-line pro grupo. O provider também é dono do roster,
dos dados da mesa, do `meuUserId` e do `isMestre`, que as telas leem por
`useMesaSala()`.

A presença cai quando — e só quando — deve cair:

| Situação | O que acontece |
|---|---|
| Fecha a aba, cai a internet | o socket morre e o Supabase remove o meta |
| Clica em "sair da sala" | limpa a mesa ativa; de dentro da sala, ainda devolve pra lista de mesas |
| Abre outra mesa | a mesa ativa troca e o canal antigo cai junto |
| Desloga (ou a sessão expira de vez) | sem usuário, larga a mesa ativa |
| Foi removido da mesa | `get_mesa_roster` responde `not_a_member` e a aba larga a sala |

Falha de rede não está nessa lista, de propósito: um blip no `get_mesa_roster`
mantém o último roster conhecido e a mesa ativa. Expulsar alguém da sala por
causa de uma requisição perdida seria pior que o problema
(`ehErroDeNaoMembro`).

Como a presença passa a sobreviver à navegação, ela precisa ficar **visível**
fora da sala: `MesaAtivaBar` é uma faixa fina, logo abaixo do menu, com o nome
da mesa, o resumo de quem está on-line, um link de volta pra sala e o botão de
sair. Dentro da própria sala ela some — ali a página já diz tudo isso.

- **Off-line** é implícito: o Supabase remove o meta quando o socket cai
  (fechou a aba, dormiu o notebook, caiu a internet). Sair da sala chama
  `removeChannel`, que faz o untrack na hora em vez de esperar o socket expirar.
- **Ausente** o servidor não tem como saber: é a própria aba que se marca,
  quando some da tela (`visibilitychange`) ou passa `AUSENTE_APOS_MS` (5 min)
  sem clique, tecla, movimento do mouse ou rolagem. Volta pra on-line no
  primeiro sinal de vida.
- **Duas abas do mesmo jogador** viram um status só: a que está em foco vence,
  senão quem deixou a mesa aberta no celular apareceria ausente pra todo mundo.
- **`desde`** só reinicia quando o status muda de verdade. Reconectar o socket
  ou receber o nome de exibição (que chega depois, junto do roster) republica o
  meta sem mexer no cronômetro — quem estava on-line há 40 min continua on-line
  há 40 min.

A decisão de status por usuário, o resumo do cabeçalho e a regra do `desde`
moram em `src/lib/mesa/presence.ts`, puros e testados (`presence.test.ts`); o
hook só cuida do canal e dos eventos do navegador.

Quando alguém entra na mesa com a sala já aberta, ele aparece na presença antes
de aparecer no roster — a página recarrega o roster uma vez por `user_id`
desconhecido, senão o recém-chegado ficaria invisível até um F5 de todo mundo.

## Limites conhecidos

- **Não existe "visto por último"**: presença é volátil, nada é gravado no
  banco. Off-line é off-line, sem "esteve aqui às 21h". Se isso for necessário,
  precisa de uma coluna (`mesa_members.last_seen_at`) atualizada por RPC.
- A mesa ativa é **por aba** (`sessionStorage`), de propósito: abrir uma segunda
  aba não deve arrastar ninguém pra dentro de uma mesa sem querer. O outro lado
  é que a mesma pessoa em duas abas na mesma mesa conta como uma presença só —
  o que é o comportamento certo, e é o que `resolverPresenca` faz.
- Ninguém expira sozinho: quem deixa a aba aberta a noite inteira fica
  "ausente", não off-line, até fechar a aba. Se um dia a sala precisar de
  "estava aqui até as 23h", isso volta a depender de gravar presença no banco.
- `AUSENTE_APOS_MS` deixou de ser fixo: virou `ausente_apos_minutos` nas
  configurações da mesa (ver `mesa-ferramentas-mestre.md`). A constante segue
  como padrão de quem ainda não configurou nada.

## A ficha dentro da sala

`/mesas/[id]/ficha/[characterId]` renderiza a mesma ficha de `/personagens/[id]`
— mesmo `carregarFichaVisivel`, mesmo gate (dono edita, mestre vê em somente
leitura, resto toma 404) — só que sob o layout da mesa. Com o provider na raiz a
presença sobreviveria às duas rotas; esta continua valendo porque mantém a
sessão inteira dentro da sala: dá contexto ("voltar pra sala") e mantém a mesa
ativa mesmo pra quem chega por link direto.
Além do gate de sempre, a rota exige que o personagem esteja **nesta** mesa:
uma ficha de outra mesa do mesmo mestre não abre por esta URL.

No roster, o nome do personagem vira link pra essa rota: o mestre abre a de
qualquer jogador, cada jogador abre a sua (e pode editar sem sair da sala).

## Playground

`/dev/mesa-presenca` renderiza a lista com todos os estados lado a lado, sem
precisar de dois navegadores logados e um Supabase de pé.
