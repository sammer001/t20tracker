# O espelho de vitais (e o bug que ele causou)

`characters.max_hp` e `characters.max_pm` **não são fonte de verdade**: são
espelho do motor. Existem porque a sala mostra as barras de PV/PM de todo mundo
e não pode rodar o motor de cada jogador — e porque `definir_vitais()` precisa
de um teto contra o qual fazer clamp.

Espelho que ninguém atualiza vira mentira. Foi o que aconteceu.

## O sintoma

Na mesa "Coração de Rubi", a Nerthana aparecia com **7/7 PV e 0/0 PM**. A ficha
aberta mostrava 8 e 10 — e a ficha estava certa: ela roda o motor ao vivo, no
navegador. Quem estava errado era o banco, que é o que a sala lê.

## Causa 1 — uma fórmula paralela na criação

`POST /api/characters` tinha um fallback para quando o cliente não mandasse o
PV derivado:

```ts
const hitDieMax = parseInt(classData.hitDie.replace("d", ""));  // "d6" → 6
const conMod = Math.floor((data.baseCon - 10) / 2);             // 13 → +1
const maxHp = clientMaxHp ?? hitDieMax + conMod;                // 7
```

Duas coisas erradas na mesma linha: usa o **dado de vida** onde o T20 usa o
**PV inicial da classe** (Arcanista = 8), e tira o modificador da **base crua**,
sem os bônus raciais (Elfo tem CON −1, então 13 → +1 −1 = **0**). O motor faz
8 + 0 = **8**; a fórmula fez 6 + 1 = **7**.

Não era hipótese: das quatro fichas do banco, **três** tinham `max_hp` idêntico
ao resultado dessa fórmula. A exceção era a única salva depois que o botão de
salvar passou a enviar o valor do motor.

## Causa 2 — uma coluna que nasceu com zero

A migração dos vitais criou `max_pm int not null default 0` sem backfill. Toda
ficha anterior ficou com teto de PM zero — as quatro estavam assim.

E havia uma armadilha em cima: `definir_vitais()` faz
`least(_current_pm, v_max_pm)`. Com o teto em zero, **qualquer** ajuste de PM
voltava pra zero, então nem o mestre conseguia consertar na mão.

## A correção

Três partes, e a terceira é a que impede a volta:

1. **A criação passou a derivar com o motor** (`vitaisDoMotor`), não com
   fórmula própria. Se o motor engasgar, cai no PV da classe — um número da
   regra —, nunca numa conta paralela.
2. **As fichas existentes foram recalculadas** com os valores do motor.
3. **O espelho se reconcilia sozinho**: `carregarFichaVisivel()` — a porta de
   entrada das duas rotas que abrem uma ficha salva — compara o gravado com o
   motor e regrava quando discordam. Escreve só na divergência, e falhar aí não
   derrota a ficha: ver a ficha importa mais, e a próxima abertura tenta de novo.

Quando o teto muda, o atual entra na faixa nova: PV pelo mesmo `clampPv` da
regra de morte (o piso é negativo), e PM nulo continua nulo — `null` é "nunca
gastou", não zero.

## A regra que fica

**Nenhuma rota reimplementa regra de ficha.** Quem calcula PV, PM, perícia ou
qualquer derivado é o motor, via `derivarFichaSalva()` no servidor ou o hook no
navegador. Já existia o mesmo motivo na iniciativa (o servidor rola
`1d20 + Iniciativa` com o modificador do motor); a criação era o último lugar
com conta própria.

`derivarFichaSalva.test.ts` fixa o caso da Nerthana com os números do livro. Se
alguém reintroduzir uma fórmula paralela, ele quebra.
