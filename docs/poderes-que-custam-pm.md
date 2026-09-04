# Os poderes que custam PM — o que realmente falta para implementá-los

> **Correção de `docs/revisao-pos-refatoracao.md` §2.** Aquele texto diz que
> "226 poderes esperam UMA capacidade que o contrato não tem — custo de PM e
> duração", e que essa extensão seria "o maior desbloqueio de conteúdo
> disponível hoje". **Isso está errado.** Os 226 não esperam uma capacidade;
> esperam pelo menos seis, e a que o §2 propôs alcança **cerca de 6 deles**.
>
> Números reproduzíveis com `npm run poderes:pm`. A tabela abaixo é a medição
> original (universo de 225, logo após Escudeiro sair dele). Ela encolhe
> sozinha: hoje o universo é 221, porque o balde de rolagem única já perdeu
> quatro — ver "O balde de rolagem única: feito".

## Como o erro aconteceu

O §2 partiu de uma contagem correta (226 poderes sem grant citando "N PM") e
tratou a citação de PM como se fosse o obstáculo. Não é. O PM é só o preço
escrito na frente; o obstáculo é **o que o poder faz depois de pago**. E o que
eles fazem, quase sempre, não é "somar um número na sua ficha".

Foi um erro de amostragem: eu li os que confirmavam a hipótese (Ímpeto, Fuga
Formidável) e generalizei para os 226.

## A classificação

A pergunta de cada balde é **"o que o motor precisaria ganhar para expressar
isto"** — não "sobre o que é o poder". É essa pergunta que decide o que
construir.

| quantos | capacidade que faltaria | exemplo |
|---:|---|---|
| **80** | resolvedor de **ação/reação em combate** | Contra-Ataque: "se uma criatura atacá-lo e errar, gaste 2 PM para atacá-la" |
| **47** | **outras criaturas** além da ficha aberta | Invocar os Ancestrais: "invoca 1d4+1 ancestrais capangas" |
| **46** | resolvedor de **conjuração** (custo, CD, alcance, execução) | Magia Pungente: "ao lançar uma magia, +1 PM aumenta em +2 a CD" |
| **19** | **modificador de UMA rolagem** ← *implementado, ver abaixo* | Busca Interior: "gaste 1 PM para somar Sabedoria em um teste" |
| **14** | **condição imposta ao alvo** | Pancada Estonteante: "o alvo fica desprevenido por uma rodada" |
| **13** | **recurso de cena** (PV/PM temporário) | Foco de Batalha: "recebe 1 PM temporário cumulativo" |
| **6** | ← **custo + duração**, o que o §2 propôs | Ímpeto: "1 PM para +6m de deslocamento por uma rodada" |

Os seis do último balde são `raca-manipulacao-esqueletica`,
`naufrago-sobrevivente-adaptavel`, `classe-impeto`, `druida-auspicio-da-meia-noite`,
`ladino-fuga-formidavel` e `ladino-vestido-para-a-ocasiao`. Lendo os vizinhos à
mão aparecem mais dois que a busca por palavra-chave perdeu
(`paladino-escudo-sagrado`, RD sustentada; `clerigo-simbolo-sagrado-abencoado`,
que reduz o custo de magias divinas e já teria o grant `pmCostReduction`). O
teto realista é **6 a 9 poderes**, não 226.

E nem esses seis saem de graça: dois deles (`naufrago-sobrevivente-adaptavel`,
`raca-manipulacao-esqueletica`) deixam o jogador **escolher o bônus na hora de
ativar** ("+5 em uma perícia à sua escolha"), o que exige um choice resolvido na
ativação, não na criação.

## Por que grant com duração não resolve os outros 219

Um grant vale **enquanto está ligado**. Isso descreve bem "assumi uma postura e
ela dura a cena". Descreve mal quase tudo o que está aqui:

- **"Gaste 1 PM para somar Sabedoria em UM teste"** — se virasse toggle, o
  jogador ligaria, rolaria, e o bônus continuaria valendo até ele lembrar de
  desligar. O motor estaria mentindo por omissão.
- **"Ao acertar, cause +1d10 e o alvo fica sangrando"** — o número é do alvo. A
  ficha derivada descreve um personagem; não há onde pousá-lo.
- **"Gaste 2 PM para um ataque extra"** — não é um modificador, é uma ação. O
  motor não tem turno, iniciativa nem economia de ação.

Modelar esses três como grants ligáveis não seria uma implementação parcial —
seria uma implementação **errada**, do tipo que o jogador só descobre no meio da
sessão. A lacuna honesta é melhor que o número que mente.

