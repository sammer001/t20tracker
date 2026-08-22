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
        swappable:{ match:"skill", to:{ type:"choice", choiceId:"humano-versatil-poder", pick:1, options:[], query:{ entity:"power", category:["combat","destiny","magic","tormenta"] } } },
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
            swappable:{ match:"skill", to:{ type:"choice", choiceId:"osteon-memoria-postuma-poder", pick:1, options:[], query:{ entity:"power", category:["combat","destiny","magic","tormenta"] } } },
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
    grants:[],
    description:"Você soma seu modificador de Carisma nas jogadas de resistência.",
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
