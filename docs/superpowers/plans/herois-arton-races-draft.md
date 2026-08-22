# Heróis de Arton — Draft de Grants de Raça (5 raças)

Fonte: `livros/herois-arton/01-campeoes-arton/{01-duende,02-eiradaan,03-galokk,04-meio-elfo,05-satiro}.md`
(accessible-tormenta-main).

Este arquivo é só rascunho de integração — **não edita** `abilities.ts` nem
`raceGrants.ts` diretamente (constraint de posse de arquivo). Outro processo
copia os blocos abaixo para dentro desses dois arquivos, e o bloco JSON final
para o seed do banco (`Race` rows).

Convenção seguida: idêntica à das 17 raças do livro básico em
`src/lib/constants/raceGrants.ts` — atributos fixos/`attributeChoice` +
grants estruturais direto no array da raça, `ability("slug")` para cada
habilidade NOMEADA do livro. `AbilityDef.grants` modela o efeito mecânico com
o `Grant` union de `src/types/grants.ts`; quando o sistema não tem um Grant
type que cubra a mecânica (efeitos de status arbitrários, bônus condicional
a "empunhando instrumento", etc.), a entrada fica com `grants: []` (mesmo
padrão já usado em `faro`, `medo-altura`, `desejos`, `arremessador`,
`sangue-frio` no catálogo atual) e a lacuna é listada em "Known gaps".

---

## 1. Bloco `AbilityDef` — para colar em `BASE_ABILITY_DEFS` (abilities.ts)

