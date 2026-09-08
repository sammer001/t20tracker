// ============================================================
// CATÁLOGO DE HABILIDADES (AbilityDef) — Parte A
// ============================================================
//
// O motor concede ACESSO a uma habilidade via grant `{ type:'ability', abilityId }`.
// Este é o catálogo do QUE a habilidade é. O campo `grants` é RECURSIVO: ao
// conceder uma habilidade, o resolvedor aplica os grants internos dela
// (efeitos passivos) — ver lib/engine/grants.ts (case "ability").
//
// NB: distinto de `Ability` (lib/constants/classAbilities.ts), que é metadado de
// SUB-ESCOLHA do wizard. Aqui é o efeito mecânico consumido pelo pipeline.
//
// Conteúdo de livro fica como TODO — esta entrega é só schema/motor.

import type { Grant, Scaled } from "../../types/grants";
import { WEAPON_FAMILIES, weaponFamilyLabel } from "../constants/weaponFamilies";
import type { Aprimoramento } from "../constants/spells";
import { skillBonus } from "../engine/grants";

export interface AbilityDef {
  id: string;
  name: string;
  type: "passive" | "active" | "reaction";
  pmCost?: number;          // se ativa/reação
  execution?: string;         // ação, movimento, reação…
  dailyUsages?: Scaled;       // escalável por nível/patamar (Parte C)
  grants?: Grant[];          // efeitos passivos — EXPANDIDOS recursivamente
  upgrades?: Aprimoramento[];
  description: string;         // TODO: conteúdo do livro
}

