# Itens de origem + escolhas do picker → inventário

Notas da entrega que ligou `pendingChoices` e `origin.grantedItems` ao
`creationInventory`. Registra o que ficou pendente e por quê.

## O que estava quebrado

1. **`resolveChoice` era um beco sem saída para itens.** O picker gravava os
   grants em `resolvedChoices`, o motor os agregava em `ResolvedGrants.items`
   — e ninguém lia esse campo. O item escolhido nunca chegava à mochila.
2. **`shouldPickerHandle` exigia `choice.query != null`.** Escolhas de item com
   `options` estáticas (`artista:item-inicial`, `batedor:item-inicial`) e todas
   as derivadas de grants `itemChoice` (`capanga:arma`, `forasteiro:arma`,
   `gladiador:arma`, `trabalhador:ferramenta`) ficavam invisíveis: 6 das 9
   escolhas de item das origens eram impossíveis de resolver na UI.
3. **`setOrigin` descartava em silêncio.** Fazia `CREATION_ITEMS[nome]` e
   `return []` no miss — **46 dos 59** `grantedItems` do catálogo de origens
   sumiam sem aviso, incluindo itens que existem no catálogo com outro nome
   ("Kit de Ladrão" vs. "Ferramentas de Ladrão").

## O que foi feito

- `toCreationItem(nome, instanceId)` em `constants/items.ts`: chave direta →
  alias (`ITEM_NAME_ALIASES`) → nome sem artigo → **item avulso** (peso 0,
  `completeness:"partial"`). Nunca descarta.
- `reinject(state, prefixo, itens)` no store: reconstrói um prefixo inteiro de
  `instanceId` (`origin-`, `kit-`, `choice-<id>-`), tirando do paper-doll o que
  saiu do inventário. Idempotente; substituiu 3 blocos copiados.
- `syncChoiceItems`: `resolveChoice`/`clearResolvedChoice` passam a injetar/
  remover os itens da escolha.
- `setOrigin`: limpa TODAS as `resolvedChoices` da origem anterior (antes só
  `:beneficios`) e os itens dessas escolhas.
- `shouldPickerHandle`: aceita escolha sem `query` quando **todas** as options
  são item.