```typescript
// ============================================================
// Heróis de Arton — Duende
// ============================================================

"natureza-vegetal": {
  id: "natureza-vegetal",
  name: "Natureza Vegetal",
  type: "passive",
  // Imunidade a atordoamento/metamorfose; vulnerável a efeitos "planta
  // monstruosa" (sem TR concede direito a Fortitude) — sem Grant type para
  // imunidade a condição específica nem para "ganha TR quando não haveria" —
  // ver Known gaps.
  grants: [],
  description: "Você é imune a atordoamento e metamorfose, mas é afetado por efeitos que afetam plantas monstruosas — se o efeito não tiver um teste de resistência, você tem direito a um teste de Fortitude.",
},
"florescer-ferico": {
  id: "florescer-ferico",
  name: "Florescer Feérico",
  type: "active",
  execution: "livre, uma vez por rodada",
  // "Gasta PM limitado pela CON para curar 2d8 PV por PM no início do
  // próximo turno" — custo variável por Constituição não cabe em pmCost
  // (fixo); efeito de cura já tem `healing`, mas a tabela por nível não
  // modela "por PM gasto, escolhido em tempo real". Ver Known gaps.
  grants: [],
  description: "Uma vez por rodada, você pode gastar uma quantidade de PM limitada pela sua Constituição para curar 2d8 PV por PM gasto no início do seu próximo turno.",
},
"corpo-mineral": {
  id: "corpo-mineral",
  name: "Corpo Mineral",
  // Nome não é literal do livro (o livro só descreve o efeito da opção
  // "Mineral" em prosa, sem título em negrito como fez com Natureza
  // Vegetal/Florescer Feérico) — nomeado aqui só para caber no padrão
  // ability() do catálogo. Ver Known gaps.
  type: "passive",
  grants: [
    { type: "resistance", damageType: "corte", value: 5 },
    { type: "resistance", damageType: "fogo", value: 5 },
    { type: "resistance", damageType: "perfuracao", value: 5 },
  ],
  description: "Você é feito de material inorgânico (argila, rocha, cristal ou vidro). Você é imune a efeitos de metabolismo e recebe redução de corte, fogo e perfuração 5, mas não se beneficia de itens da categoria alimentação.",
},
"afinidade-elemental": {
  id: "afinidade-elemental",
  name: "Afinidade Elemental",
  type: "passive",
  grants: [
    { type: "choice", choiceId: "duende-afinidade-elemental", pick: 1, options: [
      { type: "grantBundle", label: "Água", grants: [
        { type: "movement", mode: "swim", value: 9 },
        { type: "spell", spellId: "criar-elementos", castingAttr: "cha" },
        { type: "spell", spellId: "nevoa", castingAttr: "cha" },
      ] },
      { type: "grantBundle", label: "Fogo", grants: [
        { type: "resistance", damageType: "fogo", value: 5 },
        { type: "spell", spellId: "criar-elementos", castingAttr: "cha" },
        { type: "spell", spellId: "explosao-de-chamas", castingAttr: "cha" },
      ] },
      { type: "grantBundle", label: "Vegetação", grants: [
        { type: "spell", spellId: "armamento-da-natureza", castingAttr: "cha" },
        { type: "spell", spellId: "controlar-plantas", castingAttr: "cha" },
      ] },
    ] },
  ],
  description: "Você possui ligação com um tipo de elemento do mundo natural, entre água, fogo ou vegetação (escolha uma). Seu atributo-chave para as magias desse elemento é Carisma. Caso aprenda novamente qualquer uma delas, seu custo diminui em –1 PM (redução de custo não modelada — ver Known gaps). Água: desloc. de natação igual ao deslocamento base, Criar Elementos (só água) e Névoa. Fogo: redução de fogo 5, Criar Elementos (só fogo) e Explosão de Chamas. Vegetação: atravessa terreno difícil natural sem penalidade (não modelado — ver Known gaps), Armamento da Natureza e Controlar Plantas.",
},
"encantar-objetos": {
  id: "encantar-objetos",
  name: "Encantar Objetos",
  type: "active",
  pmCost: 3,
  execution: "ação de movimento",
  grants: [],
  description: "Você pode gastar uma ação de movimento e 3 PM para tocar um item e colocar nele um encanto pertinente a sua escolha. O encanto não pode ter pré-requisitos e dura até o fim da cena ou até você usar este poder novamente.",
},
"enfeiticar-fada": {
  id: "enfeiticar-fada",
  name: "Enfeitiçar (Presente Feérico)",
  type: "active",
  grants: [
    { type: "spell", spellId: "enfeiticar", castingAttr: "cha" },
  ],
  description: "Suas feições feéricas podem deslumbrar outros seres. Você pode lançar Enfeitiçar e usar seus aprimoramentos como se tivesse acesso aos mesmos círculos de magia que um arcanista de seu nível.",
},
"invisibilidade-fada": {
  id: "invisibilidade-fada",
  name: "Invisibilidade (Presente Feérico)",
  type: "active",
  // Catálogo de magias hoje só tem "invisibilidade-2" (2º círculo); a
  // "Invisibilidade" de 1º círculo citada pelo livro não existe ainda no
  // catálogo — ver Known gaps.
  grants: [
    { type: "spell", spellId: "invisibilidade", castingAttr: "cha" },
  ],
  description: "Você pode lançar Invisibilidade e usar seus aprimoramentos como se tivesse acesso aos mesmos círculos de magia que um arcanista de seu nível.",
},
"lingua-da-natureza": {
  id: "lingua-da-natureza",
  name: "Língua da Natureza",
  type: "passive",
  grants: [
    { type: "skillBonus", skill: "Adestramento", value: 2 },
    { type: "skillBonus", skill: "Sobrevivência", value: 2 },
  ],
  description: "Você recebe +2 em Adestramento e Sobrevivência, e pode falar com animais e plantas (como o efeito da magia Voz Divina).",
},
"maldicao-duende": {
  id: "maldicao-duende",
  name: "Maldição",
  type: "active",
  pmCost: 3,
  execution: "ação padrão",
  // Efeito escolhido em tempo de criação entre 5 status compostos
  // (Apatia Profunda, Coração de Geleia, Envelhecimento Súbito, Loucura do
  // Verão, Mil Verrugas, Ruína do Corpo) aplicados a UM ALVO via teste de
  // resistência — é um efeito de combate/status sobre outra criatura, fora
  // do escopo de Grant (que modela o personagem, não alvos). Ver Known gaps.
  grants: [],
  description: "Você pode gastar uma ação padrão e 3 PM para amaldiçoar uma criatura em alcance curto (TR Fortitude ou Vontade, à sua escolha na criação, CD Car). Escolha também o efeito entre Apatia Profunda, Coração de Geleia, Envelhecimento Súbito, Loucura do Verão, Mil Verrugas ou Ruína do Corpo. Só pode manter uma maldição por vez.",
},
"mais-la-do-que-aqui": {
  id: "mais-la-do-que-aqui",
  name: "Mais Lá do que Aqui",
  type: "active",
  pmCost: 2,
  execution: "ação padrão",
  grants: [
    { type: "skillBonus", skill: "Furtividade", value: 5 },
  ],
  description: "Você pode gastar uma ação padrão e 2 PM para fazer seu corpo, exceto por uma parte, desaparecer pela cena. Nesse estado, recebe camuflagem leve (não modelada — ver Known gaps) e +5 em Furtividade.",
},
"metamorfose-animal-duende": {
  id: "metamorfose-animal-duende",
  name: "Metamorfose Animal",
  type: "active",
  pmCost: 3,
  execution: "ação completa",
  grants: [],
  description: "Você pode se transformar em um tipo de animal (escolha uma forma selvagem do druida, como ágil ou veloz, na criação). Gasta uma ação completa e 3 PM para assumir a forma, recebendo todos seus modificadores. Ao contrário de um druida, pode falar e lançar magias na forma selvagem, mas só assume a forma escolhida, em sua versão básica.",
},
"sonhos-profeticos": {
  id: "sonhos-profeticos",
  name: "Sonhos Proféticos",
  type: "active",
  pmCost: 3,
  execution: "livre, uma vez por cena",
  grants: [],
  description: "Uma vez por cena, você pode gastar 3 PM para ter uma visão. Role 1d20. Até o fim da cena, pode substituir o resultado do d20 de um teste realizado por uma criatura em alcance curto pelo resultado desse dado.",
},
"velocidade-do-pensamento": {
  id: "velocidade-do-pensamento",
  name: "Velocidade do Pensamento",
  type: "active",
  pmCost: 2,
  execution: "livre, no primeiro turno de cada cena",
  grants: [],
  description: "Em seu primeiro turno em cada cena, você pode gastar 2 PM para realizar uma ação padrão adicional. Se fizer isso, pula seu turno na segunda rodada.",
},
"visao-ferica": {
  id: "visao-ferica",
  name: "Visão Feérica",
  type: "passive",
  grants: [
    { type: "sense", sense: "lowlight" },
    { type: "spell", spellId: "visao-mistica" },
  ],
  description: "Você recebe visão na penumbra e está permanentemente sob efeito da magia Visão Mística com o aprimoramento de enxergar criaturas e objetos invisíveis (aprimoramento específico não modelado — ver Known gaps).",
},
"voo-fadico": {
  id: "voo-fadico",
  name: "Voo",
  type: "passive",
  // Flutuação base (deslocamento+3, imune a queda) é sempre ativa; o voo
  // "de verdade" (deslocamento+6) custa 1 PM/rodada — só a parte passiva
  // (flutuar) está modelada como `movement:fly`; o custo por rodada da
  // versão melhor não tem Grant type (mesmo padrão de asas-borboleta do
  // Sílfide). Ver Known gaps.
  grants: [
    { type: "movement", mode: "fly", value: 9 },
  ],
  description: "Você possui asas ou fonte de voo mágico. Flutua 1,5m acima do chão com deslocamento igual ao seu deslocamento base +3m, ignorando terreno difícil e imune a dano por queda (a menos que inconsciente). Também pode voar gastando 1 PM por rodada, com deslocamento igual ao deslocamento base +6m.",
},
"aversao-a-ferro": {
  id: "aversao-a-ferro",
  name: "Aversão a Ferro",
  type: "passive",
  grants: [],
  description: "Você sofre 1 ponto de dano adicional por dado de dano de ataques com armas de ferro (ou aço) e sofre 1d6 pontos de dano por rodada se estiver empunhando ou vestindo um item de ferro/aço.",
},
"aversao-a-sinos": {
  id: "aversao-a-sinos",
  name: "Aversão a Sinos",
  type: "passive",
  grants: [],
  description: "Se você escutar o badalar de um sino, fica alquebrado e esmorecido até o fim da cena. No início de qualquer cena em ambiente urbano com igreja(s)/templo(s), role 1d6; em um resultado 1, você escuta um sino badalando.",
},
"tabu-duende": {
  id: "tabu-duende",
  name: "Tabu",
  type: "passive",
  grants: [
    { type: "choice", choiceId: "duende-tabu-pericia", pick: 1, options: [
      { type: "skillBonus", skill: "Diplomacia", value: -5 },
      { type: "skillBonus", skill: "Iniciativa", value: -5 },
      { type: "skillBonus", skill: "Luta", value: -5 },
      { type: "skillBonus", skill: "Percepção", value: -5 },
    ] },
  ],
  description: "Você possui um tabu — algo que nunca pode fazer (ou deixar de fazer), criado com o mestre. Isso impõe –5 em Diplomacia, Iniciativa, Luta ou Percepção, à sua escolha. Desrespeitar o tabu causa fatigado (1º dia), exausto (2º dia) e morte (3º dia) — consequência narrativa, não modelada como Grant.",
},

// ============================================================
// Heróis de Arton — Eiradaan
// ============================================================

"essencia-ferica": {
  id: "essencia-ferica",
  name: "Essência Feérica",
  type: "passive",
  // creatureType "Espírito" vive no campo da Raça (mesmo padrão de
  // heranca-divina/espirito-natureza) — não é um Grant. "Falar com animais
  // livremente" é RP puro, sem Grant (mesmo padrão de espirito-natureza).
  grants: [
    { type: "sense", sense: "lowlight" },
  ],
  description: "Você é uma criatura do tipo espírito, recebe visão na penumbra e pode falar com animais livremente.",
},
"magia-instintiva": {
  id: "magia-instintiva",
  name: "Magia Instintiva",
  type: "passive",
  grants: [
    { type: "castingAttrOverride", scope: "arcana", attr: "wis" },
    { type: "attributeSwap", scope: { kind: "skill", skill: "Misticismo" }, from: "int", to: "wis" },
    // "+1 PM para gastar em aprimoramentos ao lançar uma magia" não tem
    // Grant type (não é pmCostReduction — é o oposto: PM extra só para
    // aprimoramentos, não cumulativo com bolsa de pó). Ver Known gaps.
  ],
  description: "Você pode usar Sabedoria no lugar de seu atributo-chave de magias arcanas e Misticismo. Além disso, quando lança uma magia, você recebe +1 PM para gastar em seus aprimoramentos (não cumulativo com outros efeitos que fornecem PM para aprimoramentos, como bolsa de pó).",
},
"sentidos-misticos": {
  id: "sentidos-misticos",
  name: "Sentidos Místicos",
  type: "passive",
  // "Sempre sob o efeito básico" é permanente/inato, não uma magia lançável
  // — modelado como acesso à magia por aproximação (mesmo padrão de
  // visao-ferica do Duende). Ver Known gaps.
  grants: [
    { type: "spell", spellId: "visao-mistica" },
  ],
  description: "Você está sempre sob o efeito básico da magia Visão Mística.",
},
"cancao-da-melancolia": {
  id: "cancao-da-melancolia",
  name: "Canção da Melancolia",
  type: "passive",
  // "Rola dois dados e usa o pior" (desvantagem) não tem Grant type — o
  // sistema hoje só soma bônus/penalidades fixas, não altera o método de
  // rolagem. Ver Known gaps.
  grants: [],
  description: "Quando faz um teste de Vontade contra efeitos mentais, você rola dois dados e usa o pior resultado.",
},

// ============================================================
// Heróis de Arton — Galokk
// ============================================================

"forca-dos-titas": {
  id: "forca-dos-titas",
  name: "Força dos Titãs",
  type: "active",
  pmCost: 1,
  execution: "livre, ao acertar um ataque corpo a corpo ou de arremesso",
  // "Ao rolar o máximo em um dado de dano, role um dado extra, até um
  // limite igual à Força" é damage-dice-explosion condicional a rolagem —
  // sem Grant type (não é damageDice, que só adiciona tabela fixa por
  // nível). Ver Known gaps.
  grants: [],
  description: "Quando acerta um ataque corpo a corpo ou de arremesso, você pode gastar 1 PM. Se fizer isso, sempre que rolar o resultado máximo em um dado de dano da arma, role um dado extra, até um limite de dados extras igual à sua Força.",
},
"meio-gigante": {
  id: "meio-gigante",
  name: "Meio-Gigante",
  type: "passive",
  // creatureType "Humanoide (gigante)" e size "Grande" vivem no campo da
  // Raça, não em Grant (mesmo padrão de reptiliano/trog para creatureType).
  grants: [
    { type: "attributeSwap", scope: { kind: "skill", skill: "Intimidação" }, from: "cha", to: "str" },
  ],
  description: "Você é uma criatura do tipo humanoide (gigante). Seu tamanho é Grande e você pode usar Força como atributo-chave de Intimidação.",
},
"infancia-entre-os-pequenos": {
  id: "infancia-entre-os-pequenos",
  name: "Infância entre os Pequenos",
  type: "passive",
  grants: [
    { type: "choice", choiceId: "galokk-infancia-pericia", pick: 1, options: [], query: { entity: "skill" } },
  ],
  description: "Você se torna treinado em uma perícia a sua escolha.",
},

// ============================================================
// Heróis de Arton — Meio-Elfo
// ============================================================

"ambicao-herdada": {
  id: "ambicao-herdada",
  name: "Ambição Herdada",
  type: "passive",
  grants: [
    { type: "choice", choiceId: "meio-elfo-ambicao-herdada", pick: 1, options: [],
      query: { entity: "power", category: ["combat", "destiny", "magic", "tormenta", "granted"] } },
  ],
  description: "Você recebe um poder geral ou poder único de origem a sua escolha.",
},
"entre-dois-mundos": {
  id: "entre-dois-mundos",
  name: "Entre Dois Mundos",
  type: "passive",
  grants: [
    { type: "skillBonus", skill: "Adestramento", value: 1 },
    { type: "skillBonus", skill: "Atuação", value: 1 },
    { type: "skillBonus", skill: "Diplomacia", value: 1 },
    { type: "skillBonus", skill: "Enganação", value: 1 },
    { type: "skillBonus", skill: "Intimidação", value: 1 },
    { type: "skillBonus", skill: "Jogatina", value: 1 },
  ],
  description: "Você recebe +1 em perícias baseadas em Carisma.",
},
"sangue-elfico": {
  id: "sangue-elfico",
  name: "Sangue Élfico",
  type: "passive",
  // "+1 PM a cada nível ímpar, incluindo o 1º" é uma progressão em degraus
  // (1,3,5,7…), não linear — pm{base,perLevel} só modela incremento
  // constante por nível. Aproximado por perLevel:0.5 (mesma ordem de
  // grandeza no total acumulado); a curva exata fica em Known gaps.
  // "Conta como elfo para efeitos de raça" não tem Grant type (é uma tag
  // semântica lida por outras regras, ex. poderes que pedem "raça élfica").
  grants: [
    { type: "sense", sense: "lowlight" },
    { type: "pm", base: 1, perLevel: 0.5 },
  ],
  description: "Você recebe visão na penumbra e +1 ponto de mana a cada nível ímpar (incluindo o 1º). Além disso, é considerado um elfo para efeitos relacionados a raça.",
},

// ============================================================
// Heróis de Arton — Sátiro
// ============================================================

"festeiro-ferico": {
  id: "festeiro-ferico",
  name: "Festeiro Feérico",
  type: "passive",
  // creatureType "Espírito" vive no campo da Raça (mesmo padrão de
  // essencia-ferica do Eiradaan).
  grants: [
    { type: "sense", sense: "lowlight" },
    { type: "skillBonus", skill: "Atuação", value: 2 },
    { type: "skillBonus", skill: "Fortitude", value: 2 },
  ],
  description: "Você é uma criatura do tipo espírito, recebe visão na penumbra e +2 em Atuação e Fortitude.",
},
"instrumentista-magico": {
  id: "instrumentista-magico",
  name: "Instrumentista Mágico",
  type: "active",
  // "Se estiver empunhando um instrumento musical" não tem condição
  // intrínseca equivalente no vocabulário de conditions.ts hoje (só cobre
  // armadura/escudo/tamanho/proficiência) — grant concede acesso às magias
  // incondicionalmente; o requisito de equipar instrumento fica como
  // restrição narrativa. Ver Known gaps.
  grants: [
    { type: "spell", spellId: "amedrontar", castingAttr: "cha" },
    { type: "spell", spellId: "enfeiticar", castingAttr: "cha" },
    { type: "spell", spellId: "hipnotismo", castingAttr: "cha" },
    { type: "spell", spellId: "sono", castingAttr: "cha" },
  ],
  description: "Se estiver empunhando um instrumento musical, você pode lançar as magias Amedrontar, Enfeitiçar, Hipnotismo e Sono (atributo-chave Carisma). Caso aprenda novamente uma dessas magias, seu custo diminui em –1 PM (redução de custo não modelada — ver Known gaps).",
},
"marrada": {
  id: "marrada",
  name: "Marrada",
  type: "active",
  grants: [],
  description: "Você possui uma arma natural de marrada (dano 1d6, crítico x2, impacto). Uma vez por rodada, quando usa a ação agredir para atacar com outra arma, pode gastar 1 PM para fazer um ataque corpo a corpo extra com a marrada.",
},
"pernas-caprinas": {
  id: "pernas-caprinas",
  name: "Pernas Caprinas",
  type: "passive",
  grants: [
    { type: "movement", mode: "walk", value: 12 },
    { type: "attributeSwap", scope: { kind: "skill", skill: "Atletismo" }, from: "str", to: "dex" },
  ],
  description: "Seu deslocamento é 12m e você pode usar Destreza como atributo-chave de Atletismo (em vez de Força).",
},
```