// Registro por id. Entradas abaixo são ESTRUTURAIS (ilustram o schema +
// exercitam a expansão recursiva); o conteúdo textual entra depois.
const BASE_ABILITY_DEFS: Record<string, AbilityDef> = {

  // Humano
  "versatil":{
    id:"versatil",
    name:"Versátil",
    type:"passive",
    grants:[
      { type:"choice", choiceId:"humano-versatil", pick:2,
        options:[], query:{ entity:"skill" },
        swappable:{ match:"skill", to:{ type:"choice", choiceId:"humano-versatil-poder", pick:1, options:[], query:{ entity:"power", category:["combat","destiny","magic","tormenta","race"] } } },
      },
    ],
    description:"Você se torna treinado em duas pericias a sua escolha (não precisam ser da sua classe). Você pode trocar uma dessas perícias por um poder geral a sua escolha."
  },

  // Anão:
  "devagar-sempre":{
    id:"devagar-sempre",
    name:"Devagar e Sempre",
    type:"passive",
    grants:[
      { type:"movement", mode:"walk", value:6, ignoreLoadPenalty:true },
    ],
    description:"Seu deslocamento é 6m (em vez de 9m). Porém seu deslocamento não é reduzido por uso de armadura ou excesso de carga."
  },
  "duro-como-pedra":{
    id:"duro-como-pedra",
    name:"Duro como Pedra",
    type:"passive",
    grants:[
      { type:"pv", base:3, perLevel:1 },
    ],
    description:"Você recebe +3 pontos de vida (PV) no 1º nível e +1 por nível seguinte."
  },
  "tradicao-heredrimm":{
    id:"tradicao-heredrimm",
    name:"Tradição de Heredrimm",
    type:"passive",
    grants:[
      { type:"weaponCategory", weapons:["machado","martelo","marreta","picareta"], treatAs:"simples" },
      { type:"attackBonus", source:{ flat:2 }, weaponGroup:"axes-and-hammers" },
    ],
    description:"Você é perito nas armas tradicionais anãs, seja por ter treinado com elas, seja por usá-las como ferramentas de ofício. Para você, todos os machados, martelos, marretas e picaretas são armas simples. Você recebe +2 em ataques com essas armas."
  },


  //Dahllan
  "amiga-das-plantas": {
    id: "amiga-das-plantas",
    name: "Amiga das Plantas",
    type: "active",
    grants: [
      { type: "spell", spellId: "controlar-plantas", divine: true, bonusKnown: 1 },
    ],
    description: "Você pode lançar Controlar Plantas (atributo-chave Sabedoria).",
  },

  "armadura-alihanna": {
    id: "armadura-alihanna",
    name: "Armadura de Alihanna",
    type: "active",
    pmCost: 1,
    grants: [{ type: "defense", value: 2 }],
    description: "Você pode gastar uma ação de movimento e 1 PM para transformar sua pele em casca de árvore, recebendo +2 na Defesa até o fim da cena.",
  },
  "empatia-selvagem":{
    id:"empatia-selvagem",
    name:"Empatia Selvagem",
    type:"passive",
    grants:[],
    description:"Você pode se comunicar com animais por meio de linguagem corporal e vocalizações. Você pode usar Adestramento para mudar atitude e persuasão com animais (veja Diplomacia nas regras). Caso receba essa habilidade novamente recebe +2 em Adestramento."
  },

//Elfo (todas as abilities raciais aqui.)

  "graca-glorienn":{
    id:"graca-glorienn",
    name:"Graça de Glórienn",
    type:"passive",
    grants:[
      { type:"movement", mode:"walk" , value:12}
    ],
    description:"Seu deslocamento é 12m (em vez de 9m).",
  },

  "sangue-magico":{
    id:"sangue-magico",
    name:"Sangue Mágico",
    type:"passive",
    grants:[
      { type:"pm", perLevel:1 }
    ],
    description:"Você recebe +1 ponto de mana por nível."
  },

  "sentidos-elficos":{
    id:"sentidos-elficos",
    name:"Sentidos Élficos",
    type:"passive",
    grants:[
      { type: "skillBonus", skill: "Misticismo", value:2 },
      { type: "skillBonus", skill:  "Percepção", value:2 },
      { type: "sense", sense:"lowlight" }
    ],
    description:"Você recebe visão na penumbra e +2 em Misticismo e Percepção."
  },

// Goblin:

  "engenhoso":{ //na build atual não concede nada mecanicamente falando, é meramente RP.
    id:"engenhoso",
    name: "Engenhoso",
    type: "passive",
    grants:[],
    description:"Você não sofre penalidades em testes de perícia por não usar ferramentas. Se usar a ferramenta necessária, recebe +2 no teste de perícia.",
  },

  "espelunqueiro":{
    id: "espelunqueiro",
    name: "Espelunqueiro",
    type: "passive",
    grants:[
      { type:"sense",sense:"darkvision"}
    ],
    description:"Você recebe visão no escuro e deslocamento de escalada igual ao seu deslocamento terrestre."
  },

  "peste-esguia":{
    id:"peste-esguia",
    name:"Peste Esguia",
    type:"passive",
    grants:[
      { type:"movement", mode:"walk", value:9 },
    ],
    description:"Seu tamanho é pequeno (veja Tamanhos), mas seu deslocamento se mantém 9m. Apesar de pequenos, goblins são rápidos."
  },

  "rato-ruas":{
    id: "rato-ruas",
    name: "Rato das Ruas",
    type: "passive",
    grants:[
      { type: "skillBonus", skill:"Fortitude", value:2 }
    ],
    description:"Você recebe +2 em Fortitude e sua recuperação de PV e PM nunca é inferior ao seu nível."
  },

// Lefou
  "cria-tormenta":{ // Na build atual não faz nada, saving throw não está implementado.
    id:"cria-tormenta",
    name:"Cria da Tormenta",
    type:"passive",
    grants:[],
    description:"Você é uma criatura do tipo Monstro e recebe +5 em testes de resistência contra efeitos causados por lefeu e pela Tormenta.",
  },

  "deformidade":{
    id:"deformidade",
    name:"Deformidade",
    type:"passive",
    grants: [
    // Deformidade A — pode virar um poder da Tormenta (o query é a "troca"):
    {
      type: "choice",
      choiceId: "lefou-deformidade-a",
      pick: 1,
      options: [ /* os benefícios da tabela de deformidade, como grants */ ],
      query: { entity: "power", category: ["tormenta"] },
    },
    {
      type: "choice",
      choiceId: "lefou-deformidade-b",
      pick: 1,
      options: [{ type:"skillChoice", choiceId:"lefou-skillChoice",pick:1,options:[
        "Acrobacia","Adestramento","Atletismo","Atuação","Cavalgar",
        "Conhecimento","Cura","Diplomacia","Enganação","Fortitude",
        "Furtividade","Guerra","Iniciativa","Intimidação","Intuição",
        "Investigação","Jogatina","Ladinagem","Luta","Misticismo","Nobreza",
        "Ofício","Percepção","Pilotagem","Pontaria","Reflexos","Religião",
        "Sobrevivência","Vontade"
      ] }],
    },
  ],
    description:"Todo Lefou possui defeitos fisicos que, embora desagradáveis, conferem certas vantagens. Você recebe +2 em duas perícias a sua escolha. Cada um desses bônus conta como um poder da Tormenta (exceto para perda de Carisma). Você pode trocar um desses bônus por um Poder da Tormenta a sua escolha (ele também não conta para perda de Carisma)."
  },

  // Minotauro:

    "chifres":{ // Adicionar arma chifres aos grants depois de criada.
      id:"chifres",
      name:"Chifres",
      type:"active",
      grants:[],
      description:"Você possui uma arma natural de chifres (dano 1d6, critico 2x, perfuração). Uma vez por rodada, quando usa a ação agredir para atacar ou outro tipo de arma, você pode gastar 1 PM para fazer um ataque corpo a corpo extra com os chifres."
    },
    "couro-rigido":{
      id:"couro-rigido",
      name:"Couro Rígido",
      type:"passive",
      grants:[
        { type: "defense", value:1}
      ],
      description:"Sua pele é dura como a de um touro. Você recebe +1 na Defesa."
    },
    "faro":{ // Na build atual não aplica nada ao personagem.
      id: "faro",
      name:"Faro",
      type:"passive",
      grants:[],
      description:"Você tem olfato apurado. Contra inimigos em alcance curto que não possa ver, você não fica desprevinido e camuflagem total lhe causa apenas 20% de chance de falha."
    }, 
    "medo-altura":{ // Na build atual não aplica nada ao personagem.
      id:"medo-altura",
      name:"Medo de Altura",
      type:"passive",
      grants:[],
      description:"Se estiver adjacente a uma queda de 3m ou mais de altura (como buraco ou penhasco), você fica abalado."
    },

  // Qareen:

    "desejos":{ // Na build atual não aplica nada ao personagem.
      id:"desejos",
      name:"Desejos",
      type:"passive",
      grants:[],
      description:"Se lançar uma magia que alguém tenha pedido desde seu último turno, o custo da magia diminui em -1 PM. Fazer um desejo ao Qareen é uma ação livre."
    },
    "resistencia-elemental":{
      id:"resistencia-elemental",
      name:"Resistência Elemental",
      type:"passive",
      // Escolhe 1 elemento → redução 10 ao tipo de dano correspondente.
      // Mapeamento elemento→dano segue o fonte-elemental do Golem (água=frio,
      // ar=trovão, fogo=fogo, terra=ácido) + luz/trevas. Strings PT sem acento
      // (convenção do mock); reconciliar com "thunder" de grantedPowers quando
      // o sistema de dano/resistência for ligado.
      grants:[
        { type:"choice", choiceId:"qareen-resistencia-elemental", pick:1, options:[
          { type:"resistance", damageType:"fogo", value:10 },
          { type:"resistance", damageType:"frio", value:10 },
          { type:"resistance", damageType:"acido", value:10 },
          { type:"resistance", damageType:"trovao", value:10 },
          { type:"resistance", damageType:"luz", value:10 },
          { type:"resistance", damageType:"trevas", value:10 },
        ] },
      ],
      description:"Conforme sua ascendência, você recebe redução de 10 a um tipo de dano. Escolha uma:"
    },
    "tatuagem-mistica":{
      id:"tatuagem-mistica",
      name:"Tatuagem Mística",
      type:"passive",
      // Escolhe 1 magia arcana de 1º círculo (todas as escolas). castingAttr:"cha"
      // gruda Carisma NA magia escolhida (multiclasse-safe). O "-1 PM ao reaprender"
      // depende de level-up — fora do escopo atual.
      grants:[
        { type:"choice", choiceId:"qareen-tatuagem-mistica", pick:1, options:[],
          query:{ entity:"spell", circle:1, tradition:"arcana", castingAttr:"cha" } },
      ],
      description:"Você pode lançar uma magia de 1º circulo a sua escolha (atributo-chave Carisma). Caso aprenda novamente essa magia, seu custo diminui em -1 PM."
    },

  // Golem
    "chassi":{
      id:"chassi",
      name:"Chassi",
      type:"passive",
      // Deslocamento 6m: mesmo padrão do Anão (movement walk 6). NÃO leva
      // ignoreLoadPenalty — o Golem sofre penalidade de armadura (ao contrário do
      // Anão). A penalidade de armadura -2 em si não tem grant: fica como TODO.
      grants:[
        { type:"defense", value:2 },
        { type:"movement", mode:"walk", value:6 },
      ],
      description:"Seu corpo artificial é resistente,mas rígido. Você recebe +2 na Defesa, mas possui penalidade de armadura -2 e seu deslocamento é 6m. Você leva um dia para vestir ou remover uma armadura (pois precisa acoplar as peças dela a seu chassi)."
    }, 
    "criatura-artificial":{
      id:"criatura-artificial",
      name:"Criatura Artificial",
      type:"passive",
      // Imunidade a veneno via resistência 999 (convenção do mock). Imunidade a
      // doença/fadiga/sangramento e a regra de não-cura NÃO têm grant — TODO.
      grants:[
        { type:"sense", sense:"darkvision" },
        { type:"resistance", damageType:"veneno", value:999 },
      ],
      description:"Você é uma criatura do tipo construto. Recebe visão no escuro e imunidade a doenças, fadiga, sangramento e venenos. Além disso, não precisa respirar, se alimentar ou dormir. Por fim, não recupera pontos de vida por descanso e não se beneficia de magias de cura e itens ingeríveis (comidas, poções etc.). Você precisa ficar inerte por oito horas por dia para recarregar sua fonte de energia. Se fizer isso, recupera PM como se tivesse descansado em condições normais (golens não são afetados por condições boas ou ruins de descanso).",
    },
    "proposito-criacao":{
      id:"proposito-criacao",
      name:"Propósito de Criação",
      type:"passive",
      grants:[],
      description:"Como uma criatura artificial, você já foi construído “pronto”. Não teve uma infância, portanto, não tem direito a escolher uma origem e receber benefícios por ela."
    },
    "fonte-elemental":{
      id:"fonte-elemental",
      name:"Fonte Elemental",
      type:"passive",
      grants:[
        { type:"choice", choiceId:"golem-fonte-elemental", pick:1, options:[
          { type:"grantBundle", label:"Água (Frio)",    grants:[{ type:"resistance", damageType:"frio",   value:999 }] },
          { type:"grantBundle", label:"Ar (Trovão)",    grants:[{ type:"resistance", damageType:"trovao", value:999 }] },
          { type:"grantBundle", label:"Fogo (Fogo)",    grants:[{ type:"resistance", damageType:"fogo",   value:999 }] },
          { type:"grantBundle", label:"Terra (Ácido)",  grants:[{ type:"resistance", damageType:"acido",  value:999 }] },
        ] },
        // ponytail: cura PV ao sofrer dano do elemento escolhido — sem grant tipo, TODO
      ],
      description:"Escolha entre água (frio), ar (trovão), fogo (fogo) e terra (ácido). Você é imune a dano causado por essa energia. Além disso, se fosse sofrer dano mágico dessa energia, em vez disso cura PV em quantidade igual à metade do dano. Por exemplo, se um golem com espírito elemental do fogo é atingido por uma Bola de Fogo que causa 30 pontos de dano, em vez de sofrer esse dano, ele recupera 15 PV."
    },

  // Hynne
    "arremessador":{
      id:"arremessador",
      name:"Arremessador",
      type:"passive",
      grants:[],
      description:"Seu dano com fundas e armas de arremesso aumenta em um passo."
    },
    "pequeno-rechonchudo":{
      id:"pequeno-rechonchudo",
      name:"Pequeno e Rechonchudo",
      type:"passive",
      grants:[
        { type:"movement", mode:"walk", value:6 },
        { type:"skillBonus", skill:"Enganação", value:2 },
        { type:"attributeSwap", scope:{ kind:"skill", skill:"Atletismo" }, from:"str", to:"dex" },
        // Tamanho Pequeno vem de RACE_SIZE (constants/sizes.ts), não de um grant.
      ],
      description:"Seu tamanho é Pequeno e seu deslocamento é 6m. Você recebe +2 em Enganação e usa o modificador de Destreza para Atletismo (em vez de Força)."
    },
    "sorte-salvadora":{
      id:"sorte-salvadora",
      name:"Sorte Salvadora",
      type:"passive",
      grants:[],
      description:"Você pode gastar 1 PM para rolar novamente um teste de resistência recém realizado."
    },
  // Kliren
      "hibrido":{
        id:"hibrido",
        name:"Híbrido",
        type:"passive",
        grants:[
          { type:"skillChoice", choiceId:"kliren-hibrido", pick:1, options:[
            "Acrobacia","Adestramento","Atletismo","Atuação","Cavalgar",
            "Conhecimento","Cura","Diplomacia","Enganação","Fortitude",
            "Furtividade","Guerra","Iniciativa","Intimidação","Intuição",
            "Investigação","Jogatina","Ladinagem","Luta","Misticismo","Nobreza",
            "Ofício","Percepção","Pilotagem","Pontaria","Reflexos","Religião",
            "Sobrevivência","Vontade"
          ] },
        ],
        description:" Sua natureza multifacetada fez com que você aprendesse conhecimentos variados. Você se torna treinado em uma perícia a sua escolha (não precisa ser da sua classe)."
      },
      "engenhosidade":{
        id:"engenhosidade",
        name:"Engenhosidade",
        type:"passive",
        grants:[],
        description:" Quando faz um teste de atributo ou perícia, você pode gastar 2 PM para substituir o modificador de atributo utilizado por Inteligência. Por exemplo, ao fazer um teste de Atletismo você pode gastar 2 PM para usar seu modificador de Inteligência em vez do modificador de Força. Caso receba essa habilidade novamente, seu custo é reduzido em 1 PM."
      },
      "ossos-frageis":{
        id:"ossos-frageis",
        name:"Ossos Frágeis",
        type:"passive",
        grants:[],
        description:"Você sofre 1 ponto de dano adicional por dado de dano de impacto. Por exemplo, se for atingido por uma clava (dano 1d6), sofre 1d6+1 pontos de dano. Se cair de 3m de altura (dano 2d6), sofre 2d6+2 pontos de dano."
      },
      "vanguardista":{
        id:"vanguardista",
        name:"Vanguardista",
        type:"passive",
        // A escolha da especialização de Ofício não é modelada (Ofício é perícia
        // única no sistema); aplica-se +2 plano em Ofício.
        grants:[
          { type:"proficiency", proficiencyId:"firearms" },
          { type:"skillBonus", skill:"Ofício", value:2 },
        ],
        description:"Você recebe proficiencia em armas de fogo e +2 em testes de Ofício (um qualquer a sua escolha)."
      },
  // Medusa
      "cria-megalokk":{
        id:"cria-megalokk",
        name:"Cria de Megalokk",
        type:"passive",
        // Tipo "monstro" é creatureType da Raça (Medusa), não um grant.
        grants:[
          { type:"sense", sense:"darkvision" },
        ],
        description:"Você é uma criatura do tipo monstro e recebe visão no escuro."
      },
      "natureza-venenosa":{
        id:"natureza-venenosa",
        name:"Natureza Venenosa",
        type:"active",
        // Parte passiva: resistência a veneno 5. A ação de envenenar arma (1 PM,
        // +1d12 veneno) é ATIVA e não vira grant.
        grants:[
          { type:"resistance", damageType:"veneno", value:5 },
        ],
        description:"Você recebe resistência a veneno 5 e pode gastar uma ação de movimento e 1 PM para envenenar uma arma que esteja empunhando. A arma causa 1d12 pontos de dano de veneno adicional. O veneno dura até acertar um ataque ou até o fim da cena (o que vier primeiro)."
      },
      "olhar-atordoante":{
        id:"olhar-atordoante",
        name:"Olhar Atordoante",
        type:"active",
        grants:[],
        description:"Você pode gastar uma ação de movimento e 1 PM para forçar uma criatura em alcance curto a fazer um teste de Fortitude (CD Car). Se a criatura falhar, fica atordoada por uma rodada. Se passar, fica imune a esta habilidade por um dia."
      },
  // Osteon
      "armadura-ossea":{
        id:"armadura-ossea",
        name:"Armadura Óssea",
        type:"passive",
        grants:[
          { type:"resistance", damageType:"corte", value:5 },
          { type:"resistance", damageType:"frio", value:5 },
          { type:"resistance", damageType:"perfuracao", value:5 },
        ],
        description:"Você recebe resistência a corte, frio e perfuração 5."
      },
      "memoria-postuma":{
        id:"memoria-postuma",
        name:"Memória Póstuma",
        type:"passive",
        grants:[
          { type:"choice", choiceId:"osteon-memoria-postuma", pick:1,
            options:[], query:{ entity:"skill" },
            swappable:{ match:"skill", to:{ type:"choice", choiceId:"osteon-memoria-postuma-poder", pick:1, options:[], query:{ entity:"power", category:["combat","destiny","magic","tormenta","race"] } } },
            // ponytail: opção "habilidade de outra raça" não modelável estaticamente — TODO
          },
        ],
        description:" Você se torna treinado em uma perícia (não precisa ser da sua classe) ou recebe um poder geral a sua escolha. Como alternativa, você pode ser um osteon de outra raça humanoide que não humano. Neste caso, você ganha uma habilidade dessa raça a sua escolha. Se a raça era de tamanho diferente de Médio, você também possui sua categoria de tamanho."
      },
      "natureza-esqueletica":{
        id:"natureza-esqueletica",
        name:"Natureza Esquelética",
        type:"passive",
        // Imunidade a veneno via resistência 999 (convenção do mock). Imunidade a
        // doença/fadiga/sangramento, cura-causa-dano e trevas-cura: sem grant — TODO.
        grants:[
          { type:"sense", sense:"darkvision" },
          { type:"resistance", damageType:"veneno", value:999 },
        ],
        description:" Você é uma criatura do tipo morto-vivo. Recebe visão no escuro e imunidade a doenças, fadiga, sangramento e venenos. Além disso,não precisa respirar, se alimentar ou dormir. Por fim, magias e habilidades de cura causam dano em você, mas dano de trevas recupera seus PV, e você não se beneficia por itens ingeríveis (comidas, poções etc.)."
      },
      "preco-nao-vida":{
        id:"preco-nao-vida",
        name:"Preço da Não Vida",
        type:"passive",
        grants:[],
        description:"Você precisa passar 8 horas sob a luz de estrelas ou no subterrâneo. Se fizer isso, recupera PV e PM como se tivesse descansado em condições normais. Caso contrário, não recupera PV e PM e sofre os mesmos efeitos de fome."
      },
  // Sereia/Tritão
      "cancao-dos-mares":{
        id:"cancao-dos-mares",
        name:"Canção dos Mares",
        type:"passive",
        // Escolhe 2 magias da lista. FALTAM em spells.ts: "comando" e "despedacar"
        // — adicionar lá e incluir como options aqui. Atributo Carisma não modelado.
        grants:[
          { type:"choice", choiceId:"sereia-cancao-dos-mares", pick:2, options:[
            { type:"spell", spellId:"amedrontar" },
            { type:"spell", spellId:"enfeiticar" },
            { type:"spell", spellId:"hipnotismo" },
            { type:"spell", spellId:"sono" },
            // TODO: { type:"spell", spellId:"comando" },
            // TODO: { type:"spell", spellId:"despedacar" },
          ] },
        ],
        description:" Você pode lançar duas das magias a seguir: Amedrontar, Comando, Despedaçar, Enfeitiçar, Hipnotismo ou Sono (atributo-chave Carisma). Caso aprenda novamente uma dessas magias, seu custo diminui em -1 PM."
      },
      "mestre-tridente":{
        id:"mestre-tridente",
        name:"Mestre do Tridente",
        type:"passive",
        grants:[
          { type:"weaponCategory", weapons:["Tridente"], treatAs:"simples" },
          { type:"damageBonus", source:{ flat:2 }, weaponGroup:"azagaias-lancas-tridentes" },
        ],
        description:"Para você, o tridente é uma arma simples. Além disso, você recebe +2 em rolagens de dano com azagaias, lanças e tridentes."
      },
      "transformacao-anfibia":{
        id:"transformacao-anfibia",
        name:"Transformação Anfíbia",
        type:"passive",
        // Respirar sob a água é RP/regra sem grant. Deslocamento de natação 12m sim.
        grants:[
          { type:"movement", mode:"swim", value:12 },
        ],
        description:"Você pode respirar debaixo d'água e possui uma cauda que fornece deslocamento de natação 12m. Quando fora d'água, sua cauda desaparece e dá lugar a pernas (deslocamento 9m). Se permanecer mais de um dia sem contato com água, você não recupera PM com descanso até voltar para a água (ou, pelo menos, tomar um bom banho!)."
      },
   // Sílfide
      "asas-borboleta":{
        id:"asas-borboleta",
        name:"Asas de Borboleta",
        type:"passive",
        grants:[
          { type:"movement", mode:"fly", value:9 },
          // ponytail: tamanho Minúsculo sem grant size; imunidade a queda sem damageType; voo 12m c/ custo 1 PM/rodada fora do escopo — TODO
        ],
        description:"Seu tamanho é Minúsculo. Você pode flutuar a 1,5m do chão com deslocamento 9m. Isso permite que você ignore terreno difícil e o torna imune a dano por queda (a menos que esteja inconsciente). Você pode gastar 1 PM por rodada para voar com deslocamento de 12m."
      },
      "espirito-natureza":{
        id:"espirito-natureza",
        name:"Espirito da Natureza",
        type:"passive",
        // Tipo "espírito" é creatureType da Raça. "Falar com animais" é RP, sem grant.
        grants:[
          { type:"sense", sense:"lowlight" },
        ],
        description:"Você é uma criatura do tipo espírito, recebe visão na penumbra e pode falar com animais livremente."
      },
      "magia-fadas":{
        id:"magia-fadas",
        name:"Magia das Fadas",
        type:"passive",
        // Escolhe 2 magias da lista. Atributo-chave Carisma NÃO é modelado por
        // magia (mesma limitação de luz-sagrada). Todas as 4 magias existem.
        grants:[
          { type:"choice", choiceId:"silfide-magia-fadas", pick:2, options:[
            { type:"spell", spellId:"criar-ilusao" },
            { type:"spell", spellId:"enfeiticar" },
            { type:"spell", spellId:"luz" },
            { type:"spell", spellId:"sono" },
          ] },
        ],
        description:"Você pode lançar duas das magias a seguir: Criar Ilusão, Enfeitiçar, Luz (como uma magia arcana) e Sono (atributo-chave Carisma). Caso aprenda novamente uma dessas magias, seu custo diminui em -1 PM."
      },

  // Suraggel
      "heranca-divina":{
        id:"heranca-divina",
        name:"Herança Divina",
        type:"passive",
        // Tipo "espírito" é o campo creatureType da Raça (Suraggel), não um grant.
        grants:[
          { type:"sense", sense:"darkvision" },
        ],
        description:"Você é uma criatura do tipo espírito e recebe visão no escuro."
      },
      "luz-sagrada:aggelus":{
        id:"luz-sagrada:aggelus",
        name:"Luz Sagrada",
        type:"passive",
        // Conjura Luz como magia divina com atributo-chave Carisma (castingAttr).
        grants:[
          { type:"skillBonus", skill:"Diplomacia", value:2 },
          { type:"skillBonus", skill:"Intuição", value:2 },
          { type:"spell", spellId:"luz", divine:true, castingAttr:"cha" },
        ],
        description:"Você recebe +2 em Diplomacia e Intuição. Além disso, pode lançar Luz (como uma magia divina; atributo-chave Carisma). Caso aprenda novamente esta magia, o custo para lançá-la diminui em -1 PM."
      },
      "sombras-profanas:sulfure":{
        id:"sombras-profanas:sulfure",
        name:"Sombras Profanas",
        type:"passive",
        // Conjura Escuridão como magia divina com atributo-chave Inteligência (castingAttr).
        grants:[
          { type:"skillBonus", skill:"Enganação", value:2 },
          { type:"skillBonus", skill:"Furtividade", value:2 },
          { type:"spell", spellId:"escuridao", divine:true, castingAttr:"int" },
        ],
        description:" Você recebe +2 em Enganação e Furtividade. Além disso, pode lançar a magia Escuridão (como uma magia divina, atributo-chave Inteligência). Caso aprenda novamente esta magia, o custo para lançá-la diminui em -1 PM."
      },
      
  // Trog
      "mau-cheiro":{
        id:"mau-cheiro",
        name:"Mau Cheiro",
        type:"passive",
        grants:[],
        description:"Você pode gastar uma ação padrão e 2 PM para expelir um gás fétido. Todas as criaturas (exceto trogs) em alcance curto devem passar em um teste de Fortitude (CD Con) ou ficarão enjoadas durante 1d6 rodadas. Uma criatura que passe no teste de resistência fica imune a esta habilidade por um dia."
      },
      "mordida":{
        id:"mordida",
        name:"Mordida",
        type:"active",
        grants:[],
        description:"Você possui um ataque natural de mordida (dano 1d6, crítico x2, perfuração). Quando usa a ação ataque, pode gastar 1 PM para fazer um ataque corpo a corpo extra com a mordida."
      },
      "reptiliano":{
        id:"reptiliano",
        name:"Reptiliano",
        type:"passive",
        // Tipo "monstro" é creatureType da Raça. O +5 Furtividade é condicional:
        // condição intrínseca "sem-armadura" (ver engine/conditions.ts).
        grants:[
          { type:"sense", sense:"darkvision" },
          { type:"defense", value:1 },
          { type:"conditional", when:"sem-armadura", grants:[
            { type:"skillBonus", skill:"Furtividade", value:5 },
          ] },
        ],
        description:"Você é uma criatura do tipo monstro e recebe visão no escuro, +1 na Defesa e, se estiver sem armadura ou roupas pesadas, +5 em Furtividade."
      },
      "sangue-frio":{
        id:"sangue-frio",
        name:"Sangue Frio",
        type:"passive",
        grants:[],
        description:"Você sofre 1 ponto de dano adicional por cada dado de dano de frio."
      },

  // ── Bardo ──────────────────────────────────────────────────
  "inspiracao-bardo":{
    id:"inspiracao-bardo",
    name:"Inspiração",
    type:"passive",
    dailyUsages:{ attr:"cha" },
    grants:[],
    description:"Uma vez por rodada, você pode gastar uma ação de movimento para inspirar um aliado que possa ouvi-lo. O aliado recebe um bônus em uma rolagem de sua escolha; o tipo de bônus depende do subtipo de Inspiração que você possuir. O número de usos por dia é igual ao seu modificador de Carisma.",
  },

  // ── Lena: cura ───────────────────────────────────────────────
  // As tres sao passivas (sem custo de PM), entao valem sempre.
  "lena-cura-gentil":{
    id:"lena-cura-gentil",
    name:"Cura Gentil",
    type:"passive",
    // "habilidades MAGICAS de cura" — a pericia Cura fica de fora.
    grants:[{ type:"healBonus", source:{ attr:"cha" }, magicalOnly:true }],
    description:"Voce soma seu Carisma aos PV restaurados por suas habilidades magicas de cura.",
  },
  "lena-aura-restauradora":{
    id:"lena-aura-restauradora",
    name:"Aura Restauradora",
    type:"passive",
    // Vale para voce e aliados em alcance curto; a ficha so calcula a sua.
    grants:[{ type:"healPerDie", value:1 }],
    description:"Efeitos de cura usados por voce e seus aliados em alcance curto recuperam +1 PV por dado.",
  },
  "lena-curandeira-perfeita":{
    id:"lena-curandeira-perfeita",
    name:"Curandeira Perfeita",
    type:"passive",
    // Entra so o +2 com a maleta comum. O "sempre escolher 10" e o +5 da
    // maleta aprimorada dependem de vocabulario que nao existe (regra de
    // rolagem e qualidade de item).
    grants:[{ type:"skillBonus", skill:"Cura", value:2 }],
    description:"Sempre pode escolher 10 em testes de Cura, nao sofre penalidade sem maleta e recebe +2 com ela (+5 se aprimorada).",
  },
  // ── Poderes concedidos (divindades) ──────────────────────────
  // Os GRANTED_POWERS delegam para uma habilidade por id, mas estas quatro
  // nao existiam aqui — o { type:"ability" } deles nao resolvia nada. Todas
  // sao "active" (custam PM), entao so agem com o toggle ligado.
  "thwor-furia-divina":{
    id:"thwor-furia-divina",
    name:"Furia Divina",
    type:"active",
    pmCost:2,
    grants:[
      { type:"attackBonus", source:{ flat:2 }, weaponGroup:"melee" },
      { type:"damageBonus", source:{ flat:2 }, weaponGroup:"melee" },
    ],
    description:"2 PM: ate o fim da cena, +2 em ataques e dano corpo a corpo, mas nao pode usar Furtividade nem lancar magias.",
  },
  "arsenal-sangue-de-ferro":{
    id:"arsenal-sangue-de-ferro",
    name:"Sangue de Ferro",
    type:"active",
    pmCost:3,
    grants:[
      { type:"damageBonus", source:{ flat:2 } },
      { type:"resistance", damageType:"geral", value:5 },
    ],
    description:"3 PM: +2 em rolagens de dano e reducao de dano 5 ate o fim da cena.",
  },
  "azgher-espada-solar":{
    id:"azgher-espada-solar",
    name:"Espada Solar",
    type:"active",
    pmCost:1,
    // O livro pede arma de CORTE; o catalogo nao tem grupo por tipo de dano,
    // entao o escopo fica em corpo a corpo — mais amplo que a regra.
    grants:[
      { type:"damageDice", weaponGroup:"melee", byLevel:[{ min:1, dice:"1d6" }] },
    ],
    description:"1 PM: uma arma corpo a corpo de corte empunhada causa +1d6 de dano de fogo ate o fim da cena.",
  },
  // ── Habilidades de classe nível 1 que nunca tiveram entrada aqui ──
  // abilityLinks.test.ts não cobria classAbilities.ts até agora — estas
  // ids apareciam na ficha de Bárbaro/Ladino desde sempre sem fazer nada.
  "furia":{
    id:"furia",
    name:"Fúria",
    type:"active",
    pmCost:2,
    // "+1 PM a cada 5 níveis por +1" e a restrição de Furtividade/magia
    // ficam de fora — mesmo padrão de thwor-furia-divina (idêntica em regra).
    grants:[
      { type:"attackBonus", source:{ flat:2 }, weaponGroup:"melee" },
      { type:"damageBonus", source:{ flat:2 }, weaponGroup:"melee" },
    ],
    description:"2 PM: +2 em testes de ataque e rolagens de dano corpo a corpo, até parar de atacar/ser atacado por uma rodada. Não pode usar Furtividade nem lançar magias.",
  },
  "ladino-ataque-furtivo":{
    id:"ladino-ataque-furtivo",
    name:"Ataque Furtivo",
    type:"active",
    // Sem PM: condicional a "alvo desprevenido ou flanqueando", que a ficha
    // não sabe detectar sozinha — o jogador liga o toggle na rodada em que
    // a condição vale, como golpe-divino/azgher-espada-solar já fazem para
    // condições que também não são detectáveis automaticamente.
    grants:[
      { type:"damageDice", byLevel:[
        { min:1,  dice:"1d6" },
        { min:5,  dice:"2d6" },
        { min:9,  dice:"3d6" },
        { min:13, dice:"4d6" },
        { min:17, dice:"5d6" },
      ] },
    ],
    description:"Contra um alvo desprevenido ou enquanto flanqueia, causa dano extra (o dado aumenta a cada quatro níveis).",
  },
  "arsenal-conjurar-arma":{
    id:"arsenal-conjurar-arma",
    name:"Conjurar Arma",
    type:"active",
    pmCost:1,
    // Livro: "arma corpo a corpo ou de arremesso" == grupo derivado
    // melee-thrown (ver weaponBonuses.ts). +1 ataque/dano representa a arma
    // invocada; "20 munições"/"é mágica" ficam de fora, sem grant type.
    grants:[
      { type:"attackBonus", source:{ flat:1 }, weaponGroup:"melee-thrown" },
      { type:"damageBonus", source:{ flat:1 }, weaponGroup:"melee-thrown" },
    ],
    description:"1 PM: invoca uma arma corpo a corpo ou de arremesso na mão, +1 em ataque e dano, mágica, até o fim da cena.",
  },
  "khalmyr-dom-da-verdade":{
    id:"khalmyr-dom-da-verdade",
    name:"Dom da Verdade",
    type:"active",
    pmCost:2,
    // ponytail: "Percepção +5 CONTRA Enganação/Furtividade" vira +5 geral —
    // sem escopo situacional por perícia ainda (mesma lacuna de bônus
    // situacionais condicionais em outros poderes desta lista).
    grants:[
      { type:"skillBonus", skill:"Intuição", value:5 },
      { type:"skillBonus", skill:"Percepção", value:5 },
    ],
    description:"2 PM: até o fim da cena, +5 em Intuição e em Percepção contra Enganação e Furtividade.",
  },
  "khalmyr-espada-justiceira":{
    id:"khalmyr-espada-justiceira",
    name:"Espada Justiceira",
    type:"active",
    pmCost:1,
    // Livro pede arma de CORTE; sem grupo por tipo de dano, escopo em melee
    // (mesma decisão de azgher-espada-solar).
    grants:[{ type:"damageStep", value:1, weaponGroup:"melee" }],
    description:"1 PM: uma arma corpo a corpo de corte empunhada tem o dano aumentado em um passo até o fim da cena.",
  },
  "sszzaas-presas-venenosas":{
    id:"sszzaas-presas-venenosas",
    name:"Presas Venenosas",
    type:"active",
    pmCost:1,
    grants:[
      { type:"damageDice", weaponGroup:"melee", byLevel:[{ min:1, dice:"1d12" }] },
    ],
    description:"1 PM: envenena uma arma corpo a corpo empunhada — acertos causam +1d12 de perda de PV até acertar ou até o fim da cena.",
  },
  "presas-primordiais":{
    id:"presas-primordiais",
    name:"Presas Primordiais",
    type:"active",
    pmCost:1,
    // O ataque extra por 1 PM e o "dois passos se ja tiver mordida" ficam de
    // fora: acao ativa e progressao relativa, sem grant type.
    grants:[
      { type:"naturalWeapon", name:"Presas", damage:"1d6 perf", critMultiplier:2 },
    ],
    description:"1 PM: seus dentes viram presas afiadas ate o fim da cena — arma natural de mordida (1d6, critico x2, perfuracao).",
  },
  // ── Paladino ────────────────────────────────────────────────
  "cura-pelas-maos":{
    id:"cura-pelas-maos",
    name:"Cura pelas Maos",
    type:"active",
    pmCost:1,
    // Tabela do livro (2o nivel). Como no Golpe Divino, os PM extras sao
    // opcionais em jogo: a faixa e o maximo do nivel.
    grants:[
      { type:"healing", name:"Cura pelas Maos", pmCost:1, byLevel:[
        { min:2,  dice:"1d8+1" },
        { min:6,  dice:"2d8+2" },
        { min:10, dice:"3d8+3" },
        { min:14, dice:"4d8+4" },
        { min:18, dice:"5d8+5" },
      ] },
    ],
    description:"Acao de movimento + 1 PM: cura 1d8+1 PV de um alvo em alcance corpo a corpo (o dado aumenta a cada quatro niveis, gastando +1 PM).",
  },  "golpe-divino":{
    id:"golpe-divino",
    name:"Golpe Divino",
    type:"active",
    pmCost:2,
    // O livro: Carisma no TESTE DE ATAQUE e +1d8 no DANO (o dado antigo aqui
    // somava Carisma no dano, que é outra coisa). A tabela por nível é o
    // máximo — gastar os PM extras é opcional em jogo, então o toggle vale
    // pelo custo cheio do nível.
    grants:[
      { type:"attackBonus", source:{ attr:"cha" }, weaponGroup:"melee" },
      { type:"damageDice", weaponGroup:"melee", byLevel:[
        { min:1,  dice:"1d8" },
        { min:5,  dice:"2d8" },
        { min:9,  dice:"3d8" },
        { min:13, dice:"4d8" },
        { min:17, dice:"5d8" },
      ] },
    ],
    description:"Quando faz um ataque corpo a corpo, você pode gastar 2 PM para somar seu Carisma no teste de ataque e +1d8 na rolagem de dano (o dado aumenta a cada quatro níveis, gastando +1 PM).",
  },
  "abençoado":{
    id:"abençoado",
    name:"Abençoado",
    type:"passive",
    // O livro soma Carisma no TOTAL de PM (uma vez, no 1º nível) — não nas
    // resistências, como dizia a descrição errada daqui. Quem soma Carisma nas
    // resistências dos aliados é a Aura Sagrada, no 3º nível.
    grants:[{ type:"pm", value:{ attr:"cha" } }],
    description:"Você soma seu Carisma no seu total de pontos de mana no 1º nível. Além disso, torna-se devoto de uma divindade disponível para paladinos (Azgher, Khalmyr, Lena, Lin-Wu, Marah, Tanna-Toh, Thyatis ou Valkaria) — ou pode ser um paladino do bem, sem Poder Concedido e sem Obrigações & Restrições.",
  },
  "codigo-do-heroi":{
    id:"codigo-do-heroi",
    name:"Código do Herói",
    type:"passive",
    // ponytail: restrição comportamental (nunca mentir/trapacear/roubar, nunca recusar
    // ajuda a inocente) + penalidade de violação (perde todo PM) — sem grant de restrição.
    grants:[],
    description:"Você deve sempre manter sua palavra e nunca pode recusar um pedido de ajuda de alguém inocente. Além disso, nunca pode mentir, trapacear ou roubar. Se violar o código, perde todos os seus PM e só pode recuperá-los a partir do próximo dia.",
  },

  // ── Druida ──────────────────────────────────────────────────
  // Mesmo caso de clerigo-devoto-fiel logo abaixo: "2 poderes em vez de 1"
  // já é regra do motor de devoção (isDivineCasterClass inclui "druida" em
  // devotion.ts), não depende de grant nenhum aqui.
  "druida-devoto-fiel":{
    id:"druida-devoto-fiel",
    name:"Devoto Fiel",
    type:"passive",
    grants:[],
    description:"Você se torna devoto de Allihanna, Megalokk ou Oceano e recebe dois poderes concedidos a sua escolha, em vez de apenas um.",
  },

  // ── Clérigo ─────────────────────────────────────────────────
  "clerigo-devoto-fiel":{
    id:"clerigo-devoto-fiel",
    name:"Devoto Fiel",
    type:"passive",
    // Acesso à lista divina inteira já vem de CLASS_SPELL_TRADITIONS.clerigo;
    // "2 poderes concedidos em vez de 1" é regra do motor de devoção
    // (RULESET.devotion.divineCasterPowers), não um grant desta habilidade.
    grants:[],
    description:"Você se torna devoto de um deus maior e recebe dois poderes concedidos a sua escolha, em vez de apenas um.",
  },

  // ── Bucaneiro ───────────────────────────────────────────────
  "audacia":{
    id:"audacia",
    name:"Audácia",
    type:"passive",
    // ponytail: "soma Carisma no teste" (2 PM, exceto ataque) — sem grant de
    // bônus condicional-por-PM em teste de perícia genérico.
    grants:[],
    description:"Quando faz um teste de perícia, você pode gastar 2 PM para somar seu Carisma no teste. Você não pode usar esta habilidade em testes de ataque.",
  },
  "insolencia":{
    id:"insolencia",
    name:"Insolência",
    type:"passive",
    // +Car na Defesa, min(Car, nível), enquanto não em armadura pesada.
    grants:[{ type:"conditional", when:"sem-armadura-pesada", grants:[
      { type:"defense", value:{ attrCappedByLevel:"cha" } },
    ]}],
    description:"Você soma seu Carisma na Defesa, limitado pelo seu nível. Esta habilidade exige liberdade de movimentos; você não pode usá-la se estiver de armadura pesada ou imóvel.",
  },

  // ── Caçador ─────────────────────────────────────────────────
  "marca-da-presa":{
    id:"marca-da-presa",
    name:"Marca da Presa",
    type:"active",
    pmCost:1,
    grants:[],
    description:"Você pode gastar uma ação de movimento e 1 PM para analisar uma criatura em alcance curto. Até o fim da cena, você recebe bônus no dano contra essa criatura (escala com o nível: +1d4 a +2d10).",
  },
  "rastreador":{
    id:"rastreador",
    name:"Rastreador",
    type:"passive",
    grants:[
      { type:"skillBonus", skill:"Sobrevivência", value:2 },
    ],
    description:"Você recebe +2 em Sobrevivência. Além disso, pode se mover com seu deslocamento normal enquanto rastreia sem sofrer penalidades no teste.",
  },

  // ── Cavaleiro ───────────────────────────────────────────────
  "codigo-de-honra":{
    id:"codigo-de-honra",
    name:"Código de Honra",
    type:"passive",
    // ponytail: proibição de atacar oponente caído/desprevenido/pelas costas + penalidade
    // de violação (perde todo PM) — sem grant de restrição comportamental.
    grants:[],
    description:"Você não pode atacar um oponente pelas costas, caído, desprevenido ou incapaz de lutar. Se violar o código, perde todos os seus PM e só pode recuperá-los a partir do próximo dia.",
  },
  "baluarte":{
    id:"baluarte",
    name:"Baluarte",
    type:"active",
    pmCost:1,
    grants:[],
    description:"Quando sofre um ataque ou faz um teste de resistência, você pode gastar 1 PM para receber +2 na Defesa e nos testes de resistência até o início do seu próximo turno.",
  },

  // ── Inventor ────────────────────────────────────────────────
  "engenhosidade-inventor":{
    id:"engenhosidade-inventor",
    name:"Engenhosidade",
    type:"passive",
    // ponytail: "soma Inteligência no teste" (2 PM, exceto ataque) — mesmo gap de Audácia.
    grants:[],
    description:"Quando faz um teste de perícia, você pode gastar 2 PM para somar sua Inteligência no teste. Você não pode usar esta habilidade em testes de ataque.",
  },
  "prototipo":{
    id:"prototipo",
    name:"Protótipo",
    type:"passive",
    // ponytail: item inicial (superior ou 10 alquímicos, até T$ 500) — sem grant de "escolha de item por orçamento".
    grants:[],
    description:"Você começa o jogo com um item superior, ou com 10 itens alquímicos, com preço total de até T$ 500.",
  },

  // ── Lutador ─────────────────────────────────────────────────
  "briga":{
    id:"briga",
    name:"Briga",
    type:"passive",
    // Progressão do livro (Briga, 1º nível): a cada quatro níveis o dado sobe.
    grants:[
      { type:"unarmedDamage", byLevel:[
        { min:1,  dice:"1d6"  },
        { min:5,  dice:"1d8"  },
        { min:9,  dice:"1d10" },
        { min:13, dice:"2d6"  },
        { min:17, dice:"2d8"  },
        { min:20, dice:"2d10" },
      ] },
    ],
    description:"Seus ataques desarmados causam 1d6 pontos de dano (escala até 2d10 no 20º nível) e podem causar dano letal ou não letal, sem penalidades.",
  },
  "golpe-relampago":{
    id:"golpe-relampago",
    name:"Golpe Relâmpago",
    type:"active",
    pmCost:1,
    grants:[],
    description:"Quando usa a ação agredir para fazer um ataque desarmado, você pode gastar 1 PM para realizar um ataque desarmado adicional.",
  },

  // ── Nobre ───────────────────────────────────────────────────
  "autoconfianca":{
    id:"autoconfianca",
    name:"Autoconfiança",
    type:"passive",
    // +Car na Defesa, min(Car, nível), enquanto não em armadura pesada nem escudo.
    grants:[{ type:"conditional", when:"sem-armadura-pesada-nem-escudo", grants:[
      { type:"defense", value:{ attrCappedByLevel:"cha" } },
    ]}],
    description:"Você soma seu Carisma na Defesa, limitado pelo seu nível. Você não pode usar esta habilidade se estiver usando armadura pesada ou escudo.",
  },
  "espolio":{
    id:"espolio",
    name:"Espólio",
    type:"passive",
    // ponytail: item inicial à escolha até T$ 2.000 — sem grant de "escolha de item por orçamento".
    grants:[],
    description:"Você começa com um item à sua escolha com preço de até T$ 2.000.",
  },
  "orgulho":{
    id:"orgulho",
    name:"Orgulho",
    type:"passive",
    // ponytail: "soma Carisma no teste" (2 PM, exceto ataque/perícias que já somam Car) — mesmo gap de Audácia.
    grants:[],
    description:"Você pode gastar 2 PM para somar seu Carisma em um teste de perícia. Você não pode usar esta habilidade em testes de ataque ou em perícias que já recebam seu Carisma.",
  },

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
    // ver docs/superpowers/plans/herois-arton-races-draft.md Known gaps.
    grants: [],
    description: "Você é imune a atordoamento e metamorfose, mas é afetado por efeitos que afetam plantas monstruosas — se o efeito não tiver um teste de resistência, você tem direito a um teste de Fortitude.",
  },
  "florescer-ferico": {
    id: "florescer-ferico",
    name: "Florescer Feérico",
    type: "active",
    execution: "livre, uma vez por rodada",
    grants: [],
    description: "Uma vez por rodada, você pode gastar uma quantidade de PM limitada pela sua Constituição para curar 2d8 PV por PM gasto no início do seu próximo turno.",
  },
  "corpo-mineral": {
    id: "corpo-mineral",
    name: "Corpo Mineral",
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
    description: "Você possui ligação com um tipo de elemento do mundo natural, entre água, fogo ou vegetação (escolha uma). Seu atributo-chave para as magias desse elemento é Carisma. Água: desloc. de natação igual ao deslocamento base, Criar Elementos (só água) e Névoa. Fogo: redução de fogo 5, Criar Elementos (só fogo) e Explosão de Chamas. Vegetação: atravessa terreno difícil natural sem penalidade, Armamento da Natureza e Controlar Plantas.",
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
    grants: [
      // Livro cita "Invisibilidade" de 1º círculo; catálogo só tem
      // invisibilidade-2 (2º círculo) — mesma família de efeito, referenciada
      // aqui até a de 1º círculo entrar no catálogo. Ver PROBLEMS.md.
      { type: "spell", spellId: "invisibilidade-2", castingAttr: "cha" },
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
    description: "Você pode gastar uma ação padrão e 2 PM para fazer seu corpo, exceto por uma parte, desaparecer pela cena. Nesse estado, recebe camuflagem leve e +5 em Furtividade.",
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
    description: "Você recebe visão na penumbra e está permanentemente sob efeito da magia Visão Mística com o aprimoramento de enxergar criaturas e objetos invisíveis.",
  },
  "voo-fadico": {
    id: "voo-fadico",
    name: "Voo",
    type: "passive",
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
    description: "Você possui um tabu — algo que nunca pode fazer (ou deixar de fazer), criado com o mestre. Isso impõe –5 em Diplomacia, Iniciativa, Luta ou Percepção, à sua escolha. Desrespeitar o tabu causa fatigado (1º dia), exausto (2º dia) e morte (3º dia) — consequência narrativa.",
  },

  // ============================================================
  // Heróis de Arton — Eiradaan
  // ============================================================

  "essencia-ferica": {
    id: "essencia-ferica",
    name: "Essência Feérica",
    type: "passive",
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
    ],
    description: "Você pode usar Sabedoria no lugar de seu atributo-chave de magias arcanas e Misticismo. Além disso, quando lança uma magia, você recebe +1 PM para gastar em seus aprimoramentos (não cumulativo com outros efeitos que fornecem PM para aprimoramentos, como bolsa de pó).",
  },
  "sentidos-misticos": {
    id: "sentidos-misticos",
    name: "Sentidos Místicos",
    type: "passive",
    grants: [
      { type: "spell", spellId: "visao-mistica" },
    ],
    description: "Você está sempre sob o efeito básico da magia Visão Mística.",
  },
  "cancao-da-melancolia": {
    id: "cancao-da-melancolia",
    name: "Canção da Melancolia",
    type: "passive",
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
    grants: [],
    description: "Quando acerta um ataque corpo a corpo ou de arremesso, você pode gastar 1 PM. Se fizer isso, sempre que rolar o resultado máximo em um dado de dano da arma, role um dado extra, até um limite de dados extras igual à sua Força.",
  },
  "meio-gigante": {
    id: "meio-gigante",
    name: "Meio-Gigante",
    type: "passive",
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
    grants: [
      { type: "spell", spellId: "amedrontar", castingAttr: "cha" },
      { type: "spell", spellId: "enfeiticar", castingAttr: "cha" },
      { type: "spell", spellId: "hipnotismo", castingAttr: "cha" },
      { type: "spell", spellId: "sono", castingAttr: "cha" },
    ],
    description: "Se estiver empunhando um instrumento musical, você pode lançar as magias Amedrontar, Enfeitiçar, Hipnotismo e Sono (atributo-chave Carisma).",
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

  // ============================================================
  // Heróis de Arton — habilidades de 1º nível das 15 classes novas
  // (Treinador + 14 variantes). Progressão de nível 2+ de cada classe
  // NÃO está modelada ainda — ver PROBLEMS.md.
  // ============================================================

  "direcionar": {
    id: "direcionar",
    name: "Direcionar",
    type: "active",
    pmCost: 2,
    grants: [],
    description: "Se o seu melhor amigo estiver em alcance curto e fizer um teste de perícia, você pode gastar 2 PM para somar seu Carisma no teste dele.",
  },
  "laboratorio-pessoal": {
    id: "laboratorio-pessoal",
    name: "Laboratório Pessoal",
    type: "passive",
    grants: [],
    description: "Você começa o jogo com instrumentos de alquimista aprimorados e 10 itens alquímicos com preço total de até T$ 300.",
  },
  "facanha-atletica": {
    id: "facanha-atletica",
    name: "Façanha Atlética",
    type: "active",
    grants: [],
    description: "Quando faz um teste de perícia, você pode gastar uma quantidade de PM a sua escolha (limitada pela sua Força). Para cada PM que gastar, recebe +2 no teste.",
  },
  "meios-de-producao": {
    id: "meios-de-producao",
    name: "Meios de Produção",
    type: "passive",
    grants: [],
    description: "No início de cada aventura, você recebe T$ 100 em dinheiro, itens mundanos ou poções a sua escolha. Esse valor aumenta para T$ 300 no patamar veterano, T$ 600 no campeão e T$ 1.000 no lenda.",
  },
  "duelo": {
    id: "duelo",
    name: "Duelo",
    type: "active",
    pmCost: 2,
    grants: [],
    description: "Você pode gastar 2 PM para escolher um oponente em alcance curto e receber +2 em testes de ataque e rolagens de dano contra ele até o fim da cena. Se atacar outro oponente, o bônus termina. A cada cinco níveis, você pode gastar +1 PM para aumentar o bônus em +1.",
  },
  "empatia-selvagem-ermitao": {
    id: "empatia-selvagem-ermitao",
    name: "Empatia Selvagem (Ermitão)",
    type: "passive",
    grants: [],
    description: "Como a Empatia Selvagem do druida básico, mas você também pode se comunicar com criaturas vegetais não inteligentes (Int –4 ou –5) e espíritos.",
  },
  "do-bom-e-do-melhor": {
    id: "do-bom-e-do-melhor",
    name: "Do Bom e do Melhor",
    type: "passive",
    grants: [
      { type: "itemChoice", choiceId: "inovador-equipamento-superior", filter: { quality: "improved" }, quantity: 1, label: "Arma, armadura ou escudo superior (até T$ 500)" },
    ],
    description: "Você começa o jogo com uma arma, armadura ou escudo superior a sua escolha, de até T$ 500. Entretanto, você é considerado não proficiente em qualquer arma, armadura ou escudo que não seja superior ou mágico.",
  },
  "machado-de-pedra": {
    id: "machado-de-pedra",
    name: "Machado de Pedra",
    type: "passive",
    grants: [
      { type: "attackBonus", source: { flat: 1 }, weaponNames: ["Adaga", "Azagaia", "Clava", "Funda", "Lança", "Machadinha", "Tacape"] },
      { type: "damageBonus", source: { flat: 1 }, weaponNames: ["Adaga", "Azagaia", "Clava", "Funda", "Lança", "Machadinha", "Tacape"] },
    ],
    description: "Você não recebe proficiência com armas simples. Você sabe usar apenas adaga, azagaia, clava, funda, lança, machadinha e tacape. No 9° nível, aprende a usar uma arma simples ou marcial a sua escolha. Entretanto, quando ataca com uma arma natural, um ataque desarmado ou uma dessas armas, você recebe +1 no teste de ataque e na rolagem de dano.",
  },
  "magimarcialista-cadencia-marcial": {
    id: "magimarcialista-cadencia-marcial",
    name: "Cadência Magimarcial",
    type: "passive",
    grants: [],
    description: "Sempre que lança uma magia de bardo você recebe uma carga arcana e, sempre que faz a ação agredir, recebe uma carga marcial. Você pode acumular um máximo de cargas de cada tipo igual ao seu Carisma e elas duram até o fim da cena. Se tiver pelo menos 1 carga arcana e 1 carga marcial, você recebe +2 em testes de ataque e rolagens de dano e é considerado sob Inspiração para efeitos baseados nisso (a cada cinco níveis o bônus aumenta em +1).",
  },
  "necromante-caminho-da-morte": {
    id: "necromante-caminho-da-morte",
    name: "Caminho do Necromante",
    type: "passive",
    grants: [
      { type: "spellAccess", traditions: ["arcana"] },
    ],
    description: "Você lança magias por meio de uma conexão com a morte, não pelo Caminho do Arcanista. Pode aprender magias de necromancia divinas como se fossem arcanas, mas não pode aprender magias de encantamento, e pelo menos metade de suas magias conhecidas devem ser de necromancia. Para lançar magias, gasta uma quantidade de PV igual ao círculo máximo desejado (até seu círculo máximo de acesso); a conexão dura até o fim da cena. Atributo-chave: Inteligência.",
  },
  "santo-ladainha-de-combate": {
    id: "santo-ladainha-de-combate",
    name: "Ladainha de Combate",
    type: "active",
    pmCost: 2,
    grants: [],
    description: "Ação padrão e 2 PM: gera uma aura de 9m de raio (duração sustentada). Você e aliados na aura recebem +1 em testes de ataque, rolagens de dano e na Defesa. A cada quatro níveis, pode gastar +2 PM para aumentar esses bônus em +1. Conta como Aura Sagrada para pré-requisitos e efeitos de poderes de paladino. No 5º nível, +1d8 de dano de luz contra devotos de energia negativa e criaturas malignas. No 9º nível, encanto veloz para as armas na aura.",
  },
  "seteiro-tiro-de-supressao": {
    id: "seteiro-tiro-de-supressao",
    name: "Tiro de Supressão",
    type: "passive",
    grants: [],
    description: "Sempre que você causa dano com um arco ou besta em uma criatura sob efeito de sua Marca da Presa, essa criatura sofre uma penalidade cumulativa de –1 em rolagens de dano, até um valor igual à quantidade de PM gasta em Marca da Presa, até o fim da cena.",
  },
  "usurpador-usurpar": {
    id: "usurpador-usurpar",
    name: "Usurpar",
    type: "active",
    // ponytail: NÃO usar spellAccess aqui — isso tornaria a magia divina
    // aprendível de graça no grimório, sem o teste de Enganação (CD 15 +
    // custo em PM), sem risco de perder a magia na falha e sem as
    // penalidades do livro. É "lançar sem aprender, arriscando", não
    // "aprender" — não existe grant type pra um cast condicionado a um
    // teste de perícia por uso. Sobregrantear seria pior que ficar de fora.
    grants: [],
    description: "Você pode lançar qualquer magia divina de um círculo a que tenha acesso, sem aprendê-la previamente. Para isso, faça um teste de Enganação (CD 15 + custo em PM da magia); se falhar, a magia é perdida mas os PM são gastos mesmo assim. Você não pode escolher 10 nesse teste (mesmo com habilidades que permitiriam) e sofre penalidade de armadura nele; –5 adicional em local com símbolo sagrado visível.",
  },
  "vassalo-suserano": {
    id: "vassalo-suserano",
    name: "Suserano",
    type: "passive",
    grants: [],
    description: "Escolha um membro da nobreza aprovado pelo mestre. Você serve a esse nobre, sendo oficialmente reconhecido como parte de sua corte. Como regra geral, recebe +5 em testes de Diplomacia e Intimidação ao lidar com vassalos de nível inferior ao seu do mesmo suserano, e pode obter alojamento e alimentação sem custo nas terras dele. Se deixar de servir a seu suserano, perde todos os PM e só os recupera após ser aceito por outro suserano.",
  },
  "ventanista-truques-do-oficio": {
    id: "ventanista-truques-do-oficio",
    name: "Truques do Ofício",
    type: "passive",
    grants: [
      { type: "spellAccess", traditions: ["arcana"], schools: ["Encantamento", "Ilusão"] },
    ],
    description: "Você pode lançar magias arcanas de 1º círculo, apenas de Encantamento e Ilusão (não é uma habilidade mágica — provém da sua capacidade de enganar). À medida que sobe de nível, lança magias de círculos maiores (2º no 6º nível, 3º no 10º, 4º no 14º). Começa com duas magias de 1º círculo e aprende uma nova a cada nível par. Pode lançar essas magias vestindo armaduras leves sem testes de Misticismo. Atributo-chave: Inteligência.",
  },

  // ── Poderes concedidos ATIVOS (Deuses de Arton) ──────────────
  // Mesmo padrão do bloco de Fúria Divina/Sangue de Ferro acima: o
  // GrantedPower emite { type:"ability" } e o efeito de verdade mora aqui,
  // como "active" + pmCost — assim os números só entram na ficha com o
  // toggle ligado, que é a semântica de um poder que se paga em PM.
  "tenebra-armadura-de-ossos": {
    id: "tenebra-armadura-de-ossos",
    name: "Armadura de Ossos",
    type: "active",
    pmCost: 2,
    execution: "movimento",
    grants: [
      { type: "defense", value: 2 },
      { type: "skillBonus", skill: "Intimidação", value: 2 },
      { type: "resistance", damageType: "corte", value: 5 },
      { type: "resistance", damageType: "frio", value: 5 },
      { type: "resistance", damageType: "trevas", value: 5 },
    ],
    description: "Ação de movimento e 2 PM: +2 na Defesa e em Intimidação, e redução de corte, frio e trevas 5 até o fim da cena.",
  },
  "oceano-barreira-de-coral": {
    id: "oceano-barreira-de-coral",
    name: "Barreira de Coral",
    type: "active",
    pmCost: 3,
    execution: "movimento",
    // ponytail: o dano refletido no atacante (1d6 + Con, +1d6 por patamar) não
    // tem grant type — a ficha não modela dano causado por ser atingido.
    grants: [{ type: "defense", value: 5 }],
    description: "Ação de movimento e 3 PM: até o fim da cena, +5 na Defesa e o atacante corpo a corpo sofre 1d6 + sua Constituição de perfuração (+1d6 por patamar acima de iniciante).",
  },
  "khalmyr-pilar-de-heredrimm": {
    id: "khalmyr-pilar-de-heredrimm",
    name: "Pilar de Heredrimm",
    type: "active",
    pmCost: 2,
    // ponytail: "deslocamento reduzido à metade" é um custo, não um bônus — o
    // grant `movement` só soma ou fixa um valor, não divide o resultado final.
    grants: [
      { type: "defense", value: 2 },
      { type: "resistance", damageType: "geral", value: 5 },
    ],
    description: "2 PM: +2 na Defesa e redução de dano 5 até o fim da cena ou até encerrar (ação livre). Enquanto ativo, seu deslocamento é reduzido à metade.",
  },
  "imolacao-sagrada": {
    id: "imolacao-sagrada",
    name: "Imolação Sagrada",
    type: "active",
    pmCost: 1,
    execution: "padrão",
    grants: [
      { type: "damageDice", byLevel: [{ min: 1, dice: "1d6" }], weaponGroup: "melee" },
    ],
    description: "Ação padrão e 1 PM: cobre seus braços com chamas (sustentada). Nesse estado, seus ataques corpo a corpo causam +1d6 pontos de dano de fogo.",
  },
  "tenebra-adaga-noturna": {
    id: "tenebra-adaga-noturna",
    name: "Adaga Noturna",
    type: "active",
    pmCost: 1,
    grants: [
      { type: "damageDice", byLevel: [{ min: 1, dice: "1d6" }], weaponGroup: "dano-perfuracao" },
    ],
    description: "1 PM: uma arma de perfuração que esteja usando causa +1d6 pontos de dano de frio até o fim da cena.",
  },
  "allihanna-espirito-animal": {
    id: "allihanna-espirito-animal",
    name: "Espírito Animal",
    type: "active",
    pmCost: 2,
    execution: "movimento",
    // ponytail: os 10 PV temporários (e o +5 por PM adicional), o "não pode ser
    // flanqueado" e o ataque extra por 1 PM continuam sem grant type. A arma
    // natural, essa a ficha sabe rolar.
    grants: [
      { type: "naturalWeapon", name: "Espírito Animal", damage: "1d6 cort", critMultiplier: 2 },
    ],
    description: "Ação de movimento e 2 PM: até o fim da cena você não pode ser flanqueado, recebe 10 PV temporários e uma arma natural (1d6, crítico x2, corte/impacto/perfuração à sua escolha). PM adicionais (limitados pela Sabedoria) dão +5 PV temporários cada.",
  },
  "sszzaas-magia-venenosa": {
    id: "sszzaas-magia-venenosa",
    name: "Magia Venenosa",
    type: "passive",
    grants: [],
    description: "Suas magias com resistência de Fortitude recebem o aprimoramento: +1 PM, criaturas que falharem perdem 1d12 PV por veneno (1d6 se passarem).",
  },

  // ── Deuses de Arton — flags dos poderes sem grant ────────────
  // Todo `{ type:"ability" }` precisa de uma definição aqui, senão o grant não
  // resolve nada e a ficha nem tem como mostrar o nome (é o que o teste
  // engine/abilityLinks cobra). São `passive` de propósito, mesmo as que no
  // livro custam PM: sem grants para ligar, um toggle "active" acenderia um
  // botão que não muda número nenhum — pior que a lacuna. Viram "active" com
  // grants de verdade à medida que o vocabulário cobrir cada mecânica.
  "alimentar-se-do-pavor": {
    id: "alimentar-se-do-pavor",
    name: "Alimentar-se do Pavor",
    type: "passive",
    grants: [],
    description: "Quando uma criatura em alcance curto sob efeito de uma condição de medo morre, você recebe pontos de vida temporários iguais ao dobro do seu ND, que duram até o fim da cena.",
  },
  "alma-de-mudanca": {
    id: "alma-de-mudanca",
    name: "Alma de Mudança",
    type: "passive",
    grants: [],
    description: "No início de cada aventura, você pode trocar uma quantidade de poderes (limitada por sua Sabedoria) por poderes diferentes cujos pré-requisitos cumpra. Você não pode trocar este poder.",
  },
  "companheiro-celeste": {
    id: "companheiro-celeste",
    name: "Companheiro Celeste",
    type: "passive",
    grants: [],
    description: "Você possui um luminar que o acompanha como um parceiro iniciante. Se perder esse luminar, pode receber outro com uma cerimônia que exige 1 dia e T$ 100 em oferendas.",
  },
  "jurista-divino": {
    id: "jurista-divino",
    name: "Jurista Divino",
    type: "passive",
    grants: [],
    description: "Você pode usar Sabedoria para Nobreza (em vez de Inteligência) e pode usar essa perícia no lugar de Diplomacia e Intimidação.",
  },
  "magia-piedosa": {
    id: "magia-piedosa",
    name: "Magia Piedosa",
    type: "passive",
    grants: [],
    description: "Quando lança uma magia que causa dano, você pode fazer com que ela cause dano não letal.",
  },
  "o-dobro-ou-nada": {
    id: "o-dobro-ou-nada",
    name: "O Dobro ou Nada",
    type: "passive",
    grants: [],
    description: "Quando usa uma habilidade com custo em PM, você pode pagar o dobro desse custo para aumentar a CD da habilidade em +5. Se pelo menos um alvo passar no teste de resistência, você fica alquebrado. Não vale para magias, incluindo simuladas.",
  },
  "o-sol-que-nos-aquece": {
    id: "o-sol-que-nos-aquece",
    name: "O Sol que nos Aquece",
    type: "passive",
    grants: [],
    description: "Você pode gastar uma ação padrão e 2 PM para projetar uma aura de luz solar em um raio de 6m. Na área, habilidades mágicas de fogo, luz e de plantas custam –1 PM (cumulativo) e criaturas com sensibilidade a luz e mortos-vivos ficam vulneráveis.",
  },
  "terror-profundo": {
    id: "terror-profundo",
    name: "Terror Profundo",
    type: "passive",
    grants: [],
    description: "Você recebe +2 em Intimidação e na CD de seus efeitos de medo.",
  },
  "aharadak-corromper-equipamento": {
    id: "aharadak-corromper-equipamento",
    name: "Corromper Equipamento",
    type: "passive",
    grants: [],
    description: "Você pode gastar 2 PM para cobrir uma arma, escudo ou esotérico que esteja empunhando com carapaça quitinosa. Até o fim da cena, o item recebe os benefícios de matéria vermelha, cumulativo com outros materiais especiais. Em arma produzida com Armamento Aberrante, custa –1 PM.",
  },
  "aharadak-espalhar-a-corrupcao": {
    id: "aharadak-espalhar-a-corrupcao",
    name: "Espalhar a Corrupção",
    type: "passive",
    grants: [],
    description: "Ao chegar em uma comunidade, você pode gastar um dia e testar Religião (CD 20). Se passar, a categoria de atitude das pessoas da área umas em relação às outras piora em um passo por uma semana ou até você partir.",
  },
  "aharadak-jubilo-na-dor": {
    id: "aharadak-jubilo-na-dor",
    name: "Júbilo na Dor",
    type: "passive",
    grants: [],
    description: "Quando causa ou sofre dano, você recebe redução de dano 1. Esse efeito é cumulativo e limitado por sua Sabedoria, e termina se você passar 1 rodada sem causar ou sofrer dano.",
  },
  "aharadak-mediador-da-tempestade": {
    id: "aharadak-mediador-da-tempestade",
    name: "Mediador da Tempestade",
    type: "passive",
    grants: [],
    description: "Você pode se comunicar com lefeu inteligentes (Int –3 ou maior) livremente e recebe +5 em testes de Diplomacia e Intuição com criaturas da Tormenta e devotos de Aharadak.",
  },
  "allihanna-companheiro-silvestre": {
    id: "allihanna-companheiro-silvestre",
    name: "Companheiro Silvestre",
    type: "passive",
    grants: [],
    description: "Você possui um espírito da natureza que o acompanha como um parceiro perseguidor iniciante. Se perder esse parceiro, pode receber outro com uma cerimônia que exige 1 dia e T$ 100 em oferendas.",
  },
  "allihanna-estouro-da-trobada": {
    id: "allihanna-estouro-da-trobada",
    name: "Estouro da Trobada",
    type: "passive",
    grants: [],
    description: "Ação completa e 2 PM: convoca uma manada Enorme de trobos em alcance curto, com duração sustentada. Uma ação de movimento a desloca 12m em linha reta; criaturas atropeladas sofrem 3d6 de impacto e ficam caídas (Fort CD Sab reduz à metade e evita).",
  },
  "arsenal-expurgar-a-derrota": {
    id: "arsenal-expurgar-a-derrota",
    name: "Expurgar a Derrota",
    type: "passive",
    grants: [],
    description: "Com 0 PM, você pode gastar pontos de vida no lugar de mana, à taxa de 3 PV por 1 PM. Não pode reduzir seus PV a 0 assim, e esses PV só voltam com descanso.",
  },
  "arsenal-ferramentas-da-guerra": {
    id: "arsenal-ferramentas-da-guerra",
    name: "Ferramentas da Guerra",
    type: "passive",
    grants: [],
    description: "Uma vez por dia, gasta 1 hora e T$ 10 por item para abençoar itens (quantidade limitada pela Sabedoria) por 1 dia: armas dão +2 em rolagens de dano; armaduras e escudos dão RD 2. Se o portador for derrotado em combate, o item é destruído.",
  },
  "arsenal-vitoria-a-qualquer-custo": {
    id: "arsenal-vitoria-a-qualquer-custo",
    name: "Vitória a Qualquer Custo",
    type: "passive",
    grants: [],
    description: "Quando faz um teste de ataque, de resistência ou de Guerra, você pode gastar 2 PM para rolar novamente esse teste. Pode repetir no mesmo teste, mas cada novo uso custa +1 PM.",
  },
  "azgher-proeminencia-solar": {
    id: "azgher-proeminencia-solar",
    name: "Proeminência Solar",
    type: "passive",
    grants: [],
    description: "Suas magias que causam dano de fogo e têm teste de resistência recebem o aprimoramento: +1 PM, criaturas que falharem ficam em chamas e lentas até apagarem as chamas.",
  },
  "azgher-resplendor-divino": {
    id: "azgher-resplendor-divino",
    name: "Resplendor Divino",
    type: "passive",
    grants: [],
    description: "2 PM: aura de luz solar de 9m de raio até o fim da cena. Além dos efeitos de exposição à luz, criaturas na aura perdem toda camuflagem por escuridão.",
  },
  "hyninn-a-ferramenta-certa": {
    id: "hyninn-a-ferramenta-certa",
    name: "A Ferramenta Certa",
    type: "passive",
    grants: [],
    description: "1 PM: faz uma ferramenta ou equipamento de aventura de até T$ 400 aparecer na sua mão ou em espaço adjacente. O item dura até o fim da cena, ou até deixar sua posse.",
  },
  "hyninn-armadilha-divina": {
    id: "hyninn-armadilha-divina",
    name: "Armadilha Divina",
    type: "passive",
    grants: [],
    description: "Você recebe um poder de Armadilha do caçador a sua escolha. Por ser criada com energia divina, essa armadilha pode ser preparada em locais sem os materiais propícios.",
  },
  "hyninn-dom-da-furtividade": {
    id: "hyninn-dom-da-furtividade",
    name: "Dom da Furtividade",
    type: "passive",
    grants: [],
    description: "Você soma sua Sabedoria em Furtividade e, para você, lançar magias é pouco chamativo: a penalidade para se esconder após conjurar cai para –10.",
  },
  "kallyadranoch-baforada-draconica": {
    id: "kallyadranoch-baforada-draconica",
    name: "Baforada Dracônica",
    type: "passive",
    grants: [],
    description: "Escolha um elemento entre ácido, eletricidade, fogo, frio, luz ou trevas (definitivo). Uma vez por rodada, gasta PM (limitados pela Constituição) para um sopro em alcance curto: 1d10 de dano do tipo escolhido por PM (Reflexos CD Con reduz à metade). Recarga (movimento).",
  },
  "kallyadranoch-poder-sem-limites": {
    id: "kallyadranoch-poder-sem-limites",
    name: "Poder sem Limites",
    type: "passive",
    grants: [],
    description: "A CD e os limites de PM de suas habilidades (exceto magias e habilidades que as simulem) aumentam em um valor igual ao seu patamar.",
  },
  "kallyadranoch-temor-arcano": {
    id: "kallyadranoch-temor-arcano",
    name: "Temor Arcano",
    type: "passive",
    grants: [],
    description: "Quando um inimigo em alcance médio sob efeito de uma condição de medo falha em um teste de resistência contra uma de suas magias, você recebe 1 PM temporário cumulativo (máximo por cena igual ao seu nível).",
  },
  "khalmyr-dom-da-vontade": {
    id: "khalmyr-dom-da-vontade",
    name: "Dom da Vontade",
    type: "passive",
    grants: [],
    description: "Você recebe +2 em Vontade e, uma vez por cena, quando passa em um teste de Vontade contra um efeito de um inimigo ou perigo, recebe 1d4 PM temporários.",
  },
  "khalmyr-quebrar-encanto": {
    id: "khalmyr-quebrar-encanto",
    name: "Quebrar Encanto",
    type: "passive",
    grants: [],
    description: "Você recebe +2 em testes de ataque para quebrar. Ao usar essa manobra, pode gastar 2 PM: se acertar, o item e seu portador sofrem o efeito de Dissipar Magia, usando o resultado do teste de quebrar como teste de Misticismo e CD.",
  },
  "lena-curar-o-espirito": {
    id: "lena-curar-o-espirito",
    name: "Curar o Espírito",
    type: "passive",
    grants: [],
    description: "Ação completa: inspira esperança em uma criatura que possa tocar. Teste de Carisma (CD 10); se passar, ela recupera 1d4+1 PM. Uma vez por dia por criatura.",
  },
  "lena-transbordar-cura": {
    id: "lena-transbordar-cura",
    name: "Transbordar Cura",
    type: "passive",
    grants: [],
    description: "Quando você usa um efeito de cura, os pontos de vida excedentes viram pontos de vida temporários, até o dobro do nível do alvo.",
  },
  "linwu-cerimonialista-divino": {
    id: "linwu-cerimonialista-divino",
    name: "Cerimonialista Divino",
    type: "passive",
    grants: [],
    description: "Uma vez por dia, gasta 1 hora numa cerimônia que afeta até 1 + seu Carisma criaturas por 1 dia. Teste de Religião com bônus igual ao Carisma; a cada 10 pontos do resultado, cada afetado recebe um dado de auxílio (+1d6, ou +1d8 com T$ 25 em oferendas) para gastar em testes.",
  },
  "linwu-exaltar-honra": {
    id: "linwu-exaltar-honra",
    name: "Exaltar Honra",
    type: "passive",
    grants: [],
    description: "2 PM: aura de honradez de 9m de raio até o fim da cena. Na área, devotos de Lin-Wu e personagens com código de conduta recebem +5 em Diplomacia e Nobreza, e todas as criaturas sofrem –5 em Enganação, Furtividade e Ladinagem.",
  },
  "linwu-mestre-de-si": {
    id: "linwu-mestre-de-si",
    name: "Mestre de Si",
    type: "passive",
    grants: [],
    description: "Você passa automaticamente no primeiro teste de Vontade contra um efeito de um inimigo que fizer a cada cena.",
  },
  "linwu-saque-celestial": {
    id: "linwu-saque-celestial",
    name: "Saque Celestial",
    type: "passive",
    grants: [],
    description: "1 PM: saca ou guarda uma arma como ação livre. Se sacar e atacar corpo a corpo no mesmo turno, recebe +2 nesse ataque e seu dano aumenta em dois passos (uma vez por criatura por cena).",
  },
  "marah-cancioneiro-da-esperanca": {
    id: "marah-cancioneiro-da-esperanca",
    name: "Cancioneiro da Esperança",
    type: "passive",
    grants: [],
    description: "Ação padrão e 2 PM: criaturas escolhidas (limitadas pelo Carisma) em alcance curto recebem +2 em testes (exceto ataque) e +3m de deslocamento até o fim da cena. A criatura perde os bônus se executar uma ação hostil.",
  },
  "marah-discurso-conciliador": {
    id: "marah-discurso-conciliador",
    name: "Discurso Conciliador",
    type: "passive",
    grants: [],
    description: "Ao testar Diplomacia para mudar atitude, você pode rolar dois dados e usar o melhor ou ambos (como se tivesse usado mudar atitude duas vezes). Se passar em ambos, as mudanças são cumulativas.",
  },
  "marah-remorso-do-belicista": {
    id: "marah-remorso-do-belicista",
    name: "Remorso do Belicista",
    type: "passive",
    grants: [],
    description: "Uma vez por rodada, quando sofre dano de um inimigo, você pode gastar 1 PM para que ele sofra –2 cumulativo em testes de ataque e rolagens de dano até o fim da cena. Mental.",
  },
  "megalokk-armas-da-selvageria": {
    id: "megalokk-armas-da-selvageria",
    name: "Armas da Selvageria",
    type: "passive",
    grants: [],
    description: "Para você, armas naturais são armas favoritas de Megalokk. Você recebe +2 em rolagens de dano com elas, pode usar Abençoar Arma nelas e, ao usar esse poder ou a magia Armamento da Natureza, aplica os benefícios a todas as suas armas naturais sem custo adicional.",
  },
  "nimb-magia-caotica": {
    id: "nimb-magia-caotica",
    name: "Magia Caótica",
    type: "passive",
    grants: [],
    description: "Quando lança uma magia, você pode gastar +2 PM. Se fizer isso, a CD para resistir a essa magia é calculada com 1d20 + seus modificadores, em vez de 10 + seus modificadores.",
  },
  "nimb-nimb": {
    id: "nimb-nimb",
    name: "Nimb",
    type: "passive",
    grants: [],
    description: "Ação padrão e 2 PM: gera uma habilidade única, rolando 1d6 para a área/alvo e 1d6 para o efeito na tabela do livro (de deixar criaturas verdes a curar 3d6 PV ou conceder Poder Oculto).",
  },
  "nimb-so-os-loucos-sabem": {
    id: "nimb-so-os-loucos-sabem",
    name: "Só os Loucos Sabem",
    type: "passive",
    grants: [],
    description: "Role duas perícias na tabela aleatória: você se torna treinado nelas (ou recebe +3, se já for treinado). No começo de cada dia, pode gastar 3 PM para rolar novas perícias.",
  },
  "oceano-egide-dos-mares": {
    id: "oceano-egide-dos-mares",
    name: "Égide dos Mares",
    type: "passive",
    grants: [],
    description: "Você possui um espírito das águas que o acompanha como um parceiro guardião iniciante. Se perder esse parceiro, pode receber outro com uma cerimônia que exige 1 dia e T$ 100 em oferendas.",
  },
  "oceano-golpe-tempestuoso": {
    id: "oceano-golpe-tempestuoso",
    name: "Golpe Tempestuoso",
    type: "passive",
    grants: [],
    description: "Quando acerta um ataque corpo a corpo, você pode gastar 2 PM: a criatura é empurrada 3m na direção que você escolher e fica desprevenida por 1 rodada.",
  },
  "oceano-mar-revolto": {
    id: "oceano-mar-revolto",
    name: "Mar Revolto",
    type: "passive",
    grants: [],
    description: "1 PM: aura de 6m de raio com duração sustentada. No início de seus turnos, criaturas a sua escolha na área devem passar em Acrobacia (CD Sab, +5 dentro da água) para não cair.",
  },
  "oceano-navegador-sagrado": {
    id: "oceano-navegador-sagrado",
    name: "Navegador Sagrado",
    type: "passive",
    grants: [],
    description: "Você pode usar Sabedoria para Pilotagem (em vez de Destreza) e, enquanto estiver em uma embarcação aquática, suas magias divinas custam –2 PM.",
  },
  "sszzaas-dom-dos-segredos": {
    id: "sszzaas-dom-dos-segredos",
    name: "Dom dos Segredos",
    type: "passive",
    grants: [],
    description: "Ação padrão e 2 PM: teste de Carisma (CD 10, +2 por uso anterior no mesmo dia). Se passar, você aprende e pode lançar uma magia de 1º círculo até o fim da cena (atributo-chave Carisma ou seu atributo de conjuração).",
  },
  "sszzaas-manto-ardiloso": {
    id: "sszzaas-manto-ardiloso",
    name: "Manto Ardiloso",
    type: "passive",
    grants: [],
    description: "Você aprende a magia Disfarce Ilusório (CD Car). Na primeira interação sob efeito dessa magia, recebe +10 no teste de Diplomacia para mudar a atitude do alvo. Se já souber essa magia, o custo dela diminui em –1 PM.",
  },
  "sszzaas-mordida-de-vibora": {
    id: "sszzaas-mordida-de-vibora",
    name: "Mordida de Víbora",
    type: "passive",
    grants: [],
    description: "Você recebe uma arma natural de mordida (dano 1d6, crítico x2, perfuração). Suas presas são retráteis e armazenam até 2 doses de veneno de contato. Uma vez por rodada, ao agredir com outra arma, pode gastar 1 PM para um ataque extra com a mordida e inocular uma dose.",
  },
  "tanna-toh-biblioteca-divina": {
    id: "tanna-toh-biblioteca-divina",
    name: "Biblioteca Divina",
    type: "passive",
    grants: [],
    description: "Você recebe uma perícia treinada. A cada patamar de jogo acima de iniciante, recebe mais uma perícia treinada.",
  },
  "tanna-toh-espirito-do-conhecimento": {
    id: "tanna-toh-espirito-do-conhecimento",
    name: "Espírito do Conhecimento",
    type: "passive",
    grants: [],
    description: "Ação padrão e 2 PM: invoca uma manifestação do saber (espírito Minúsculo, voo 6m, Defesa 15, 1 PV) em alcance curto. Você percebe o que ela percebe e pode lançar magias a partir dela. Desaparece quando morre ou no fim da cena.",
  },
  "tanna-toh-golpe-semantico": {
    id: "tanna-toh-golpe-semantico",
    name: "Golpe Semântico",
    type: "passive",
    grants: [],
    description: "Você pode substituir testes de Diplomacia e Intimidação por Conhecimento.",
  },
  "tanna-toh-perceber-farsas": {
    id: "tanna-toh-perceber-farsas",
    name: "Perceber Farsas",
    type: "passive",
    grants: [],
    description: "Você recebe +5 em Intuição e se torna imune a efeitos de ilusão.",
  },
  "tenebra-passo-sombrio": {
    id: "tenebra-passo-sombrio",
    name: "Passo Sombrio",
    type: "passive",
    grants: [],
    description: "Uma vez por rodada, 2 PM para se teleportar a um espaço desocupado em alcance curto. Se você e o espaço estiverem sob escuridão, custa –1 PM. Não funciona se você estiver imóvel.",
  },
  "tenebra-toque-de-nao-vida": {
    id: "tenebra-toque-de-nao-vida",
    name: "Toque de Não Vida",
    type: "passive",
    grants: [],
    description: "Ação de movimento e 2 PM: você ou uma criatura adjacente recebe 2d12 PV temporários (sempre os primeiros a serem perdidos) e camuflagem leve enquanto eles durarem.",
  },
  "thwor-o-futuro-que-vier-disso": {
    id: "thwor-o-futuro-que-vier-disso",
    name: "O Futuro que Vier Disso",
    type: "passive",
    grants: [],
    description: "Quando faz um teste, você pode rolar um dado a sua escolha (d4 a d20) e somar ao teste. O mestre recebe um dado igual, que pode gastar como penalidade em um teste seu até o fim da próxima sessão. Você não pode repetir até o mestre usar o dado dele.",
  },
  "thwor-ushultt": {
    id: "thwor-ushultt",
    name: "Ushultt",
    type: "passive",
    grants: [],
    description: "Escolha um aliado como seu ushultt. Em alcance curto um do outro, vocês recebem +2 em testes de ataque e rolagens de dano (+3 se o ushultt também for duyshidakk). Pode trocar de ushultt uma vez por aventura.",
  },
  "thyatis-abraco-da-fenix": {
    id: "thyatis-abraco-da-fenix",
    name: "Abraço da Fênix",
    type: "passive",
    grants: [],
    description: "Você se torna imune a fogo. Se fosse sofrer dano mágico de fogo, em vez disso cura PV em quantidade igual à metade desse dano (a quantidade completa, se já fizer isso por outro efeito).",
  },
  "thyatis-redirecionar-destino": {
    id: "thyatis-redirecionar-destino",
    name: "Redirecionar Destino",
    type: "passive",
    grants: [],
    description: "No início de cada dia, role um d20 e anote o valor. Uma vez por rodada, quando uma criatura em alcance curto faz um teste, você pode gastar 3 PM para trocar o d20 desse teste pelo valor anotado — e o resultado substituído vira seu novo valor anotado.",
  },
  "valkaria-andarilho-carregado": {
    id: "valkaria-andarilho-carregado",
    name: "Andarilho Carregado",
    type: "passive",
    grants: [],
    description: "Sua mochila de aventureiro não conta no seu limite de itens vestidos e, vestindo uma, você pode usar Sabedoria em vez de Força para estabelecer seu limite de carga.",
  },
  "valkaria-aventureiro-inquieto": {
    id: "valkaria-aventureiro-inquieto",
    name: "Aventureiro Inquieto",
    type: "passive",
    grants: [],
    description: "Uma vez por busca, você pode rolar novamente um teste recém-realizado (aceitando o novo resultado) e, ao receber recompensa ou castigo aleatório por uma busca, rola dois dados e escolhe o resultado.",
  },
  "valkaria-conviccao-ambiciosa": {
    id: "valkaria-conviccao-ambiciosa",
    name: "Convicção Ambiciosa",
    type: "passive",
    grants: [],
    description: "Quando luta em desvantagem (o dobro de inimigos que seu grupo, ou ND maior que o do grupo), você recebe +2 em testes de perícia até o fim da cena. Se houver inimigo de ND igual ou maior que seu nível, ganha uma ação padrão extra no primeiro turno.",
  },
  "wynna-belo-presente": {
    id: "wynna-belo-presente",
    name: "Belo Presente",
    type: "passive",
    grants: [],
    description: "Uma vez por cena, ação padrão e teste de Religião (CD 15 + custo em PM da magia): você pode lançar até o fim do seu próximo turno uma magia que tenha visto sendo lançada nessa aventura e cujo círculo você alcance, pagando os custos normais.",
  },
  "wynna-familiar-elemental": {
    id: "wynna-familiar-elemental",
    name: "Familiar Elemental",
    type: "passive",
    grants: [],
    description: "Você possui um espírito arcano que o acompanha como um familiar com as habilidades de um adepto iniciante. Se perder esse parceiro, pode receber outro com uma cerimônia que exige 1 dia e T$ 100 em oferendas.",
  },
  "wynna-poder-do-vinculo": {
    id: "wynna-poder-do-vinculo",
    name: "Poder do Vínculo",
    type: "passive",
    grants: [],
    description: "Ação de movimento e PM (limitados pelo círculo de magias a que tem acesso) para tocar uma criatura capaz de lançar magias: o custo da próxima magia dela diminui em um valor igual aos PM que você gastou.",
  },
  "wynna-sorvo-de-mana": {
    id: "wynna-sorvo-de-mana",
    name: "Sorvo de Mana",
    type: "passive",
    grants: [],
    description: "Sempre que falhar no teste de resistência contra uma magia de um inimigo, você recupera uma quantidade de PM igual ao círculo dela.",
  },
};

