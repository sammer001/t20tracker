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

O canal é aberto pelo `MesaSalaProvider`, que mora no **layout** de
`/mesas/[id]` e não na página. O Next preserva o layout entre rotas do mesmo
segmento, então navegar pra `/mesas/[id]/ficha/[characterId]` e voltar não
desmonta o canal — sem isso, cada ida à ficha faria a sala inteira ver o
jogador sair e entrar de novo. Trocar de mesa (a `key` do provider muda) ou
sair de `/mesas/[id]/*` derruba o canal, que é o comportamento certo. O
provider também é o dono do roster, de `meuUserId` e do `isMestre`, que a
página e a ficha leem por `useMesaSala()`.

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
- A presença vale enquanto se está em `/mesas/[id]/*`. A ficha aberta pela sala
  entra nesse escopo (é por isso que ela existe como rota aninhada), mas quem
  chega em `/personagens/[id]` por fora — pelo menu, por link direto — continua
  off-line pros outros. Se isso incomodar, o passo seguinte é subir o provider
  pro layout raiz com a mesa ativa em estado global.
- `AUSENTE_APOS_MS` é fixo no código. Se virar preferência de mesa, é candidato
  natural a morar junto de `needGreedTimeoutSeconds` nas configurações.

## A ficha dentro da sala

`/mesas/[id]/ficha/[characterId]` renderiza a mesma ficha de `/personagens/[id]`
— mesmo `carregarFichaVisivel`, mesmo gate (dono edita, mestre vê em somente
leitura, resto toma 404) — só que sob o layout da mesa, com a presença de pé.
Além do gate de sempre, a rota exige que o personagem esteja **nesta** mesa:
uma ficha de outra mesa do mesmo mestre não abre por esta URL.

No roster, o nome do personagem vira link pra essa rota: o mestre abre a de
qualquer jogador, cada jogador abre a sua (e pode editar sem sair da sala).

## Playground

`/dev/mesa-presenca` renderiza a lista com todos os estados lado a lado, sem
precisar de dois navegadores logados e um Supabase de pé.