---

## 2. Bloco `<RACE>_GRANTS` + registro `RACE_GRANTS` — para colar em `raceGrants.ts`

```typescript
// ─── Duende ─────────────────────────────────────────────────
// Raça altamente modular: o livro pede escolhas de Natureza (Passo 1),
// Tamanho (Passo 2), Dons (Passo 3) e Presentes (Passo 4) na criação, além
// das Limitações fixas (Passo 5). Tamanho variável NÃO é modelável pelo
// campo único `Race.size` do schema atual — ver JSON/Known gaps abaixo.
export const DUENDE_GRANTS: Grant[] = [
  // Passo 1: Natureza — Animal (+1 um atributo), Vegetal (2 abilities) ou
  // Mineral (1 ability). Note: a regra "se animal, pode empilhar o +1 do
  // Passo 3 no mesmo atributo" não é modelada (attributeChoice não sabe
  // combinar com uma escolha de outro choiceId) — ver Known gaps.
  { type: "choice", choiceId: "race:duende:natureza", pick: 1, options: [
    { type: "grantBundle", label: "Animal", grants: [
      { type: "attributeChoice", choiceId: "race:duende:natureza:animal", value: 1, count: 1 },
    ] },
    { type: "grantBundle", label: "Vegetal", grants: [
      ability("natureza-vegetal"),
      ability("florescer-ferico"),
    ] },
    { type: "grantBundle", label: "Mineral", grants: [
      ability("corpo-mineral"),
    ] },
  ] },
  // Passo 2: Tamanho — Minúsculo/Pequeno/Médio/Grande. O tamanho em si
  // (Size da ficha) não é um Grant (mesmo padrão de pequeno-rechonchudo do
  // Hynne) — só o deslocamento e os modificadores de atributo entram aqui.
  { type: "choice", choiceId: "race:duende:tamanho", pick: 1, options: [
    { type: "grantBundle", label: "Minúsculo", grants: [
      { type: "movement", mode: "walk", value: 6 },
      { type: "attribute", attr: "str", value: -1 },
    ] },
    { type: "grantBundle", label: "Pequeno", grants: [
      { type: "movement", mode: "walk", value: 6 },
    ] },
    { type: "grantBundle", label: "Médio", grants: [
      { type: "movement", mode: "walk", value: 9 },
    ] },
    { type: "grantBundle", label: "Grande", grants: [
      { type: "movement", mode: "walk", value: 9 },
      { type: "attribute", attr: "dex", value: -1 },
    ] },
  ] },
  // Passo 3: Dons — "+1 em dois atributos diferentes, a sua escolha".
  { type: "attributeChoice", choiceId: "race:duende:dons", value: 1, count: 2 },
  // Passo 4: Presentes — escolha 3 dos 12 poderes mágicos.
  { type: "choice", choiceId: "race:duende:presentes", pick: 3, options: [
    ability("afinidade-elemental"),
    ability("encantar-objetos"),
    ability("enfeiticar-fada"),
    ability("invisibilidade-fada"),
    ability("lingua-da-natureza"),
    ability("maldicao-duende"),
    ability("mais-la-do-que-aqui"),
    ability("metamorfose-animal-duende"),
    ability("sonhos-profeticos"),
    ability("velocidade-do-pensamento"),
    ability("visao-ferica"),
    ability("voo-fadico"),
  ] },
  // Passo 5: Limitações — fixas, todo duende recebe as três.
  ability("aversao-a-ferro"),
  ability("aversao-a-sinos"),
  ability("tabu-duende"),
];

// ─── Eiradaan ───────────────────────────────────────────────
export const EIRADAAN_GRANTS: Grant[] = [
  { type: "attribute", attr: "wis", value: 2 },
  { type: "attribute", attr: "cha", value: 1 },
  { type: "attribute", attr: "str", value: -1 },
  ability("essencia-ferica"),
  ability("magia-instintiva"),
  ability("sentidos-misticos"),
  ability("cancao-da-melancolia"),
];

// ─── Galokk ─────────────────────────────────────────────────
export const GALOKK_GRANTS: Grant[] = [
  { type: "attribute", attr: "str", value: 1 },
  { type: "attribute", attr: "con", value: 1 },
  { type: "attribute", attr: "cha", value: -1 },
  // "+1 em um atributo [à sua escolha]" — sem exclusão declarada no livro.
  { type: "attributeChoice", choiceId: "race:galokk:boost", value: 1, count: 1 },
  ability("forca-dos-titas"),
  ability("meio-gigante"),
  ability("infancia-entre-os-pequenos"),
];

// ─── Meio-Elfo ──────────────────────────────────────────────
export const MEIO_ELFO_GRANTS: Grant[] = [
  { type: "attribute", attr: "int", value: 1 },
  // "+1 em dois atributos diferentes, exceto Constituição."
  { type: "attributeChoice", choiceId: "race:meio-elfo:boost", value: 1, count: 2, exclude: ["con"] },
  ability("ambicao-herdada"),
  ability("entre-dois-mundos"),
  ability("sangue-elfico"),
];

// ─── Sátiro ─────────────────────────────────────────────────
export const SATIRO_GRANTS: Grant[] = [
  { type: "attribute", attr: "cha", value: 2 },
  { type: "attribute", attr: "dex", value: 1 },
  { type: "attribute", attr: "wis", value: -1 },
  ability("festeiro-ferico"),
  ability("instrumentista-magico"),
  ability("marrada"),
  ability("pernas-caprinas"),
];

// ─── Registro (adicionar às chaves existentes de RACE_GRANTS) ──
// duende: DUENDE_GRANTS,
// eiradaan: EIRADAAN_GRANTS,
// galokk: GALOKK_GRANTS,
// "meio-elfo": MEIO_ELFO_GRANTS,
// satiro: SATIRO_GRANTS,
```