// ─── Escolhas de arma, geradas ───────────────────────────────
// Foco em Arma e Especializacao em Arma emitem um `choice` cujas opcoes sao
// `{ type:"ability", abilityId:"foco-em-arma:<slug>" }`. A escolha ja era
// gravada, mas esses ids nao tinham definicao: o bonus nao existia em lugar
// nenhum. Uma entrada por slug, com o bonus escopado nos nomes da familia.
const ESCOLHAS_DE_ARMA: Record<string, AbilityDef> = Object.fromEntries(
  Object.entries(WEAPON_FAMILIES).flatMap(([slug, weaponNames]) => {
    const alvo = weaponFamilyLabel(slug);
    return [
      [
        `foco-em-arma:${slug}`,
        {
          id: `foco-em-arma:${slug}`,
          name: `Foco em Arma (${alvo})`,
          type: "passive",
          grants: [{ type: "attackBonus", source: { flat: 2 }, weaponNames }],
          description: `Voce recebe +2 em testes de ataque com ${alvo}.`,
        } as AbilityDef,
      ],
      [
        `especializacao-em-arma:${slug}`,
        {
          id: `especializacao-em-arma:${slug}`,
          name: `Especializacao em Arma (${alvo})`,
          type: "passive",
          grants: [{ type: "damageBonus", source: { flat: 2 }, weaponNames }],
          description: `Voce recebe +2 em rolagens de dano com ${alvo}.`,
        } as AbilityDef,
      ],
    ];
  })
);

export const ABILITY_DEFS: Record<string, AbilityDef> = {
  ...BASE_ABILITY_DEFS,
  ...ESCOLHAS_DE_ARMA,
};

export function getAbilityDef(id: string): AbilityDef | undefined {
  return ABILITY_DEFS[id];
}
