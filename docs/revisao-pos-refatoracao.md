# Revisão pós-refatoração do motor de grants

> **STATUS:** §0 e §1 (os cinco bugs) foram **corrigidos** em
> `claude/correcoes-pos-revisao`. §2 (custo de PM + duração — o desbloqueio de
> ~226 poderes) e §3 (oportunidades) seguem abertos.
>
> Sobre §1.1, a decisão foi tomada: montaria concede 15m **apenas quando
> montado**, e "montado" virou estado de cena com interruptor na ficha — você
> tem o cavalo o tempo todo e cavalga parte dele.

> Levantamento feito em `master` @ `42220a6` (PR #14 + PR #15 mergeados),
> cruzando revisão de código com os checks do repositório e com o catálogo de
> conteúdo. Cada item foi **reproduzido** antes de entrar aqui — os comandos
> estão junto.
>
> Este doc é aditivo aos que já existem (`poderes-gaps-engine.md`,
> `racas-gaps-engine.md`, `classes-gaps-engine.md`, `content-gaps.md`). Onde
> eles já cobrem, aponto para lá em vez de repetir.

---

## 0. `master` está quebrado agora

`npx tsc --noEmit` falha com 3 erros e 3 testes vermelhos. Não é regressão de
comportamento em runtime — é colisão de merge entre os dois PRs.

```
src/lib/engine/wiredPowers.test.ts(189,14): Property 'defenseBonus' does not exist
src/lib/engine/wiredPowers.test.ts(195,14): idem
src/lib/engine/wiredPowers.test.ts(200,14): idem
```

O PR #14 removeu `ResolvedGrants.defenseBonus` (virou `totalFor(mods, T.defense)`);
o PR #15 adicionou três asserções novas que leem esse campo. Nenhum dos dois viu
o outro, e a CI não barrou.

**Correção** — `src/lib/engine/wiredPowers.test.ts:189,195,200`, trocar
`r.defenseBonus` por `totalFor(r.modifiers, T.defense)`. Os dois símbolos já
estão importados no arquivo. É mecânico.

**Vale investigar à parte:** por que dois PRs verdes isoladamente puderam
mergear e deixar `master` vermelho. Um check de merge contra a base atualizada
resolveria a classe inteira.

---

## 1. Bugs

Ordem de gravidade. Os dois primeiros são regressões introduzidas no PR #14 —
minhas.

### 1.1 Bônus tipado de deslocamento virou velocidade do personagem 🔴

**`src/lib/engine/character.ts:671`**

```ts
const walkBonus = walk.additive + walk.typed;
```

Todas as montarias em `companions.ts` concedem
`{ type: "movement", mode: "walk", value: 6, bonusType: "montaria" }`. Antes da
refatoração, `typedBonuses.movement` era calculado e **nunca lido** — os bônus
eram inertes. Ao trocar a view pelo `groupTotals`, o grupo tipado passou a
contar.

```
sem montaria: 9m   com bônus 'montaria': 15m   ← o cavalo anda pelo cavaleiro
```

Reproduz com dois grants: um `movement` base 9 e um `movement` 6 com
`bonusType: "montaria"`.

**A pergunta antes da correção:** o efeito era inerte por decisão ou por
esquecimento? Se montaria devia mesmo alterar o deslocamento, o certo não é
somar no `walk` do personagem, é um deslocamento separado ("montado: 15m").
Enquanto isso não se decide, restaurar o comportamento anterior é excluir o
grupo tipado do `walkBonus`.

**Nota de desenho relacionada:** `groupTotals` testa `bonusType` **antes** de
`op`, então um modificador tipado com `op:"max"` cai no balde tipado e a
semântica de base absoluta se perde. Hoje nenhum dado exercita isso, mas é uma
armadilha para o próximo grant de deslocamento tipado.

### 1.2 `conditional` sem `grants` derruba a ficha 🔴

**`src/lib/engine/character.ts:639`**

```ts
else if (evalCondition(c.when, condCtx)) activeConditionalGrants.push(...c.grants);
```

```
{ type: "conditional", when: "empunhando-escudo" }  + escudo equipado
→ TypeError: c.grants is not iterable
```

O `grantBundle` ganhou a guarda `?? []` no commit de robustez; o `conditional`
não. Pior: `robustez.test.ts` **cobre exatamente essa forma**, mas só com a
condição falsa — o teste passa e dá falsa confiança.

A linha 638 vaza o mesmo `undefined` para `situationalBonuses`, que a ficha
itera.

**Correção** — `?? []` nos dois pontos, e corrigir o teste de robustez para
exercitar a condição verdadeira (é o caso que quebra).

### 1.3 Predicado malformado dentro de `not` **concede** o bônus 🟡

**`src/lib/engine/conditions.ts:82`**

```
{ not: {} }        → true
{ vibes: "boas" }  → false     ← correto
```

Forma desconhecida avalia como `false`, como o módulo promete. Mas dentro de um
`not`, esse `false` vira `true` e o bônus é concedido. Contradiz o contrato
escrito no próprio arquivo ("dado malformado não … concede um bônus por
engano"), e é o pior sentido para errar: homebrew quebrado vira homebrew
poderoso.

**Correção** — `not` precisa distinguir "avaliou falso" de "não entendi".
Validar a forma antes de negar, ou fazer o avaliador devolver
`true | false | desconhecido`.

### 1.4 `sizeIs` aceita tamanho que não existe 🟡

**`src/lib/engine/grantSchema.ts:88`**

`sizeIs: naoVazia` valida qualquer string não-vazia, enquanto o tipo é `Size`.
`{ sizeIs: "Enorme" }` passa pelo validador e depois nunca casa — exatamente o
no-op silencioso que o validador existe para impedir. O campo irmão `equipped`
está correto (`z.enum`).

**Correção** — `z.enum` com os tamanhos reais de `constants/sizes.ts`.

### 1.5 `check:content` falha no `master` 🟡

O check proíbe `TODO` novo em `src/lib`, e casa a palavra solta — então pega
"TODO componente" e "TODOS os", que em português não são marcadores.

```
src/lib/constants/spellBudget.ts   (meu, commit 35985af)
src/lib/ui/pickerOptions.ts        (commit 2e24901)
```

**Correção** — o check deve exigir `TODO:` ou `TODO(`, não a palavra solta.
Corrigir o check é melhor que reescrever os comentários: o mesmo falso-positivo
vai acontecer de novo em português.

---

## 2. Conteúdo descrito e não implementado

**A resposta curta: 536 dos 854 poderes não emitem grant, mas isso não são 536
lacunas — são majoritariamente uma capacidade que falta.**

Classificando os 331 que têm número na descrição:

| | quantos | o que são |
|---|---|---|
| Custam PM | **226** | efeito ativo: "gaste 2 PM para receber +5 na Defesa até o fim da rodada" |
| Duram rodada/cena/turno | 26 | efeito temporário sem custo explícito |
| Nem PM nem duração | **79** | ← candidatos a grant que faltou mesmo |

Os outros 205 sem número são narrativos ou dependem de mecânica de mesa
(reação, manobra, ação livre).

### A capacidade que falta: efeito com custo e duração

`Power` já tem `activation: "active"`, e o motor já tem `activeToggles` — mas
não existe **custo de PM** nem **duração** no contrato de Grant. Sem isso,
"+6m por uma rodada, gastando 1 PM" não tem como ser expresso, e é por isso que
a allowlist de lacunas aceitas
(`scripts/power-grant-gaps.allow.ts`, 32 entradas) tem "ATIVO/PM" como motivo
recorrente.

**É o maior desbloqueio de conteúdo disponível hoje:** uma extensão do contrato
alcança ~226 poderes de uma vez. E o toggle da ficha já existe — falta o custo
e a duração, mais a UI cobrar o PM.

### Os 79 que provavelmente são lacuna real

Amostra:

```
catafractario           +1 Defesa montado e de armadura pesada  (já na allowlist: escala pelo parceiro)
raca-ajudante-nato      bônus de ajudar aumenta
raca-magia-ofidica      CD sobe por círculo que você lança
amigo-especial          +5 em Adestramento com animais comuns   ← grant simples, parece só faltar
tatuagem-de-gangue      efeito social
```

Merece uma passada manual: alguns são grant trivial que ninguém escreveu
(`amigo-especial`), outros dependem de vocabulário ausente.

### Onde o rastreio já existe

Não refiz o que já está feito. Estes docs cobrem o levantamento por domínio e
estão recentes:

- `docs/poderes-gaps-engine.md` (588 linhas) — P0/P1 fechados, P2/P3 abertos
- `docs/racas-gaps-engine.md` (222 linhas)
- `docs/classes-gaps-engine.md`, `docs/itens-gaps-engine.md`,
  `docs/magias-gaps-engine.md`, `docs/deuses-origens-gaps-engine.md`
- `docs/content-gaps.md` — rastreio central de TODO/placeholder
- `scripts/power-grant-gaps.allow.ts` — as 32 lacunas **aceitas**, com o motivo
  de cada uma. É a lista mais acionável do projeto: encolhe sozinha conforme o
  vocabulário de grants cresce, e o check falha se uma entrada apodrecer.

---

## 3. Oportunidades abertas pela refatoração

Coisas que **não eram possíveis antes** e agora estão a poucas linhas.

### 3.1 `op: "override"` — 1 lacuna aceita fecha na hora

`cacador-escaramuca-superior` está na allowlist porque "substitui os números de
Escaramuça (+2 → +5); somar os dois daria +7. Precisa de grant que sobrescreve
outro, que o contrato não tem".

O modelo de `Modifier` **tem** `op`, hoje com `add` e `max`. Adicionar
`override` é um valor no enum e um ramo em `groupTotals`. O comentário do
arquivo já diz que este é o ponto de extensão.

### 3.2 O `breakdown` só é usado na Defesa

`breakdown()` existe e está testado, mas só a Defesa o consome (`defenseParts`).
PV, PM, deslocamento, perícias e carga têm o mesmo dado disponível e mostram
número solto. É repetir um padrão já pronto.

### 3.3 Memoização por fonte

`deriveCharacter` já resolve por fonte e funde (`grantSources`), e a lei do
homomorfismo garante que fundir memoizado é seguro. Hoje resolve tudo a cada
chamada. Com 200 µs por derivação isso **não é urgente** — fica registrado
como possível, não como necessário.

### 3.4 O validador não está ligado em lugar nenhum

`validarGrants` existe, está testado contra o catálogo inteiro, e **nenhum
caminho de produção o chama**. Faz sentido quando houver conteúdo vindo de fora
(homebrew, importação); hoje é código pronto esperando consumidor. Vale ligar em
qualquer fronteira que já leia grants de JSON — ficha salva, por exemplo.

---

## 4. Dívida menor

- **`npm run lint` está quebrado** desde antes desta sessão: `next lint` não
  existe mais no Next 16. O gate real é `npm run check`.
- **`combineAll` e `zeroOf`** (em `engine/combiners.ts`) só são usados por
  testes; produção usa `combineInto`. Não incomodam, mas são API sem consumidor.
- **O tooltip da Defesa nunca foi visto rodando** — a rota de ficha precisa de
  backend, indisponível no ambiente remoto. O dado que a alimenta está
  verificado; a renderização não.
- **Custo de bundle da refatoração:** +54 KB brutos (~13 KB gzip) em toda rota,
  medido com navegador contra o servidor de produção.

---

## Ordem sugerida

1. **§0** — desbloquear `master` (mecânico, 3 linhas)
2. **§1.2** — `conditional` sem grants derruba a ficha, e o teste que deveria
   pegar não pega
3. **§1.1** — decidir o que montaria deve fazer, e corrigir
4. **§1.3, §1.4, §1.5** — as três correções pequenas
5. **§2** — custo de PM + duração no contrato de Grant: o desbloqueio de ~226
   poderes
6. **§3.1** — `op: "override"`, que sai de graça no caminho do item 5
