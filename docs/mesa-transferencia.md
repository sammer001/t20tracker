# Transferência do cargo de mestre

Implementa a seção 4 da spec: o mestre passa o bastão, o antigo vira jogador
comum e recebe uma tela pra escolher com quem vai jogar.

## Por que é um RPC

A policy `mesas_update` tem `with check (mestre_id = auth.uid())` — o mestre só
consegue salvar linhas em que ele **continua** sendo o mestre. É proteção boa
(ninguém rouba a mesa por update direto), e é por isso que a transferência mora
em `transferir_mestre()`, `SECURITY DEFINER`, que troca os três lugares numa
transação só: `mesas.mestre_id`, o papel de quem recebe e o papel de quem sai.

## A decisão em aberto, decidida

A spec deixava a pergunta: **precisa de aceite do novo mestre?** Ficou
**unilateral, com aviso na tela de quem transfere**. Aceite adiciona um passo e
um estado intermediário ("convite pendente") pra resolver, com burocracia, algo
que uma mesa de amigos resolve conversando — e o custo de errar é baixo porque
**é reversível**: quem recebeu devolve pela mesma tela.

O botão usa confirmação em dois passos, com o que vai acontecer escrito por
extenso antes do clique que vale.

## O que atravessa a transferência

O conteúdo da campanha é da **mesa**, não do usuário: baús, itens, disputas,
ordem de iniciativa e configurações continuam onde estavam, e o mestre novo
passa a mandar neles porque toda policy pergunta `is_mesa_mestre(mesa_id)`, não
"foi você quem criou".

A exceção é a que a spec pede: **as notas de sessão continuam do autor**. A RLS
de `mesa_notes` é por `author_id`, então o mestre novo não herda leitura e o
antigo não perde as dele. Tem teste de integração provando os dois lados.

## A tela do mestre antigo

Ao abrir a sala, quem é jogador **sem personagem e sem ter escolhido assistir**
recebe uma tela bloqueante com as três saídas da spec: escolher um personagem
que já tem, criar um, ou entrar como espectador.

Bloqueante de propósito: jogador sem personagem não tem ficha pra abrir, não
entra na iniciativa e não pega espólio — deixar entrar só adia a frustração. A
decisão de quando perguntar é pura e testada (`precisaEscolherPersonagem`), e
ela **espera o roster chegar**: sem isso a tela piscaria pra todo mundo no meio
segundo entre abrir a sala e a lista carregar.

**Espectador** é uma coluna (`mesa_members.espectador`), não um estado de tela:
a escolha precisa sobreviver a fechar o navegador. Escolher um personagem
depois desmarca sozinho — `set_my_character` cuida disso, então não existe o
estado "espectador com personagem".

## Segurança

| Ação | Quem pode |
|---|---|
| `transferir_mestre` | só o mestre atual, e só pra quem já é membro |
| `virar_espectador` | qualquer membro, só pra si |
| `set_my_character` | qualquer membro, só pra si e só com personagem próprio |

`tests/integration/mesa-transferencia.test.ts` prova que jogador não se promove
sozinho, que não dá pra passar o cargo pra quem está fora da mesa, que o mestre
novo ganha as ferramentas enquanto o antigo perde, que as notas não vazam, e
que ninguém adota ficha alheia pelo caminho do espectador.

## Limites conhecidos

- **Mestre que sai da campanha sem transferir** continua sendo um ponto em
  aberto da spec (mesa órfã). Hoje nada acontece: a mesa fica com um mestre
  ausente, e só ele pode passar o cargo.
- **Sem co-mestre.** `mesas.mestre_id` continua sendo um único usuário; se o
  conceito nascer, vira tabela de papéis.
- **Sem aviso pro novo mestre.** Ele descobre ao abrir a sala (ou quando
  alguém contar). Notificação é infraestrutura que o projeto ainda não tem.

## Estado no banco

Aplicada no projeto de produção em 28/08/2026: a coluna `espectador`, os RPCs
`transferir_mestre` e `virar_espectador`, o `set_my_character` atualizado e o
`get_mesa_roster` devolvendo quem só assiste.

## Playground

`/dev/mesa-transferencia` mostra a tela do mestre antigo.
