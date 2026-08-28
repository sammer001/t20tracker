# Lojas da mesa

O mestre abre uma loja quando o grupo chega na cidade; o jogador compra e vende
com o dinheiro da própria ficha.

## A fronteira, de novo

Mesma do baú de espólios, resolvida do mesmo jeito: a loja é da **mesa**
(Supabase) e a mochila/carteira é do **personagem** (tabelas do Prisma), mas as
duas vivem no mesmo Postgres. Então cada transação é uma função
`SECURITY DEFINER` que faz as duas escritas juntas — `comprar_na_loja()` e
`vender_na_loja()`. O cliente nunca escreve `tibares`.

Nas duas, `for update` na ficha antes de ler o saldo. Sem isso, dois cliques
rápidos (ou duas abas) leem o mesmo saldo e o segundo update sobrescreve o
débito do primeiro: dois itens pelo preço de um. A prateleira também trava a
linha do item, pelo mesmo motivo do baú — dois jogadores não levam a última
poção.

## Centavos, e por quê

Duas unidades convivem, e é daí que sai quase toda a matemática:

- o **catálogo** tem itens de T$ 0,1 (tocha, vela, pergaminho em branco);
- a **carteira** do personagem é inteira — `normalizeTibares()` arredonda pra
  baixo e nunca deixa negativo.

Então o preço é guardado em **centavos de tibar** e só vira tibar na transação:
compra arredonda pra **cima**, venda pra **baixo**. Uma tocha sai por T$ 1;
dez tochas saem por T$ 1 também — o desconto de lote cai de graça dessa conta,
que é como a mesa faz na prática. E ninguém enriquece vendendo tocha: 50% de
T$ 0,1 é zero, e a tela diz "não vale nada aqui" em vez de fingir um botão.

A mesma conta existe duas vezes de propósito: em SQL (é ela que vale) e em
`lib/mesa/loja.ts` (pra tela antecipar o resultado e desligar o botão antes do
clique). Os testes cobrem os dois lados com os mesmos números.

## Por que o preço do catálogo foi parar no banco

Vender exige um preço que o **servidor** conheça: se o valor viesse do cliente,
vender seria digitar o próprio saldo. Só que o catálogo mora em TypeScript
(`lib/constants/items.ts`), fora do alcance do Postgres.

Daí `item_precos`, espelho gerado por `scripts/gerarPrecosDoCatalogo.ts`:

```
npx tsx scripts/gerarPrecosDoCatalogo.ts
```

Regerar sempre que o catálogo mudar de preço ou ganhar item. Um teste em
`loja.test.ts` lê a migração e compara com `CREATION_ITEMS` — se alguém mexer
no preço e esquecer de regerar, a suíte quebra em vez de a loja vender pelo
valor novo e pagar pelo velho.

## O que o mestre controla

- **Aberta/fechada.** Nasce fechada: dá pra montar a prateleira antes da
  sessão sem o grupo ver. Fechada, o jogador nem recebe a loja (RLS), e a sala
  não anuncia atalho.
- **Preço por item.** Vem do catálogo quando ele escolhe o item, e fica
  editável — cidade sitiada cobra caro sem ninguém mexer no livro.
- **Estoque.** Vazio = ilimitado (o ferreiro sempre tem mais adagas); número =
  acaba, e o item fica "esgotado".
- **Taxa de recompra.** Quanto a loja paga sobre o catálogo. Padrão 50%, como
  no livro; de 0 a 200%.

## Vender

Uma instância por clique — é o `instanceId` que o banco tira da mochila. Se o
item estava **equipado**, o slot solta junto: senão a ficha reidrataria
apontando pra uma instância que não existe mais.

A tela agrupa por nome ("tenho três adagas") porque é assim que a pessoa pensa,
mas vende a primeira instância do grupo.

## O que isto **não** é

**Não é proteção contra trapaça.** A RLS de `characters` é `characters_rw_own`:
o dono lê e escreve a própria ficha, inclusive pelo PostgREST. Quem quiser
mudar o próprio saldo não precisa da loja. O que as funções garantem é
**contabilidade honesta** — que a compra debite o valor certo, que a venda pague
o combinado e que o estoque bata pra mesa inteira. Fraude aqui é problema de
mesa, não de banco.

Item vendido **não** volta pra prateleira da loja: o mestre re-estoca se quiser.

E a ficha aberta noutra aba não sabe da compra — mesmo comportamento do baú.
Recarregar a ficha resolve; sincronizar a store viva com o que o banco faz é
outra conversa (vale pra `pegar_item_do_loot` também).