---

## 3. Bloco de dados para seed (`Race` rows)

`creatureType`/`size` seguem o texto do livro quando explícito; onde o
Duende não tem um valor fixo (raça com Natureza/Tamanho variáveis por
escolha do jogador), assume-se o valor mais "neutro"/comum e isso é
sinalizado em `assumptions` dentro do próprio registro.

```json
[
  {
    "name": "Duende",
    "description": "Fadas de Nimb com tamanhos, formas e aparências tão diversas quanto o humor de sua rainha — nenhuma é igual à outra. Todo duende tem um tabu, um ato que ele nunca pode fazer (ou deixar de fazer); quando impedido de cumpri-lo, morre em poucos dias.",
    "strBonus": 0,
    "dexBonus": 0,
    "conBonus": 0,
    "intBonus": 0,
    "wisBonus": 0,
    "chaBonus": 0,
    "flexibleAttrCount": 2,
    "restrictedAttrs": [],
    "creatureType": "Espírito",
    "size": "Médio",
    "assumptions": "Raça 100% modular: nenhum bônus de atributo é fixo (Natureza/Tamanho/Dons/Presentes são todos escolhas na criação, ver AbilityDef/Grant acima). flexibleAttrCount=2 reflete só o Passo 3 (Dons); o +1 opcional do Passo 1 (Animal) e as escolhas de Tamanho/Presentes não cabem nos campos numéricos fixos do schema Race e ficam modelados via grants de choice em DUENDE_GRANTS. size='Médio' e creatureType='Espírito' são o valor base do livro (Passo 1 diz 'você é uma criatura do tipo espírito'; Médio é a opção 3 de 4 do Passo 2, escolhida aqui como default neutro — não maior nem menor)."
  },
  {
    "name": "Eiradaan",
    "description": "Seres féericos ancestrais criados pelo Panteão para proteger Vitalia, expulsos após uma tragédia que trouxe grande tristeza à Deusa da Vida. Refugiaram-se nas florestas mais densas de Arton, onde erguem reinos mágicos regidos por seus caprichos.",
    "strBonus": -1,
    "dexBonus": 0,
    "conBonus": 0,
    "intBonus": 0,
    "wisBonus": 2,
    "chaBonus": 1,
    "flexibleAttrCount": 0,
    "restrictedAttrs": [],
    "creatureType": "Espírito",
    "size": "Médio",
    "assumptions": "creatureType='Espírito' é explícito no livro ('Essência Feérica: você é uma criatura do tipo espírito'). Size não é mencionado no texto — assumido Médio por ser humanoide-like (aparência similar a um elfo) e nenhuma regra de tamanho é citada."
  },
  {
    "name": "Galokk",
    "description": "Também chamados de meios-gigantes, galokk não são um povo, mas humanos manifestando o poder de Megalokk — nascem em famílias humanas e crescem muito além do normal, chegando a três metros de altura, com corpos duros como rocha mas proporções humanas.",
    "strBonus": 1,
    "dexBonus": 0,
    "conBonus": 1,
    "intBonus": 0,
    "wisBonus": 0,
    "chaBonus": -1,
    "flexibleAttrCount": 1,
    "restrictedAttrs": [],
    "creatureType": "Humanoide (gigante)",
    "size": "Grande",
    "assumptions": "creatureType e size são explícitos no livro ('Meio-Gigante: você é uma criatura do tipo humanoide (gigante). Seu tamanho é Grande'). flexibleAttrCount=1 é o '+1 em um atributo' sem exclusão declarada no texto."
  },
  {
    "name": "Meio-Elfo",
    "description": "Descendentes da mistura entre humanos e elfos após a queda de Lenórienn, hoje mais numerosos que os elfos 'puros'. Tolerantes por natureza, convivem bem com todas as raças, embora às vezes enfrentem preconceito de elfos puros.",
    "strBonus": 0,
    "dexBonus": 0,
    "conBonus": 0,
    "intBonus": 1,
    "wisBonus": 0,
    "chaBonus": 0,
    "flexibleAttrCount": 2,
    "restrictedAttrs": ["con"],
    "creatureType": "Humanoide",
    "size": "Médio",
    "assumptions": "creatureType/size não são citados explicitamente no texto do Meio-Elfo (raça humanoide comum, mesma altura/peso de humanos, 'considerado um elfo para efeitos relacionados a raça') — assumido Humanoide/Médio por analogia direta a Humano e Elfo do livro básico."
  },
  {
    "name": "Sátiro",
    "description": "Humanoides feéricos de baixa estatura com tronco, cabeça e braços humanos, chifres recurvados, pelagem castanha e pernas de bode com cascos. Bem-humorados, joviais e apreciadores dos prazeres da vida — comida, bebida, dança e romance.",
    "strBonus": 0,
    "dexBonus": 1,
    "conBonus": 0,
    "intBonus": 0,
    "wisBonus": -1,
    "chaBonus": 2,
    "flexibleAttrCount": 0,
    "restrictedAttrs": [],
    "creatureType": "Fada",
    "size": "Médio",
    "assumptions": "O livro descreve o sátiro como 'humanoide feérico' e sua ability nomeada diz explicitamente 'criatura do tipo espírito' (mesmo type usado por Duende/Eiradaan) — creatureType usado aqui é 'Fada' seguindo a instrução da task (raça fey), mas o texto mecânico ('Festeiro Feérico') na verdade concede o tipo ESPÍRITO, igual a Duende/Eiradaan/Sílfide/Suraggel no catálogo atual. Recomenda-se usar 'Espírito' para consistência com o resto do catálogo em vez de 'Fada' — sinalizado aqui para quem for popular o seed decidir. Size não é citado; assumido Médio (baixa estatura é descrita, mas nenhuma regra de tamanho Pequeno é dada)."
  }
]
```

