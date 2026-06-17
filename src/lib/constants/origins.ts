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
    // TODO: "Uma arma simples corpo a corpo" é abstrato — depende de catálogo de armas. — precisa de flag 'corpo a corpo'/melee no modelo de item (hoje só simples/marcial).
    grantedItems: ["Tatuagem ou adereço de gangue aprimorado (+2 em Intimidação)", "Uma arma simples corpo a corpo"],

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
    // TODO: "Uma arma simples aprimorada" é abstrato — depende de catálogo de armas. — precisa de qualidade 'aprimorada' no modelo de item.
    grantedItems: ["Uma arma simples aprimorada"],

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
      // TODO: "ferramenta de trabalho aprimorada" é abstrato — precisa de qualidade 'aprimorada' no modelo de item.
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
    // TODO: "Uma arma exótica" é abstrato — depende de catálogo de armas. — 'exótica' não é weaponCategory (só simples/marcial); precisa de categoria/tag exótica.
    grantedItems: ["Traje Típico", "Uma arma exótica"],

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
    ],
  },
  {
    id: "gladiador",
    name: "Gladiador",
    description:
      "A arena foi seu lar. Para sobreviver, você precisou lutar para o entretenimento das massas, derramando sangue na areia em combates brutais. Diferente dos soldados, você aprendeu a lutar não por honra ou tática, mas para fazer um bom espetáculo. Quer você fosse um escravo lutando por liberdade, ou um profissional em busca de fama e ouro, suas feridas contam a história de inúmeros combates.",
    // TODO: a arma (marcial/exótica) é abstrata — depende de catálogo de armas. — parte marcial é expressável; 'exótica' precisa de categoria/tag nova.
    grantedItems: ["Peitoral de bronze ou armadura de gladiador", "Uma arma marcial ou exótica"],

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
    ],
  },
  {
    id: "guarda",
    name: "Guarda",
    description:
      "Você patrulhou ruas, defendeu as muralhas de uma fortaleza ou serviu como vigia. Sua vida era cheia de regras, rotinas e vigilância constante. Você aprendeu a identificar ameaças na multidão, prender baderneiros e impor a lei. Alguns abandonam o ofício após perceber a corrupção de seus superiores; outros partem para caçar criminosos foragidos e fazer justiça com as próprias mãos.",
    grantedItems: ["Armadura de couro batido, gibão de peles ou brunea"],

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
        options: [],
        query: { entity: "item", category: ["weapon"], weaponCategory: "marcial" },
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

  // ── Origens a preencher (faltam dados do livro) ──────────────
  { id: "herdeiro", name: "Herdeiro", description: "", grantedItems: [] },
  { id: "marujo", name: "Marujo", description: "", grantedItems: [] },
  { id: "mateiro", name: "Mateiro", description: "", grantedItems: [] },
  { id: "membro-guilda", name: "Membro da Guilda", description: "", grantedItems: [] },
  { id: "mercador", name: "Mercador", description: "", grantedItems: [] },
  { id: "minerador", name: "Minerador", description: "", grantedItems: [] },
  { id: "nomade", name: "Nômade", description: "", grantedItems: [] },
  { id: "pivete", name: "Pivete", description: "", grantedItems: [] },
  { id: "refugiado", name: "Refugiado", description: "", grantedItems: [] },
  { id: "seguidor", name: "Seguidor", description: "", grantedItems: [] },
  { id: "selvagem", name: "Selvagem", description: "", grantedItems: [] },
  { id: "soldado", name: "Soldado", description: "", grantedItems: [] },
  { id: "taverneiro", name: "Taverneiro", description: "", grantedItems: [] },
  { id: "trabalhador", name: "Trabalhador", description: "", grantedItems: [] },
];

export const ORIGIN_BY_ID: Record<string, OriginDef> = Object.fromEntries(
  ORIGINS.map((o) => [o.id, o])
);
