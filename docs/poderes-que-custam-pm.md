# Os poderes que custam PM — o que realmente falta para implementá-los

> **Correção de `docs/revisao-pos-refatoracao.md` §2.** Aquele texto diz que
> "226 poderes esperam UMA capacidade que o contrato não tem — custo de PM e
> duração", e que essa extensão seria "o maior desbloqueio de conteúdo
> disponível hoje". **Isso está errado.** Os 226 não esperam uma capacidade;
> esperam pelo menos seis, e a que o §2 propôs alcança **cerca de 6 deles**.
>
> Números reproduzíveis com `npx tsx scripts/classify-pm-powers.ts --tudo`.
> Eles encolhem sozinhos: o universo era 226 e hoje é 225, porque Escudeiro
> saiu dele.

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
| **19** | **modificador de UMA rolagem** | Busca Interior: "gaste 1 PM para somar Sabedoria em um teste" |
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

## O que fazer com isto

A ordem por retorno, se o objetivo for conteúdo implementado:

1. **Modificador de UMA rolagem (19)** — é o menor salto de desenho a partir do
   que existe. Não precisa de turno nem de outras criaturas: precisa de um
   ponto de entrada onde a rolagem pergunte "que bônus opcionais se aplicam
   aqui?", e o dock já é o lugar natural para o jogador responder.
2. **Custo + duração (6 a 9)** — vale como extensão, não como plano de
   conteúdo. Fecha ~5 entradas da allowlist de lacunas aceitas.
3. **Ação/reação (80)** — o maior balde e o maior projeto: é um resolvedor de
   combate, não uma extensão do contrato de Grant. Vale decidir se o app quer
   ser ficha ou mesa antes de começar.

Os baldes de **terceiros (47)** e **conjuração (46)** dependem de decisões de
produto anteriores (a ficha vira multi-criatura? existe um resolvedor de
magia?), e não de vocabulário.