---

## Known gaps

Mecânicas do livro que **não** têm um `Grant` type equivalente hoje e por
isso ficam com `grants: []` (ou aproximadas de forma explícita, comentada
acima em cada `AbilityDef`):

1. **Duende — Natureza Vegetal**: imunidade a atordoamento/metamorfose +
   "ganha TR de Fortitude quando normalmente não haveria" contra efeitos
   de planta monstruosa. Não há Grant de imunidade a condição nem de
   "concede TR extra".
2. **Duende — Florescer Feérico**: cura cujo custo em PM é escolhido em
   tempo real (limitado pela CON), aplicada no INÍCIO do PRÓXIMO turno.
   `healing` (byLevel) não modela custo variável nem delay de aplicação.
3. **Duende — Afinidade Elemental (Vegetação)**: "atravessa terreno difícil
   natural sem redução de deslocamento" — sem Grant de ignorar terreno.
   Redução de custo de "–1 PM ao reaprender a mesma magia" também não tem
   Grant (aparece em várias raças — Sátiro, Suraggel — sempre sem modelo).
4. **Duende — Encantar Objetos / Maldição / Metamorfose Animal / Sonhos
   Proféticos / Velocidade do Pensamento**: ações ativas totalmente
   bespoke (aplicar encanto arbitrário a item; efeito de status escolhido
   sobre um alvo; assumir forma selvagem escolhida; substituir resultado de
   d20 de outra criatura; ação padrão extra condicionada a pular o próximo
   turno). Nenhuma tem Grant type — ficam só com `description` textual,
   mesmo padrão já usado por `desejos` (Qareen) e `sorte-salvadora` (Hynne)
   no catálogo atual.