## O que foi implementado desta leva

**`cavaleiro-escudeiro`** — o único do lote que cabe no vocabulário atual, e por
um motivo específico: os números dele são **passivos e do cavaleiro** (o PM
aparece numa economia de ação, não no bônus).

```ts
grants: [
  { type: "damageBonus", source: { flat: 1 } },
  { type: "conditional", when: "com-armadura", grants: [{ type: "defense", value: 1 }] },
]
```

Segue o padrão do irmão `cavaleiro-pajem` (+2 em Diplomacia), que já tratava um
NPC acompanhante como bônus na ficha de quem o recebe. A descrição também foi
reescrita para o texto do livro — a versão anterior dizia "+1 Defesa com
armadura", que **escapava** do `check:poderes` (a regra procura "+N na Defesa"
ou "+N de Defesa"). Agora o poder está coberto pelo check.

Teste em `src/lib/engine/wiredPowers.test.ts`.

## O balde de rolagem única: feito

**Grant `rollOption`** — "gaste N PM para somar X em UM teste destas perícias".
Foi o primeiro da ordem sugerida abaixo, e o mecanismo de UI já existia: o
painel de rolagem tem chips de bônus situacional desde antes. Faltavam três
coisas, e são elas que fazem a diferença entre implementar e mentir:

1. **Escopo por perícia.** O chip do Corpo Fechado (só resistências) não pode
   somar Constituição numa Furtividade. A soma filtra por perícia na hora de
   rolar, não na hora de exibir.
2. **O chip some depois da rolagem.** É isto que faz "em UM teste" ser verdade.
   Sem isso o poder de 1 PM viraria bônus permanente que custou 1 PM uma vez.
3. **A oferta não é um modificador.** `rollOption` não entra em `modifiers`:
   não é um valor da ficha, é uma oferta que a UI apresenta e esquece. Um teste
   prende isso (`wiredPowers.test.ts`: "uma oferta NÃO vira modificador").

Implementados: **Busca Interior** (+Sab em qualquer perícia, 1 PM), **Corpo
Fechado** (+Con nas três resistências, 1 PM), **Invencível** (+For nas perícias
de Carisma, 2 PM) e **Força Indomável** (+nível nas perícias de Força, 1 PM).
O balde caiu de 19 para 15 (`npm run poderes:pm` mede).

### Os 15 que sobraram, e por quê

- **Substituição de atributo (4)** — Língua dos Becos ("Força no lugar de
  Carisma"), Lógica Gnômica, Palpite Fundamentado, Invencível na outra metade.
  O valor é `For − Car`, que depende da perícia rolada; `Scaled` não subtrai.
  É a extensão natural: um `rollOption` com `swap: { de, para }` em vez de
  `value`.
- **Rolar dois dados e usar o melhor (3)** — Duas Cabeças, Dupla Inteligência,
  Mestre Assassino. Não há número: muda a distribuição do d20, não o total.
  Precisa que a rolagem aceite uma política de dado, não um bônus.
- **Rerrolagem e escolher 10 (3)** — Chutes e Palavrões, Rolamento
  Escapatório, Maestria em Perícia. Agem sobre um teste **já rolado**; o painel
  não guarda "o último teste" como algo re-executável.
- **Escolha de perícias na criação (1)** — Especialista dobra o bônus de
  treinamento em perícias escolhidas. O valor cabe (`byLevel`: +2/+4/+6); falta
  o `choice` que registra QUAIS perícias.
- **Duração longa demais (4)** — Firula Inspiradora (até o próximo turno),
  Programação Holística (o dia), Celebridade Artoniana (a aventura), Combinação
  Esquiva Técnica. Não são "uma rolagem": são o balde de custo + duração.

## O que fazer com o resto

A ordem por retorno, se o objetivo for conteúdo implementado:

1. ~~**Modificador de UMA rolagem**~~ — feito acima; sobraram 15, e os dois
   próximos passos ali são a substituição de atributo (4 poderes) e a política
   de dado (3).
2. **Custo + duração (6 a 9)** — vale como extensão, não como plano de
   conteúdo. Fecha ~5 entradas da allowlist de lacunas aceitas.
3. **Ação/reação (80)** — o maior balde e o maior projeto: é um resolvedor de
   combate, não uma extensão do contrato de Grant. Vale decidir se o app quer
   ser ficha ou mesa antes de começar.

Os baldes de **terceiros (47)** e **conjuração (46)** dependem de decisões de
produto anteriores (a ficha vira multi-criatura? existe um resolvedor de
magia?), e não de vocabulário.