- O `label` do grant `itemChoice` virou o título do drawer ("Uma arma marcial
  ou exótica" em vez de "Escolha 1 opção").

## Pendências que ficaram (não bloqueiam o fluxo)

### 1. 13 `grantedItems` de origem ainda entram como item avulso

Sem ficha mecânica (peso 0, não equipável). Dois dos três baldes originais
foram fechados:

- **Falta no catálogo** — fechado. 11 itens cadastrados em `BASE_ITEMS`, seção
  "Itens de Origem" (`Traje de Sacerdote`, `Traje Típico`, `Uniforme Militar`,
  `Insígnia Militar`, `Avental`, `Panela`, `Joia de Família`, `Baralho`,
  `Três Bolas Coloridas`, `Kit de Fogo`, `Bússola`), mais `Anel de Sinete`,
  `Manto Cerimonial`, `Rolo de Macarrão`, `Martelo de Carne`,
  `Peitoral de Bronze`, `Armadura de Gladiador` e `Adereço de Gangue` para
  sustentar as escolhas abaixo, e 6 bichos de estimação em `companions.ts`. Todos
  `completeness:"partial"`: o livro os cita sem tabela própria, então
  peso/preço seguem o análogo mais próximo e só alimentam a carga.
- **Escolha escrita em prosa** — fechado. 11 origens convertidas (ver §4).
- **Dinheiro / valor livre**, não item: `50 TO`, `T$ 2d6`,
  `Mercadorias … T$ 100`, `Gemas preciosas … T$ 100`,
  `Um item estrangeiro de até T$ 100`, `Um ou mais itens (somando até T$ 100)`,
  `Um item recebido de seu mestre …`, `Joia Falsificada …`. O campo de dinheiro
  **passou a existir** (`creationState.tibares`, rolado como T$ 4d6 no passo de
  equipamento e ajustável pela carteira da mochila — ver
  `src/lib/character/tibares.ts`), mas essas strings de origem continuam
  virando item avulso: ninguém converte `T$ 2d6`/`50 TO` em saldo, nem
  "mercadorias no valor de T$ 100" em item + preço. **Parcialmente aberto.**

Sobram também os "aprimorados" (`Kit de Ofício Aprimorado`, `Kit de Ofício
(alquimia)`, `Um livro aprimorado (+2 …)`, `Uma ferramenta de trabalho
aprimorada`), que dependem de o catálogo modelar `quality:"aprimorado"` com o
bônus de +2 — ver `docs/itens-gaps-engine.md`. O do Capanga saiu dessa lista:
o +2 dele virou grant da própria origem (ver §4). E `taverneiro :: Uma Caneca e um Pano Sujo`, que é
composto (dois itens numa string) e não vale um grant.

### 2. `STARTING_KIT_GRANTS` pode duplicar UI no futuro

`lib/data/startingKit.ts` declara `kit:arma-simples`, `kit:armadura` etc. como
`choice` de options **todas item**. Hoje esses grants não são alimentados no
motor (só `StartingEquipment.tsx` os consome por outro caminho), mas no dia em
que forem, o novo `shouldPickerHandle` vai fazê-los aparecer TAMBÉM no drawer,
em cima da tela dedicada. Correção quando isso acontecer: adicionar o prefixo
`kit:` a `CLAIMED_CHOICE_SUFFIXES` (que hoje só casa sufixo — vira
`isClaimedChoice` com prefixo+sufixo).

### 3. Verificação no browser exigiu contornar o banco

`/personagens/criar` é Server Component e faz `prisma.race.findMany()` contra
`127.0.0.1:54322`; sem o stack Supabase local a rota morre em
`PrismaClientInitializationError`. O fluxo foi verificado por
`/dev/char-sheet-new` (rota client-only), com `origin` fixado
temporariamente — subir o Supabase local não foi feito de propósito
(`db:test:setup` roda `supabase db reset`).

## 4. Conversão das escolhas em prosa (entrega seguinte)

9 origens que descreviam a escolha só em `grantedItems` viraram grant de
verdade. Duas formas, escolhidas pelo formato da escolha:

| Origem | Grant | Forma |
|---|---|---|
| Escravo | `escravo:arma` | `itemChoice` filtro arma simples |
| Selvagem | `selvagem:arma` | `itemChoice` filtro arma simples |
| Selvagem | `selvagem:animal` | `choice` 2 options (Pássaro Canoro, Esquilo) |
| Soldado | `soldado:arma` | `itemChoice` filtro arma marcial |
| Membro de Guilda | `membro-guilda:ferramenta` | `choice` 2 options |
| Herói Camponês | `heroi-campones:item-inicial` | `choice` 1 option + `query` arma simples |
| Guarda | `guarda:armadura` | `choice` 3 options (Couro Batido, Gibão de Peles, Brunea) |
| Taverneiro | `taverneiro:utensilio` | `choice` 2 options |
| Pivete | `pivete:animal` | `choice` 4 options |
| Herdeiro | `herdeiro:simbolo` | `choice` 2 options |
| Gladiador | `gladiador:armadura` | `choice` 2 options (Peitoral de Bronze, Armadura de Gladiador) |
| Capanga | `capanga:marca` | `choice` 2 options — 1 item + 1 poder |

`itemChoice` quando a escolha é "qualquer item que case com um filtro";
`choice` com `options` quando o livro enumera itens nomeados. `choice` ganhou
um campo `label?` opcional (o `itemChoice` já tinha) para o picker mostrar o
enunciado do livro em vez de "Escolha 1 opção" — as 4 escolhas de item que já
existiam antes (`amigo-dos-animais`, `artista`, `batedor`, `fazendeiro`) também
receberam rótulo.

Resultado: **21 escolhas de item de origem** (eram 9), todas visíveis no picker
e com rótulo, travado por `src/lib/constants/origins.itemChoices.test.ts`.
Nenhum `grantedItems` de origem descreve mais uma escolha em prosa — o teste
falha se alguém reintroduzir uma.

### Decisões que valem registro

- **Rolo de Macarrão / Martelo de Carne ficaram sem `weaponCategory`.** São
  armas (dano de clava) mas improvisadas; com `weaponCategory:"simples"` elas
  passavam a aparecer em toda escolha de "arma simples" de outras origens
  (Escravo, Selvagem, Herói Camponês, Capanga). A ausência do campo já as
  exclui de todo filtro/query, sem precisar de mecanismo de exclusão novo.
- **Bichos de estimação usam a tag `animal_estimacao`**, não `animal_basico`.
  Sem isto vazariam para `amigo-dos-animais:item-inicial` e
  `fazendeiro:animal`, que querem parceiros/montarias de verdade. Eles não têm
  `grants`: o livro não dá bônus a eles.
- **Escravo perdeu o "aprimorada".** A escolha entrega a arma simples; a
  qualidade de obra-prima continua sem modelo (`quality` existe no tipo, nenhum
  item do catálogo a usa, e o bônus não foi conferido no livro). O `label` do
  choice preserva o texto do livro.
- **Gladiador: duas entradas de catálogo com as mesmas estatísticas.**
  "Peitoral de bronze" e "armadura de gladiador" são dois nomes temáticos da
  mesma armadura (efeitos de Couraça). Duas entradas em vez de um alias porque
  a escolha é do jogador e o nome escolhido tem de aparecer na ficha.
- **Capanga: o +2 em Intimidação é grant da ORIGEM, não da marca.** A marca
  pode ser um item (adereço) ou um poder (tatuagem); um `skillBonus` dentro do
  item só valeria com ele equipado (`collectGrants` lê
  `equippedCreationItems`, não o inventário), então os dois caminhos dariam
  bônus diferentes. Com o grant na origem, o +2 vale igual — e o item e o poder
  ficam sem `grants` de propósito, para não dobrar. Travado por teste.
- **`shouldPickerHandle` passou de `every` para `some`.** `capanga:marca`
  mistura item e poder; com `every(o => o.type === "item")` ela sumia do picker.
  As telas inline (classe, raça) resolvem perícia e poder, nunca item — então
  UMA option de item já identifica uma escolha órfã.
- **Tag `exclusivo` para item que não pertence a pool aberta.**
  `resolveItemChoice` e `resolveEntityQuery` pulam itens com essa tag, a menos
  que a própria pool a peça. Sem isso, Rolo de Macarrão e Martelo de Carne
  apareciam na Herança do Herdeiro (`{ entity: "item", maxPrice: 1000 }` varre
  o catálogo inteiro). Eles continuam alcançáveis pela escolha do Taverneiro,
  que os nomeia por `itemId`.
- **Trajes de origem são todos equipáveis** (`equipSlot: "body"`): Traje de
  Sacerdote, Traje Típico, Uniforme Militar, Avental, Roupa Comum, Roupa de
  Artista, Roupas Escuras, Veste da Corte. Nenhum fica preso na mochila —
  travado por teste. **Ressalva:** `body` é o mesmo slot da armadura, então um
  personagem de armadura não consegue vestir o traje ao mesmo tempo. É a
  convenção do catálogo inteiro (Tabardo, Robe de Mago, Veste da Corte também
  são `body`); separar vestuário de armadura pediria um slot novo.
