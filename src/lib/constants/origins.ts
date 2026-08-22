// ============================================================
// TORMENTA20 — Origens (Backgrounds)
// Fonte: Tormenta20 Jogo do Ano, Capítulo 2 — Origens
// ============================================================
//
// Cada origem expõe:
//   grants         → fonte única do Motor de Grants (perícias e poderes):
//     • choice "<id>:beneficios" (pick 2) com as opções de perícia/poder.
//     • origens com "poder genérico de categoria" usam query (combat/tormenta).
//     • escolha de item inicial enumerável vira choice "<id>:item-inicial".
//   grantedItems   → itens fixos concedidos (sempre recebidos).
//
// As 14 origens sem conteúdo (herdeiro, marujo, …) são stubs válidos a
// preencher com os dados do livro — não têm grants ainda.

import type { Grant } from "../../types/grants";

export interface OriginDef {
  id: string;
  name: string;
  description: string;
  grantedItems: string[];
  grants?: Grant[];
  // Ausente = "Livro Básico" (mesma convenção de Race.supplementSource /
  // ClassDef.supplementSource — ver lib/entitlements.ts CORE_BOOK).
  supplementSource?: string;
}

export const ORIGINS: OriginDef[] = [
  {
    id: "acolito",
    name: "Acólito",
    description:
      "Neste mundo agraciado com tantos deuses e igrejas, muitos ingressam cedo em alguma ordem religiosa — o que, dependendo de quem é seu deus padroeiro, pode ser motivo de admiração ou repulsa. Talvez você tenha ouvido o chamado da fé, seguiu a tradição espiritual de sua família, ou apenas foi abandonado quando pequeno às portas de um templo ou mosteiro. Tenha ou não se tornado um devoto, suas lembranças são carregadas de orações, evangelhos e outros ensinamentos.",
    grantedItems: ["Símbolo Sagrado", "Traje de Sacerdote"],

    grants: [
      {
        type: "choice",
        choiceId: "acolito:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Cura" },
          { type: "skill", skill: "Religião" },
          { type: "skill", skill: "Vontade" },
          { type: "ability", abilityId: "membro-da-igreja" },
          { type: "ability", abilityId: "vontade-de-ferro" },
        ],
      },
    ],
  },
  {
    id: "amigo-dos-animais",
    name: "Amigo dos Animais",
    description:
      "Você pode ter sido cavalariço no estábulo de um castelo, criador de gado em uma fazenda, ginete do Reino dos Cavalos ou mesmo tratador em um zoológico ou circo — em Arton, existem espetáculos circenses com animais em jaulas, que talvez você tenha desejado libertar. Ou então nada disso: desde criança você tem facilidade em lidar com animais, sempre conversou com eles, sentiu ser capaz de compreendê-los. Em certos lugares ou tribos, alguma montaria especial seria destinada a você.",
    grantedItems: [],

    grants: [
      {
        type: "choice",
        choiceId: "amigo-dos-animais:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Adestramento" },
          { type: "skill", skill: "Cavalgar" },
          { type: "ability", abilityId: "amigo-especial" },
        ],
      },
      {
        type: "choice",
        choiceId: "amigo-dos-animais:item-inicial",
        pick: 1,
        label: "Um animal de estimação ou montaria",
        options: [],
        query: { entity: "item", category: ["companion", "mount"], tags: ["animal_basico"] },
      },
    ],
  },
  {
    id: "amnesico",
    name: "Amnésico",
    description:
      "Você perdeu a maior parte da memória. Sabe apenas o próprio nome, ou nem isso. Talvez tenha alguns itens pessoais, mas nenhuma ideia de como os conseguiu — podem ser relíquias de família, presentes de uma pessoa querida ou apenas coisas que pegou de uns viajantes mortos lá atrás. Você não sabe como recebeu seu treinamento; apenas tem uma intuição sobre aquilo que consegue fazer. Seus atuais companheiros são a única família que conhece. Quem sabe, viajando com eles, você descubra algo sobre seu passado.",
    grantedItems: ["Um ou mais itens (somando até T$ 100), que podem ser uma pista misteriosa da sua vida antiga"],

    grants: [
      {
        type: "choice",
        choiceId: "amnesico:beneficios",
        pick: 1,
        options: [{ type: "ability", abilityId: "lembrancas-graduais" }],
      },
    ],
  },
  {
    id: "aristocrata",
    name: "Aristocrata",
    description:
      "Você nasceu na nobreza. Recebeu educação sofisticada em assuntos acadêmicos, política mercantil, torneios de cavalaria ou mesmo conjuração arcana, dependendo das tradições em sua linhagem e desejos de seus pais. Você ainda procura cumprir seus compromissos como nobre? Luta para conciliar as expectativas da família com a vida de aventuras? Ou cortou totalmente seus laços com o passado, mantendo apenas alguns pertences valiosos e contatos úteis?",
    grantedItems: ["Joia de Família", "Traje da Corte"],

    grants: [
      {
        type: "choice",
        choiceId: "aristocrata:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Diplomacia" },
          { type: "skill", skill: "Enganação" },
          { type: "skill", skill: "Nobreza" },
          { type: "ability", abilityId: "comandar" },
          { type: "ability", abilityId: "sangue-azul" },
        ],
      },
    ],
  },
  {
    id: "artesao",
    name: "Artesão",
    description:
      "O alfaiate habilidoso em costurar as vestes da nobreza. O marceneiro capaz de consertar uma carroça. O armeiro que forja armas letais. Você foi treinado em sua família, ou por algum mestre, escola ou guilda, para fabricar itens importantes no mundo civilizado. Suas habilidades podem ter sido aprendidas para o trabalho, mas cedo ou tarde acabam se mostrando úteis durante as aventuras.",
    grantedItems: ["Kit de Ofício Aprimorado"],

    grants: [
      {
        type: "choice",
        choiceId: "artesao:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Ofício" },
          { type: "skill", skill: "Vontade" },
          { type: "ability", abilityId: "frutos-do-trabalho" },
          { type: "ability", abilityId: "sortudo" },
        ],
      },
    ],
  },
  {
    id: "artista",
    name: "Artista",
    description:
      "Você possui talento, nasceu com um “dom” — pelo menos é o que outras pessoas gostam de pensar. Será verdade? Ou será que você apenas sentiu atração por certa forma de arte e treinou muito, muito mesmo? Enquanto o artesão fabrica itens “mundanos”, o artista produz entretenimento, alimento para o coração e a alma. Talvez você apenas saiba entoar belas canções, aprendidas na infância com pais amorosos, ou ouvindo fadas na floresta. Ou talvez seja um ator ou dançarino formado em alguma escola de artes prestigiada.",
    grantedItems: [],

    grants: [
      {
        type: "choice",
        choiceId: "artista:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Atuação" },
          { type: "skill", skill: "Enganação" },
          { type: "ability", abilityId: "atraente" },
          { type: "ability", abilityId: "dom-artistico" },
          { type: "ability", abilityId: "sortudo" },
          { type: "ability", abilityId: "torcida" },
        ],
      },
      {
        type: "choice",
        choiceId: "artista:item-inicial",
        pick: 1,
        label: "Kit de disfarces ou instrumento musical",
        options: [
          { type: "item", itemId: "Kit de Disfarces" },
          { type: "item", itemId: "Instrumento Musical" },
        ],
      },
    ],
  },
  {
    id: "assistente-de-laboratorio",
    name: "Assistente de Laboratório",
    description:
      "Você atuou como ajudante para um alquimista, inventor ou mago. Costumava tomar notas, limpar o laboratório, arrumar as ferramentas, vasculhar mercados em busca de ingredientes exóticos, recapturar a aberração antinatural que fugiu da jaula... enfim, não era o trabalho mais fácil, limpo ou seguro do mundo. Exposição prolongada a substâncias e experimentos perigosos talvez tenham prejudicado sua saúde (ou despertado suas habilidades de classe...).",
    grantedItems: ["Kit de Ofício (alquimia)"],

    grants: [
      {
        type: "choice",
        choiceId: "assistente-de-laboratorio:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Ofício" },
          { type: "skill", skill: "Misticismo" },
          { type: "ability", abilityId: "esse-cheiro" },
          { type: "ability", abilityId: "veneficio" },
        ],
      },
      {
        type: "choice",
        choiceId: "assistente-de-laboratorio:poder-tormenta",
        pick: 1,
        options: [],
        query: { entity: "power", category: ["tormenta"] },
      },
    ],
  },
  {
    id: "batedor",
    name: "Batedor",
    description:
      "Seja conduzindo caravanas através dos reinos, rastreando inimigos nos campos de batalha ou guiando exploradores nas vastidões selvagens, você aprendeu a achar caminhos e dirigir outros com segurança. Batedores podem surgir nas tribos mais primitivas, acompanhando grupos de caça, como profissionais sofisticados nas grandes cidades e forças militares ou ainda na perigosa atividade de caça-recompensas. Pouco importando a carreira que adotou mais tarde, como aventureiro, seu antigo treino acaba se revelando útil em numerosas ocasiões.",
    grantedItems: ["Barraca"],

    grants: [
      {
        type: "choice",
        choiceId: "batedor:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Furtividade" },
          { type: "skill", skill: "Percepção" },
          { type: "skill", skill: "Sobrevivência" },
          { type: "ability", abilityId: "a-prova-de-tudo" },
          { type: "ability", abilityId: "estilo-de-disparo" },
          { type: "ability", abilityId: "sentidos-agucados" },
        ],
      },
      {
        type: "choice",
        choiceId: "batedor:item-inicial",
        pick: 1,
        label: "Uma arma de ataque à distância",
        options: [
          { type: "item", itemId: "Azagaia" },
          { type: "item", itemId: "Besta Leve" },
          { type: "item", itemId: "Funda" },
          { type: "item", itemId: "Arco Curto" },
          { type: "item", itemId: "Arco Longo" },
          { type: "item", itemId: "Besta Pesada" },
        ],
      },
    ],
  },
  {
    id: "capanga",
    name: "Capanga",
    description:
      "Agilidade e esperteza são importantes no mundo do crime, mas não são tudo; às vezes é preciso esmurrar alguém. Por ser grande, forte ou mal-encarado, você acabou trabalhando como músculos para algum bandido, ou integrando um bando, quadrilha ou guilda de ladrões. Talvez você não fosse muito bom em bater carteiras nas ruas do Reino da Intriga, mas sabia erguer alguém pelo tornozelo e sacudir até as moedas caírem. Hoje, como aventureiro, você provavelmente deixou essa época para trás — pelo menos até que alguém precise ser “convencido” a colaborar.",
    // "Tatuagem ou adereço de gangue aprimorado" continua abstrato (bônus
    // condicionado à perícia escolhida em jogo) — ver docs/content-gaps.md.
    grantedItems: [],

    grants: [
      {
        type: "choice",
        choiceId: "capanga:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Luta" },
          { type: "skill", skill: "Intimidação" },
          { type: "ability", abilityId: "confissao" },
        ],
      },
      {
        type: "choice",
        choiceId: "capanga:poder-combate",
        pick: 1,
        options: [],
        query: { entity: "power", category: ["combat"] },
      },
      {
        type: "itemChoice",
        choiceId: "capanga:arma",
        filter: { itemCategory: ["weapon"], weaponCategory: "simples", weaponRange: "melee" },
        quantity: 1,
        label: "Uma arma simples corpo a corpo",
      },
      // O bônus é da ORIGEM, não da marca: tatuagem e adereço são só a forma
      // que ela toma. Deixá-lo aqui garante o mesmo +2 nos dois caminhos —
      // um grant no item só valeria com ele equipado.
      { type: "skillBonus", skill: "Intimidação", value: 2 },
      {
        type: "choice",
        choiceId: "capanga:marca",
        pick: 1,
        label: "A marca da sua gangue",
        options: [
          { type: "item", itemId: "Adereço de Gangue" },
          { type: "ability", abilityId: "tatuagem-de-gangue" },
        ],
      },
    ],
  },
  {
    id: "circense",
    name: "Circense",
    description:
      "Você adquiriu treinamento com acrobacia, malabarismo, mágica ou outra forma de arte circense. Talvez tenha aprendido sozinho, durante as brincadeiras de infância. Talvez tenha sido ensinado por um ente querido, tornando essa arte uma forte ligação com seu passado. Ou ainda, é possível que tenha sido forçado a aprender um ou outro truque para sobreviver nas ruas. De qualquer forma, são aptidões que podem acabar sendo úteis em suas aventuras.",
    grantedItems: ["Traje de Artista", "Três Bolas Coloridas", "Baralho"],

    grants: [
      {
        type: "choice",
        choiceId: "circense:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Acrobacia" },
          { type: "skill", skill: "Atuação" },
          { type: "skill", skill: "Reflexos" },
          { type: "ability", abilityId: "acrobatico" },
          { type: "ability", abilityId: "torcida" },
          { type: "ability", abilityId: "truque-de-magica" },
        ],
      },
    ],
  },
  {
    id: "criminoso",
    name: "Criminoso",
    description:
      "Você ganhava a vida burlando as leis. Pode ter sido um batedor de carteiras nas favelas, um arrombador de cofres em uma guilda de ladrões ou um assaltante de beira de estrada. Suas razões variam: necessidade extrema, falta de opções ou simplesmente o gosto pela adrenalina e pelo dinheiro fácil. A vida no crime ensinou a você a resolver problemas de forma sorrateira.",
    grantedItems: ["Kit de Ladrão", "Trajes Escuros"],

    grants: [
      {
        type: "choice",
        choiceId: "criminoso:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Enganação" },
          { type: "skill", skill: "Furtividade" },
          { type: "skill", skill: "Ladinagem" },
          { type: "ability", abilityId: "combate-defensivo" },
          { type: "ability", abilityId: "punguista" },
          { type: "ability", abilityId: "veneficio" },
        ],
      },
    ],
  },
  {
    id: "curandeiro",
    name: "Curandeiro",
    description:
      "Seja em uma tribo bárbara, uma vila isolada ou uma área pobre de uma grande cidade, você aprendeu a tratar doenças e ferimentos com ervas, curativos e paciência. As pessoas o procuravam quando a magia dos clérigos não estava disponível ou era muito cara. Sua experiência prática em salvar vidas o tornou resistente e pragmático.",
    grantedItems: ["Kit de Medicamentos", "Bálsamo Restaurador"],

    grants: [
      {
        type: "choice",
        choiceId: "curandeiro:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Cura" },
          { type: "skill", skill: "Sobrevivência" },
          { type: "skill", skill: "Vontade" },
          { type: "ability", abilityId: "medicina" },
          { type: "ability", abilityId: "medico-de-campo" },
          { type: "ability", abilityId: "vontade-de-ferro" },
        ],
      },
    ],
  },
  {
    id: "eremita",
    name: "Eremita",
    description:
      "Você viveu isolado da civilização, talvez em uma floresta remota, uma montanha inóspita ou uma ilha deserta. Pode ter se isolado por escolha, buscando iluminação espiritual ou fugindo do passado, ou talvez tenha sido abandonado ou naufragado. Essa vida reclusa ensinou-lhe a sobreviver por conta própria e a compreender os segredos da natureza e da própria mente.",
    grantedItems: ["Barraca", "Kit de Fogo"],

    grants: [
      {
        type: "choice",
        choiceId: "eremita:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Misticismo" },
          { type: "skill", skill: "Religião" },
          { type: "skill", skill: "Sobrevivência" },
          { type: "ability", abilityId: "busca-interior" },
          { type: "ability", abilityId: "lobo-solitario" },
          { type: "ability", abilityId: "vontade-de-ferro" },
        ],
      },
    ],
  },
  {
    id: "escravo",
    name: "Escravo",
    description:
      "Você passou grande parte da vida como propriedade de outra pessoa, forçado a realizar trabalhos árduos sob constante ameaça. Essa vida de sofrimento forjou músculos resistentes e uma incrível tenacidade, mas também incutiu em você um ódio profundo por grilhões e tirania. Agora livre, seja por fuga ou benevolência, você valoriza a liberdade acima de qualquer outra coisa.",
    grantedItems: [],

    grants: [
      {
        type: "choice",
        choiceId: "escravo:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Atletismo" },
          { type: "skill", skill: "Fortitude" },
          { type: "skill", skill: "Furtividade" },
          { type: "ability", abilityId: "desejo-de-liberdade" },
          { type: "ability", abilityId: "vitalidade" },
        ],
      },
      // A qualidade "aprimorada" fica de fora: `quality` existe no modelo de
      // Item, mas nenhuma arma aprimorada existe no catálogo e o bônus de
      // obra-prima não foi conferido no livro. Ver docs/content-gaps.md.
      {
        type: "itemChoice",
        choiceId: "escravo:arma",
        filter: { itemCategory: ["weapon"], weaponCategory: "simples" },
        quantity: 1,
        label: "Uma arma simples aprimorada",
      },
    ],
  },
  {
    id: "estudioso",
    name: "Estudioso",
    description:
      "Sua vida foi dedicada aos livros e pergaminhos. Passou grande parte do tempo em bibliotecas, guildas acadêmicas ou nas mãos de um tutor exigente, aprendendo sobre as ciências, a história e os mistérios cósmicos. Seu corpo pode não ser tão treinado quanto o de um guerreiro, mas sua mente é afiada e capaz de desvendar mistérios que a força bruta não consegue.",
    grantedItems: ["Um livro aprimorado (+2 em testes de uma perícia de Inteligência à sua escolha)"],

    grants: [
      {
        type: "choice",
        choiceId: "estudioso:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Conhecimento" },
          { type: "skill", skill: "Guerra" },
          { type: "skill", skill: "Misticismo" },
          { type: "ability", abilityId: "aparencia-inofensiva" },
          { type: "ability", abilityId: "palpite-fundamentado" },
          { type: "ability", abilityId: "vontade-de-ferro" },
        ],
      },
    ],
  },
  {
    id: "fazendeiro",
    name: "Fazendeiro",
    description:
      "Você acordava antes de o sol nascer para cuidar das plantações, criar animais e garantir que a propriedade rendesse o sustento da família. A labuta diária deixou suas mãos calejadas, seu corpo forte e incutiu um conhecimento muito prático de como lidar com os frutos da terra. Pode ter deixado o campo por causa de uma colheita arruinada, invasão de monstros ou simplesmente para buscar aventuras.",
    grantedItems: [
      // "Ferramenta de trabalho aprimorada": mesma situação de Escravo (falta
      // item "aprimorado" real no catálogo), mais a ambiguidade de qual Ofício
      // associar (perícia hoje é genérica, sem sub-especialização — ver
      // docs/deuses-origens-gaps-engine.md #9). Ver docs/content-gaps.md.
      "Uma ferramenta de trabalho aprimorada (+2 em Ofício associado)",
    ],

    grants: [
      {
        type: "choice",
        choiceId: "fazendeiro:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Adestramento" },
          { type: "skill", skill: "Atletismo" },
          { type: "skill", skill: "Ofício" },
          { type: "ability", abilityId: "agua-no-feijao" },
          { type: "ability", abilityId: "vitalidade" },
        ],
      },
      {
        type: "choice",
        choiceId: "fazendeiro:animal",
        pick: 1,
        label: "Um animal de carga",
        options: [],
        query: { entity: "item", category: ["mount"], tags: ["montaria_basica"] },
      },
    ],
  },
  {
    id: "forasteiro",
    name: "Forasteiro",
    description:
      "Você não é natural destas terras. Veio de muito longe: de outro reino, outro continente ou, quem sabe, de outra dimensão ou mundo! Seus costumes e cultura são bastante exóticos para a maioria das pessoas, gerando curiosidade ou desconfiança. Da mesma forma, as coisas simples deste lugar podem parecer completamente estranhas para você.",
    grantedItems: ["Traje Típico"],

    grants: [
      {
        type: "choice",
        choiceId: "forasteiro:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Conhecimento" },
          { type: "skill", skill: "Diplomacia" },
          { type: "skill", skill: "Sobrevivência" },
          { type: "ability", abilityId: "cultura-exotica" },
          { type: "ability", abilityId: "lobo-solitario" },
        ],
      },
      {
        type: "itemChoice",
        choiceId: "forasteiro:arma",
        filter: { itemCategory: ["weapon"], weaponCategory: "exotica" },
        quantity: 1,
        label: "Uma arma exótica",
      },
    ],
  },
  {
    id: "gladiador",
    name: "Gladiador",
    description:
      "A arena foi seu lar. Para sobreviver, você precisou lutar para o entretenimento das massas, derramando sangue na areia em combates brutais. Diferente dos soldados, você aprendeu a lutar não por honra ou tática, mas para fazer um bom espetáculo. Quer você fosse um escravo lutando por liberdade, ou um profissional em busca de fama e ouro, suas feridas contam a história de inúmeros combates.",
    // "Peitoral de bronze ou armadura de gladiador" continua abstrato — nenhum
    // dos dois nomes existe no catálogo de armaduras (ver docs/itens-gaps-engine.md).
    grantedItems: [],

    grants: [
      {
        type: "choice",
        choiceId: "gladiador:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Atuação" },
          { type: "skill", skill: "Intimidação" },
          { type: "skill", skill: "Luta" },
          { type: "ability", abilityId: "atraente" },
          { type: "ability", abilityId: "pao-e-circo" },
          { type: "ability", abilityId: "torcida" },
        ],
      },
      {
        type: "itemChoice",
        choiceId: "gladiador:arma",
        filter: { itemCategory: ["weapon"], weaponCategory: ["marcial", "exotica"] },
        quantity: 1,
        label: "Uma arma marcial ou exótica",
      },
      {
        type: "choice",
        choiceId: "gladiador:armadura",
        pick: 1,
        label: "Peitoral de bronze ou armadura de gladiador",
        options: [
          { type: "item", itemId: "Peitoral de Bronze" },
          { type: "item", itemId: "Armadura de Gladiador" },
        ],
      },
    ],
  },
  {
    id: "guarda",
    name: "Guarda",
    description:
      "Você patrulhou ruas, defendeu as muralhas de uma fortaleza ou serviu como vigia. Sua vida era cheia de regras, rotinas e vigilância constante. Você aprendeu a identificar ameaças na multidão, prender baderneiros e impor a lei. Alguns abandonam o ofício após perceber a corrupção de seus superiores; outros partem para caçar criminosos foragidos e fazer justiça com as próprias mãos.",
    grantedItems: [],

    grants: [
      {
        type: "choice",
        choiceId: "guarda:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Intimidação" },
          { type: "skill", skill: "Investigação" },
          { type: "skill", skill: "Percepção" },
          { type: "ability", abilityId: "detetive" },
          { type: "ability", abilityId: "investigador" },
        ],
      },
      {
        type: "choice",
        choiceId: "guarda:poder-combate",
        pick: 1,
        options: [],
        query: { entity: "power", category: ["combat"] },
      },
      {
        type: "choice",
        choiceId: "guarda:arma-marcial",
        pick: 1,
        label: "Uma arma marcial",
        options: [],
        query: { entity: "item", category: ["weapon"], weaponCategory: "marcial" },
      },
      {
        type: "choice",
        choiceId: "guarda:armadura",
        pick: 1,
        label: "Couro batido, gibão de peles ou brunea",
        options: [
          { type: "item", itemId: "Couro Batido" },
          { type: "item", itemId: "Gibão de Peles" },
          { type: "item", itemId: "Brunea" },
        ],
      },
    ],
  },
  {
    id: "heroi-do-povo",
    name: "Herói do Povo",
    description:
      "Você veio de origem humilde mas realizou um ato de bravura que marcou sua comunidade — enfrentou um monstro, salvou aldeões de bandidos, ou simplesmente se recusou a ceder quando todos cederam.",
    grantedItems: ["Mochila", "Escudo Leve", "50 TO"],

    grants: [
      {
        type: "choice",
        choiceId: "heroi-do-povo:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Sobrevivência" },
          { type: "skill", skill: "Fortitude" },
          { type: "skill", skill: "Percepção" },
          { type: "ability", abilityId: "bravura" },
        ],
      },
    ],
  },

  {
    id: "charlatao",
    name: "Charlatão",
    description:
      "Você sempre teve talento para resolver problemas com conversa, sincera ou nem tanto. Após um pouco de diálogo, você percebe o que as pessoas mais querem ou temem, usando palavras para vencer obstáculos e abrir caminhos tão facilmente quanto espadas e magias. Ou melhor.",
    grantedItems: ["Joia Falsificada (valor aparente T$ 100, sem valor real)", "Estojo de Disfarces"],
    grants: [
      {
        type: "choice",
        choiceId: "charlatao:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Enganação" },
          { type: "skill", skill: "Jogatina" },
          { type: "ability", abilityId: "alpinista-social" },
          { type: "ability", abilityId: "aparencia-inofensiva" },
          { type: "ability", abilityId: "sortudo" },
        ],
      },
    ],
  },
  {
    id: "heroi-campones",
    name: "Herói Camponês",
    description:
      "Quando o povoado foi atacado, você empunhou o forcado para expulsar os invasores. Você era o campeão local, amado pelo povo, mas também destinado a feitos maiores. Houve comoção quando você partiu para uma vida de aventuras, mas ninguém deixou de orar por seu sucesso.",
    grantedItems: ["Traje de Plebeu"],
    grants: [
      {
        type: "choice",
        choiceId: "heroi-campones:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Adestramento" },
          { type: "skill", skill: "Ofício" },
          { type: "ability", abilityId: "amigo-dos-plebeus" },
          { type: "ability", abilityId: "sortudo" },
          { type: "ability", abilityId: "surto-heroico" },
          { type: "ability", abilityId: "torcida" },
        ],
      },
      // Uma opção nomeada + uma categoria inteira: `options` e `query` são
      // aditivos no motor, então cabem no mesmo choice.
      {
        type: "choice",
        choiceId: "heroi-campones:item-inicial",
        pick: 1,
        label: "Instrumentos de Ofício ou uma arma simples",
        options: [{ type: "item", itemId: "Instrumentos de Ofício" }],
        query: { entity: "item", category: ["weapon"], weaponCategory: "simples" },
      },
    ],
  },
  {
    id: "herdeiro",
    name: "Herdeiro",
    description:
      "Você pertence a uma linhagem de nobres, mercadores, conjuradores, acadêmicos ou outra atividade tradicional em sua família — tão tradicional que, de você, não se espera outra coisa. Graças a essa herança, recebeu treino e equipamento adequados. Mas você pretende mesmo seguir esse caminho?",
    grantedItems: [],
    grants: [
      {
        type: "choice",
        choiceId: "herdeiro:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Misticismo" },
          { type: "skill", skill: "Nobreza" },
          { type: "skill", skill: "Ofício" },
          { type: "ability", abilityId: "comandar" },
          { type: "ability", abilityId: "heranca" },
        ],
      },
      {
        type: "choice",
        choiceId: "herdeiro:simbolo",
        pick: 1,
        label: "Um símbolo de sua herança",
        options: [
          { type: "item", itemId: "Anel de Sinete" },
          { type: "item", itemId: "Manto Cerimonial" },
        ],
      },
    ],
  },
  {
    id: "marujo",
    name: "Marujo",
    description:
      "Você foi tripulante em uma embarcação — um barco pesqueiro, caravela pirata, galeão explorador, trirreme dos minotauros, junco tamuraniano — provavelmente no Mar Negro ou no Mar do Dragão Rei, mas talvez ao longo do imenso Rio dos Deuses.",
    grantedItems: ["T$ 2d6 (seu último salário)", "Corda"],
    grants: [
      {
        type: "choice",
        choiceId: "marujo:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Atletismo" },
          { type: "skill", skill: "Jogatina" },
          { type: "skill", skill: "Pilotagem" },
          { type: "ability", abilityId: "acrobatico" },
          { type: "ability", abilityId: "passagem-de-navio" },
        ],
      },
    ],
  },
  {
    id: "mateiro",
    name: "Mateiro",
    description:
      "Nem todos em Arton vivem em cidades confortavelmente abastecidas — muitas comunidades ainda obtêm sustento através da caça. Você aprendeu cedo a abater animais selvagens para colocar comida na mesa, ou como esporte de gosto duvidoso.",
    grantedItems: ["Barraca", "Arco Curto", "20 Flechas"],
    grants: [
      {
        type: "choice",
        choiceId: "mateiro:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Atletismo" },
          { type: "skill", skill: "Furtividade" },
          { type: "skill", skill: "Sobrevivência" },
          { type: "ability", abilityId: "lobo-solitario" },
          { type: "ability", abilityId: "sentidos-agucados" },
          { type: "ability", abilityId: "vendedor-de-carcacas" },
        ],
      },
    ],
  },
  {
    id: "membro-guilda",
    name: "Membro de Guilda",
    description:
      "Você foi, ou ainda é, membro atuante em uma grande guilda — uma associação de artesãos, mercadores, magos, criminosos ou mesmo aventureiros. A guilda forneceu o treinamento e equipamento necessários para suas atividades, esperando que você seja útil em troca.",
    grantedItems: [],
    grants: [
      {
        type: "choice",
        choiceId: "membro-guilda:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Diplomacia" },
          { type: "skill", skill: "Enganação" },
          { type: "skill", skill: "Misticismo" },
          { type: "skill", skill: "Ofício" },
          { type: "ability", abilityId: "foco-em-pericia" },
          { type: "ability", abilityId: "rede-de-contatos" },
        ],
      },
      {
        type: "choice",
        choiceId: "membro-guilda:ferramenta",
        pick: 1,
        label: "Gazua ou Instrumentos de Ofício",
        options: [
          { type: "item", itemId: "Gazua" },
          { type: "item", itemId: "Instrumentos de Ofício" },
        ],
      },
    ],
  },
  {
    id: "mercador",
    name: "Mercador",
    description:
      "Seguindo uma tradição de família, após herdar um estabelecimento ou apenas como um jovem empregado, você atuou como comerciante — pelo menos por algum tempo. Após alguns anos de negociações e jornadas, você talvez não tenha ficado rico, mas reuniu algum equipamento e dinheiro suficientes para começar carreira como aventureiro.",
    grantedItems: ["Uma Carroça", "Um Trobo", "Mercadorias para vender no valor de T$ 100"],
    grants: [
      {
        type: "choice",
        choiceId: "mercador:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Diplomacia" },
          { type: "skill", skill: "Intuição" },
          { type: "skill", skill: "Ofício" },
          { type: "ability", abilityId: "negociacao" },
          { type: "ability", abilityId: "proficiencia" },
          { type: "ability", abilityId: "sortudo" },
        ],
      },
    ],
  },
  {
    id: "minerador",
    name: "Minerador",
    description:
      "Ser aventureiro é a profissão mais perigosa de todas; ser minerador, talvez a segunda mais perigosa. Você mergulhou nas profundezas da terra atrás de metais necessários à civilização ou riquezas em gemas preciosas.",
    grantedItems: ["Gemas preciosas no valor de T$ 100", "Picareta"],
    grants: [
      {
        type: "choice",
        choiceId: "minerador:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Atletismo" },
          { type: "skill", skill: "Fortitude" },
          { type: "skill", skill: "Ofício" },
          { type: "ability", abilityId: "ataque-poderoso" },
          { type: "ability", abilityId: "escavador" },
          { type: "ability", abilityId: "sentidos-agucados" },
        ],
      },
    ],
  },
  {
    id: "nomade",
    name: "Nômade",
    description:
      "Até onde se lembra, você nunca pertenceu a um só lugar. Sua família viajava constantemente, como parte de alguma grande caravana comercial, peregrinação religiosa ou algum povo primitivo que nunca praticou agricultura.",
    grantedItems: ["Bordão", "Bússola"],
    grants: [
      {
        type: "choice",
        choiceId: "nomade:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Cavalgar" },
          { type: "skill", skill: "Pilotagem" },
          { type: "skill", skill: "Sobrevivência" },
          { type: "ability", abilityId: "lobo-solitario" },
          { type: "ability", abilityId: "mochileiro" },
          { type: "ability", abilityId: "sentidos-agucados" },
        ],
      },
    ],
  },
  {
    id: "pivete",
    name: "Pivete",
    description:
      "Você era uma criança de rua. Não conheceu seus pais, foi abandonado por eles ou fugiu para evitar maus tratos. Tornar-se aventureiro não parecia apenas um jeito de ficar rico e famoso, mas também a única chance de uma vida melhor.",
    grantedItems: ["Gazua", "Traje de Plebeu"],
    grants: [
      {
        type: "choice",
        choiceId: "pivete:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Furtividade" },
          { type: "skill", skill: "Iniciativa" },
          { type: "skill", skill: "Ladinagem" },
          { type: "ability", abilityId: "acrobatico" },
          { type: "ability", abilityId: "aparencia-inofensiva" },
          { type: "ability", abilityId: "quebra-galho" },
        ],
      },
      {
        type: "choice",
        choiceId: "pivete:animal",
        pick: 1,
        label: "Um animal urbano",
        options: [
          { type: "item", itemId: "Cão Vira-Lata" },
          { type: "item", itemId: "Gato" },
          { type: "item", itemId: "Rato" },
          { type: "item", itemId: "Pombo" },
        ],
      },
    ],
  },
  {
    id: "refugiado",
    name: "Refugiado",
    description:
      "Neste mundo assolado por tantas guerras e tragédias, você acabou sobrevivendo a alguma delas. Trauma e privações talvez tenham tornado você amargo, sombrio, embrutecido... mas também um sobrevivente tenaz, acostumado a uma vida perigosa.",
    grantedItems: ["Um item estrangeiro de até T$ 100"],
    grants: [
      {
        type: "choice",
        choiceId: "refugiado:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Fortitude" },
          { type: "skill", skill: "Reflexos" },
          { type: "skill", skill: "Vontade" },
          { type: "ability", abilityId: "estoico" },
          { type: "ability", abilityId: "vontade-de-ferro" },
        ],
      },
    ],
  },
  {
    id: "seguidor",
    name: "Seguidor",
    description:
      "Você não nasceu herói, mas viveu algum tempo na companhia de um. Pode ter sido escudeiro de um cavaleiro, garoto de recados para um ladino, criado de um nobre... enfim, um ajudante para um aventureiro de verdade.",
    grantedItems: ["Um item recebido de seu mestre de até T$ 100"],
    grants: [
      {
        type: "choice",
        choiceId: "seguidor:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Adestramento" },
          { type: "skill", skill: "Ofício" },
          { type: "ability", abilityId: "antigo-mestre" },
          { type: "ability", abilityId: "proficiencia" },
          { type: "ability", abilityId: "surto-heroico" },
        ],
      },
    ],
  },
  {
    id: "selvagem",
    name: "Selvagem",
    description:
      "Você nasceu em uma tribo de bárbaros incultos ou tem uma origem bem mais exótica. Será que você ainda teme a civilização, assustando-se com uma simples fogueira? Ou já aprendeu algumas coisas, graças a seus novos companheiros?",
    grantedItems: [],
    grants: [
      {
        type: "choice",
        choiceId: "selvagem:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Percepção" },
          { type: "skill", skill: "Reflexos" },
          { type: "skill", skill: "Sobrevivência" },
          { type: "ability", abilityId: "lobo-solitario" },
          { type: "ability", abilityId: "vida-rustica" },
          { type: "ability", abilityId: "vitalidade" },
        ],
      },
      {
        type: "itemChoice",
        choiceId: "selvagem:arma",
        filter: { itemCategory: ["weapon"], weaponCategory: "simples" },
        quantity: 1,
        label: "Uma arma simples",
      },
      {
        type: "choice",
        choiceId: "selvagem:animal",
        pick: 1,
        label: "Um pequeno animal de estimação",
        options: [
          { type: "item", itemId: "Pássaro Canoro" },
          { type: "item", itemId: "Esquilo" },
        ],
      },
    ],
  },
  {
    id: "soldado",
    name: "Soldado",
    description:
      "Em Arton existem vastas forças militares. Ainda jovem, você se alistou (ou foi convocado) como soldado em um grande exército. Você recebeu algum treinamento em combate e equipamento decente, mas em alguma ocasião abandonou a vida militar para se tornar aventureiro.",
    grantedItems: ["Um uniforme militar", "Uma insígnia de seu exército"],
    grants: [
      {
        type: "choice",
        choiceId: "soldado:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Fortitude" },
          { type: "skill", skill: "Guerra" },
          { type: "skill", skill: "Luta" },
          { type: "skill", skill: "Pontaria" },
          { type: "ability", abilityId: "influencia-militar" },
        ],
      },
      {
        type: "choice",
        choiceId: "soldado:poder-combate",
        pick: 1,
        options: [],
        query: { entity: "power", category: ["combat"] },
      },
      {
        type: "itemChoice",
        choiceId: "soldado:arma",
        filter: { itemCategory: ["weapon"], weaponCategory: "marcial" },
        quantity: 1,
        label: "Uma arma marcial",
      },
    ],
  },
  {
    id: "taverneiro",
    name: "Taverneiro",
    description:
      "Não é incomum que heróis aposentados se tornem donos de tavernas, mas o contrário também pode ocorrer. Você foi dono, filho do dono ou empregado em algum lugar frequentado por aventureiros. Você ouviu todas as grandes histórias, trocou socos em algumas brigas e até ganhou uma lembrança ou outra de algum herói bêbado.",
    grantedItems: ["Uma Panela", "Um Avental", "Uma Caneca e um Pano Sujo"],
    grants: [
      {
        type: "choice",
        choiceId: "taverneiro:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Diplomacia" },
          { type: "skill", skill: "Jogatina" },
          { type: "skill", skill: "Ofício" },
          { type: "ability", abilityId: "gororoba" },
          { type: "ability", abilityId: "proficiencia" },
          { type: "ability", abilityId: "vitalidade" },
        ],
      },
      {
        type: "choice",
        choiceId: "taverneiro:utensilio",
        pick: 1,
        label: "Rolo de macarrão ou martelo de carne",
        options: [
          { type: "item", itemId: "Rolo de Macarrão" },
          { type: "item", itemId: "Martelo de Carne" },
        ],
      },
    ],
  },
  {
    id: "trabalhador",
    name: "Trabalhador",
    description:
      "Nenhum glamour aqui, apenas trabalho braçal pesado. De origem humilde, sem grandes chances na vida, você trabalhou duro desde muito jovem. Não é surpresa que a carreira como aventureiro, mesmo perigosa, tenha parecido muito mais atraente.",
    grantedItems: [],
    grants: [
      {
        type: "choice",
        choiceId: "trabalhador:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Atletismo" },
          { type: "skill", skill: "Fortitude" },
          { type: "ability", abilityId: "atletico" },
          { type: "ability", abilityId: "esforcado" },
        ],
      },
      {
        type: "itemChoice",
        choiceId: "trabalhador:ferramenta",
        filter: { tags: ["ferramenta-pesada"] },
        quantity: 1,
        label: "Uma ferramenta pesada (mesmas estatísticas de maça ou lança, à escolha)",
      },
    ],
  },
];

export const ORIGIN_BY_ID: Record<string, OriginDef> = Object.fromEntries(
  ORIGINS.map((o) => [o.id, o])
);
