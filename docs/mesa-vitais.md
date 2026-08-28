# Vitais na sala — cards de PV e PM

Implementa a seção 1 da spec: a lista de participantes vira cards com barras de
PV e PM, e o mestre aplica dano fora de combate sem abrir a ficha de ninguém.

## O card

Avatar (inicial), nome do personagem, classe e nível, quem está jogando com
ele, a presença, as duas barras e o caminho pra ficha. O do mestre não tem
barras — ele conduz, não tem personagem na mesa.

A barra de PV muda de cor conforme cai (verde → âmbar ≤60% → vermelho ≤25%) e
**0 PV ou menos marca "caído"** — inconsciente e sangrando —, com a borda do
card mudando junto: é a informação que o mestre procura primeiro numa mesa. A
barra zera mas o número continua contando a verdade: "-3 / 22".

**O limiar de morte** é regra do livro, e a primeira versão disto estava
errada: o código clampava PV em −máximo, que não é regra nenhuma. O certo é
**−10 ou −metade dos PV totais, o que for menor** (o mais negativo dos dois) —
os exemplos do Livro Básico fixam a leitura: 12 PV morre em −10, 30 PV morre em
−15. Mora em `lib/engine/morte.ts`, vale pra ficha e pra sala, e o banco aplica
a mesma conta em `definir_vitais` (conferida contra os dois exemplos).

No mobile os cards ficam em **rolagem horizontal**, não em grade — a spec pede
assim, e é o que deixa caber mais gente sem espremer o card de ninguém.

## O conserto que veio junto: PM não era salvo

PV já morava em colunas (`current_hp`/`max_hp`, esta última espelhada do motor
por `syncMaxPv`). **PM não**: o valor atual vivia só na store e sumia ao fechar
a aba. `updatePm` até marcava a ficha como suja, mas o campo nunca entrava no
PATCH — um bug antigo da ficha que a sala apenas tornaria visível.

Agora PM tem o mesmo desenho do PV:

| | atual | teto |
|---|---|---|
| PV | `current_hp` | `max_hp`, espelho do motor (`syncMaxPv`) |
| PM | `current_pm` (null = nunca gastou → cheio) | `max_pm`, espelho do motor (`syncMaxPm`) |

O teto vem do motor porque só ele sabe calcular (classe, nível, atributo,
grants). Espelhar em coluna é o que permite a sala desenhar a barra de cinco
jogadores **sem rodar o motor de cada um** — o mesmo motivo pelo qual `max_hp`
já era coluna.

## Quem pode mexer

`definir_vitais(_character_id, _current_hp, _current_pm)`, `SECURITY DEFINER`:
o **dono** do personagem e o **mestre da mesa em que ele joga**
(`can_view_character` — o mesmo gate de "quem vê a ficha na sessão"). Passar
null num dos dois campos deixa aquele valor como está.

O clamp vive no banco, não só na tela: PV entre −max e max, PM entre 0 e max.
`tests/integration/mesa-vitais.test.ts` prova que estranho não encosta, que
mestre de OUTRA mesa também não, e que mandar −999 vira −max.

## Tempo real

`characters` é tabela do Prisma e a RLS dela é do dono, então
`postgres_changes` não levaria a mudança pros outros jogadores — justamente
quem precisa ver o PV do colega cair. Quem ajusta manda um **broadcast** no
canal da mesa (`useAvisoDaMesa`), e todo mundo recarrega o roster. Broadcast
não passa por RLS de tabela; a autorização de escrita continua inteira no
banco.

## Limites conhecidos

- **A ficha aberta não empurra pra sala.** Se o jogador gastar PM na ficha, a
  sala só vê no próximo carregamento — o aviso sai de quem ajusta *pela sala*.
  Ligar a ficha nesse mesmo broadcast é o passo natural (a mesa ativa já é
  estado global).
- **Ficha nunca salva não tem barra.** Sem `max_hp`/`max_pm` gravados não há
  teto honesto pra desenhar, e o card diz isso em vez de mostrar barra vazia.
  Basta o jogador salvar a ficha uma vez.
- **Sem histórico.** O card mostra o número atual; quem tirou quanto de quem
  não fica registrado.

## Estado no banco

Aplicada no projeto de produção em 28/08/2026: as colunas novas, o
`get_mesa_roster` com vitais e a função `definir_vitais`.

## Playground

`/dev/mesa-presenca` mostra os cards nos estados que importam — saudável, PM
intocado, ferido, caído e participante sem personagem — nas visões de mestre e
de jogador.
