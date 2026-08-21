# Revisão de rolagens — magias e itens

## O problema

Ao rolar uma magia no Grimório (dock flutuante de rolagem), a engine sempre
rolava **1d20 + atributo-chave** — o teste de conjuração — e nunca o dado de
dano/cura da própria magia. O botão de "rolar" existia, mas não havia nenhum
código lendo o dado real da magia (ex.: Bola de Fogo deveria causar `6d6`,
mas a UI não tinha como saber disso).

Causa raiz: o campo estruturado `SpellDef.damage` (`{ dice, type,
perCircle? }`, definido em [spells.ts:162](src/lib/constants/spells.ts:162))
estava **vazio em todas as 184 magias** do catálogo (arcanas +
divinas), mesmo com o dano descrito em texto livre em `descricaoCompleta`
("...sofre 2d6 pontos de dano psíquico..."). Sem o campo preenchido, não
havia dado nenhum para a engine rolar.

## O que foi feito

1. **Populado `damage` em 30 magias** que têm um dano/cura primário claro e
   inequívoco na descrição (arcanas em
   [spells.ts](src/lib/constants/spells.ts), divinas em
   [spellsDivine.ts](src/lib/constants/spellsDivine.ts)). Curas usam
   `type: "cura"`; magias com tipo de dano escolhido no ato de conjurar usam
   `type: "variável (...)"`.

2. **Nova engine de dados** em [src/lib/dice.ts](src/lib/dice.ts) —
   `rollFormula("2d6+2")` rola os dados corretos e soma o modificador fixo.

3. **[FloatingRollDock.tsx](src/components/character-sheet/FloatingRollDock.tsx)**:
   o Grimório agora mostra, ao lado do botão de teste (1d20 + atributo), um
   segundo botão só nas magias com `damage` preenchido, rotulado com a
   fórmula (ex. "6d6"). Rolar esse botão joga o dado certo da magia e mostra
   o resultado (`4 + 5 + 6 = 15`) junto do tipo de dano/cura.

4. **Itens (armas)**: o drawer "Ataque Físico" agora lista, abaixo do teste
   de Luta/Pontaria, cada arma equipada com um botão rotulado com o dado real
   (ex. "1d8 cort") que rola o dano na hora — antes esse dado só existia como
   texto, sem nenhum jeito de rolar direto na ficha. Armas versáteis/duplas
   (`"1d6/1d8"`, `"2d4/2d4"`) rolam cada metade da notação separadamente.

## Lista de magias corrigidas (30)

| Magia | Dado |
|---|---|
| Adaga Mental | 2d6 psíquico |
| Explosão de Chamas | 2d6 fogo |
| Seta Infalível de Talude | 1d4+1 essência |
| Toque Chocante | 2d8+2 eletricidade |
| Bola de Fogo | 6d6 fogo |
| Flecha Ácida | 4d6 ácido |
| Relâmpago | 6d6 eletricidade |
| Runa de Proteção | 6d6 (variável) |
| Sopro das Uivantes | 4d6 frio |
| Toque Vampírico | 6d6 trevas |
| Barragem Elemental de Vectorius | 6d6 (variável, por esfera) |
| Enxame Rubro de Ichabod | 4d12 ácido |
| Ilusão Lacerante | 3d6 psíquico |
| Tentáculos de Trevas | 4d6 trevas |
| Assassino Fantasmagórico | 6d6 trevas |
| Desintegrar | 10d12 essência |
| Mão Poderosa de Talude | 2d6+12 impacto |
| Muralha de Ossos | 4d8 corte |
| Raio Polar | 10d8 frio |
| Talho Invisível de Edauros | 8d8 corte |
| Mata-Dragão | 20d12 essência |
| Arma Espiritual | 2d6 (variável, tipo da arma) |
| Curar Ferimentos | 2d8+2 cura |
| Despedaçar | 1d8+2 impacto |
| Infligir Ferimentos | 2d8+2 trevas |
| Enxame de Pestes | 2d12 corte |
| Miasma Mefítico | 5d6 ácido |
| Raio Solar | 4d8 luz |
| Poeira da Podridão | 2d8+8 trevas |
| Cólera de Azgher | 10d6 fogo |

## O que ainda falta

- **~20 magias com dano condicional/múltiplo não foram preenchidas** — o
  campo `damage` só guarda uma fórmula + um tipo, mas magias como Terremoto,
  Fúria do Panteão, Muralha Elemental, Chuva de Meteoros, Relâmpago
  Flamejante de Reynard ou Erupção Glacial causam **dano diferente por
  opção escolhida** (ex.: "gelo" vs "fogo") ou **dois tipos de dano ao
  mesmo tempo** (ex.: corte + frio). Precisa decidir um formato de dado
  estruturado para múltiplas opções antes de preencher essas (`damage` viraria
  um array, ou um `Record<opção, {dice, type}>`).
- **`perCircle`** (dano extra por círculo acima do mínimo, ex. bônus de
  metamagia/nível) não foi calculado para nenhuma magia — o campo existe na
  interface mas segue sem uso em toda a engine.
- O botão de dano de arma não soma bônus de dano do personagem (For, encantos
  de arma, Arma Mágica etc.) — rola só o dado impresso no item, igual ao dado
  físico faria. Se quiser modificador automático nessa rolagem, precisa de um
  cálculo de "bônus de dano" no motor (`derived`), que hoje não existe.
- Magias que invocam criaturas (Conjurar Monstro, Conjurar Mortos-Vivos) têm
  dano descrito para a criatura invocada, não para o conjurador — ficaram de
  fora de propósito.

## Nota

Durante esta sessão notei mudanças não commitadas em
`EquipmentSheet.tsx`, `InventoryManager.tsx` e um novo arquivo
`src/components/ui/DamageBadge.tsx` que **eu não fiz** (o histórico desta
conversa não inclui nenhuma edição a esses arquivos). Parecem ser trabalho
de outra sessão/processo em paralelo neste mesmo repositório — não mexi
nelas, mas vale confirmar com quem as escreveu antes de commitar tudo junto.
