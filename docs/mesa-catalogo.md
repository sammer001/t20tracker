# Criar personagem pela sala, com o catálogo da campanha

Duas coisas que só fazem sentido juntas: o wizard de criação passa a saber em
que campanha ele foi aberto, e a campanha passa a poder dizer que livros valem
nela.

## A URL é o contexto

`/personagens/criar?mesa=<id>`. Não usamos a "mesa ativa" (o
`mesa-ativa-store`, que guia a presença): quem tem uma sala aberta e vai criar
um personagem qualquer pelo menu **não** deve ver o catálogo silenciosamente
podado pela campanha de outra pessoa. O contexto precisa ser explícito, e o
único caminho que o produz é um link de dentro da sala.

Quem carrega a mesa é `lib/mesa/mesaNoServidor.ts`, no Server Component — o
catálogo de raças/classes sai do Prisma antes de a página chegar ao navegador,
então o filtro tem que acontecer lá. **O gate é a RLS**, não o código: `mesas`
e `mesa_settings` só deixam membro ler, então um id inventado na URL devolve
`null` e o wizard abre normal. A URL não vira um oráculo de "esta mesa existe".

Do lado do cliente, `ContextoDeMesa.tsx` leva a mesa até o botão de salvar por
contexto e não por prop: ele está quatro níveis abaixo da página
(`Loader → CharacterSheet → CharacterSheetView → SaveCharacterButton`) e a ficha
de fora da sala não deveria carregar um campo que não usa.

## Salvar termina na sala, não em "salvo"

Com mesa no contexto, salvar chama `set_my_character` logo depois do POST — o
mesmo RPC da tela de escolha da sala. Não é um vínculo especial: é a escolha
feita na hora certa, e trocar de personagem depois continua sendo a operação
normal.

Se o RPC falhar, a mensagem **não** é "não foi possível salvar": a ficha já
está no banco. O que falhou foi entrar na mesa, e isso vira um "tentar de
novo" ao lado do link pra sala.

## Os dois eixos do catálogo

Um personagem vê a **interseção** de:

1. o que a pessoa tem — `entitledBooks()`, de `user_entitlements`;
2. o que a mesa permite — `mesa_settings.livros_permitidos`, decisão do mestre.

Ter o livro não obriga o mestre a aceitá-lo na campanha dele; o mestre liberar
não dá o livro pra quem não tem. A conta está em `lib/mesa/catalogo.ts`, pura e
testada.

Duas regras que a coluna precisa expressar, e por isso ela é `text[] null`:

- **`null` = sem restrição** (o padrão). Diferente de lista vazia — e diferente
  de "uma lista com tudo marcado", que congelaria a campanha nos livros que
  existiam no dia em que o mestre abriu a tela.
- **O Livro Básico entra sempre.** É o núcleo do sistema, não um suplemento que
  se escolhe ter; uma campanha sem conteúdo nenhum não é campanha, é erro de
  configuração.

`normalizarLivrosDaMesa()` joga fora nome desconhecido: livro que sai do
catálogo (ou nome digitado errado direto no banco) não pode virar restrição
fantasma que ninguém consegue desfazer pela tela.

## O aviso na tela

Quando a campanha restringe, a página diz quais livros valem e **quais dos seus
ficaram de fora**. Sem isso, quem tem Heróis de Arton abre o wizard pela sala,
não acha a raça que esperava e conclui que o app está quebrado — parece bug, é
regra da mesa.

## O que isto **não** faz

Homebrew aprovado pelo mestre continua fora: a Forja ainda é placeholder e a
policy de insert de `homebrew_content` não tem checagem de mesa nem de
aprovação. Quando existir, é aqui que ela entra — como um terceiro eixo do
mesmo catálogo, não como outro sistema.

Fichas que já existem não mudam quando o mestre aperta o catálogo. A restrição
vale pra criação; auditar personagem antigo é outra feature (e outra conversa
com o jogador).