5. **Duende — Passo 1 (Animal) + Passo 3 (Dons) empilháveis**: o livro
   permite que o +1 de "Animal" caia no MESMO atributo escolhido nos
   Dons. O sistema de `choice`/`attributeChoice` não modela essa
   dependência cruzada entre dois choiceId — cada +1 é tratado como
   independente (o jogador ainda pode, na prática, escolher o mesmo
   atributo nas duas escolhas separadas, obtendo o mesmo resultado final).
6. **Duende — Tamanho variável**: o schema `Race` do banco tem um único
   campo `size` fixo por raça (mesma limitação documentada para o Suraggel
   no cabeçalho de `raceGrants.ts`). Como o Duende escolhe entre 4 tamanhos
   na criação, o valor de deslocamento/atributo de cada opção está
   modelado via `choice` em `DUENDE_GRANTS`, mas o campo `size` do seed
   fica fixo em "Médio" (default neutro) — a ficha real do personagem
   herda o Size correto assim que a escolha de Tamanho é resolvida pelo
   `choice`, então isso só afeta o valor "genérico" da linha do catálogo.
7. **Duende — Tabu**: penalidade de -5 em uma perícia é modelada (via
   `choice` + `skillBonus` negativo), mas a consequência narrativa de
   desrespeitar o tabu (fatigado → exausto → morte em dias sucessivos) é
   puramente narrativa, sem Grant.
8. **Eiradaan — Magia Instintiva**: "+1 PM para gastar em aprimoramentos ao
   lançar uma magia" (não cumulativo com bolsa de pó) não tem Grant type —
   o sistema hoje só reduz custo (`pmCostReduction`), não concede PM extra
   restrito a aprimoramentos.
9. **Eiradaan — Sentidos Místicos**: efeito permanente/inato de Visão
   Mística (não uma magia lançável) — aproximado concedendo acesso à magia
   via `spell` grant, igual ao padrão já usado em `visao-ferica` (Duende).
10. **Eiradaan — Canção da Melancolia**: "role dois dados, use o pior" é
    desvantagem em teste de resistência específico — o sistema de Grant
    não tem um tipo para alterar o MÉTODO de rolagem (só soma bônus/
    penalidade fixos).
11. **Galokk — Força dos Titãs**: explosão de dados condicionada a rolar o
    máximo no dado de dano, limitada pela Força — sem Grant type (não é
    `damageDice`, que só adiciona uma tabela fixa por nível).
12. **Meio-Elfo — Sangue Élfico**: "+1 PM a cada nível ímpar, incluindo o
    1º" é uma progressão em degraus (1, 3, 5, 7…), não linear.
    `{ type:"pm", base, perLevel }` só modela incremento constante por
    nível — aproximado com `perLevel:0.5`, que acerta o total acumulado em
    níveis pares mas pode ficar 0.5 PM defasado em níveis ímpares
    intermediários (arredondamento fica a cargo do resolvedor). Também
    "conta como elfo para efeitos de raça" é uma tag semântica sem Grant
    equivalente hoje.
13. **Sátiro — Instrumentista Mágico**: a condição "se estiver empunhando
    um instrumento musical" não existe no vocabulário de
    `lib/engine/conditions.ts` (que só cobre armadura/escudo/tamanho/
    proficiência) — as 4 magias são concedidas incondicionalmente; caberia
    adicionar uma condição intrínseca `"empunhando-instrumento"` ao
    registry se o produto quiser aplicar o gate de fato.
14. **Spells faltando no catálogo** (`src/lib/constants/spells.ts`): as
    seguintes magias citadas pelo livro não existem hoje em `SpellDef` —
    os grants `{ type:"spell", spellId:"..." }` que as referenciam ficam
    "pendurados" até serem adicionadas: `controlar-plantas`,
    `invisibilidade` (1º círculo — só existe `invisibilidade-2`, de 2º
    círculo, que é um efeito diferente), `criar-elementos`,
    `armamento-da-natureza`, `voz-divina`, `purificacao`.
15. **Sátiro — creatureType**: sinalizado no bloco JSON acima — o texto
    mecânico da ability ("Festeiro Feérico") diz "criatura do tipo
    espírito", igual às outras raças-fada do catálogo (Duende, Eiradaan,
    Sílfide, Suraggel), mas a instrução da task pedia avaliar Sátiro como
    "Fada". Registrado como "Fada" no JSON por instrução explícita, com
    a divergência anotada para quem for popular o seed decidir qual
    convenção seguir.
```
