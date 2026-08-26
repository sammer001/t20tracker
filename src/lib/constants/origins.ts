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
          // "Ou um poder da Tormenta à escolha" é UMA opção do mesmo bloco
          // de 2 (T20: "escolha dois: duas perícias, dois poderes, ou uma
          // perícia e um poder") — não um 3º pick separado. Fica como um
          // CARD ÚNICO aqui (não a lista inteira de poderes da Tormenta —
          // isso lotava a tela); a escolha do poder específico vira um
          // pendingChoice próprio, resolvido depois (mesmo mecanismo
          // recursivo de itemChoice de arma/armadura de origem — ver
          // case "choice" em engine/grants.ts).
          {
            type: "choice",
            choiceId: "assistente-de-laboratorio:poder-tormenta",
            pick: 1,
            options: [],
            query: { entity: "power", category: ["tormenta"] },
            label: "Um poder da Tormenta a sua escolha",
          },
        ],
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
          // Ver nota em assistente-de-laboratorio:beneficios — card único,
          // poder específico vira pendingChoice à parte.
          {
            type: "choice",
            choiceId: "capanga:poder-combate",
            pick: 1,
            options: [],
            query: { entity: "power", category: ["combat"] },
            label: "Um poder de combate a sua escolha",
          },
        ],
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
    grantedItems: [],

    grants: [
      // Peitoral de Bronze / Armadura de Gladiador são leves, mas o
      // personagem pode não ter proficiência em armadura leve (ex.:
      // Arcanista) — a origem concede a proficiência de qualquer forma,
      // já que "lutar na arena vestido assim" é o ponto do origem, não
      // algo que devesse penalizar quem não é guerreiro. Grant amplo (toda
      // armadura leve, não só as duas concedidas) — não existe um Grant
      // "proficiência só com ESTE item" no motor.
      { type: "proficiency", proficiencyId: "light-armor" },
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
          // Ver nota em assistente-de-laboratorio:beneficios — card único,
          // poder específico vira pendingChoice à parte.
          {
            type: "choice",
            choiceId: "gladiador:poder-combate",
            pick: 1,
            options: [],
            query: { entity: "power", category: ["combat"] },
            label: "Um poder de combate a sua escolha",
          },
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
          // Ver nota em assistente-de-laboratorio:beneficios — card único,
          // poder específico vira pendingChoice à parte.
          {
            type: "choice",
            choiceId: "guarda:poder-combate",
            pick: 1,
            options: [],
            query: { entity: "power", category: ["combat"] },
            label: "Um poder de combate a sua escolha",
          },
        ],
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
          // Ver nota em assistente-de-laboratorio:beneficios — card único,
          // poder específico vira pendingChoice à parte.
          {
            type: "choice",
            choiceId: "soldado:poder-combate",
            pick: 1,
            options: [],
            query: { entity: "power", category: ["combat"] },
            label: "Um poder de combate a sua escolha",
          },
        ],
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

  // ════════════════════════════════════════════════════════════
  // HERÓIS DE ARTON — Origens Especiais (Campeões de Arton)
  // ════════════════════════════════════════════════════════════
  // Formato diferente do livro básico: cada origem concede treinos FIXOS
  // (não uma escolha entre opções) + uma habilidade especial única. As
  // habilidades especiais viram poderes description-only em
  // data/powers/origin.ts (mesmo padrão de "membro-da-igreja", "confissao",
  // "quebra-galho" etc.) quando o efeito não cabe limpo em um Grant
  // existente. Itens iniciais sem escolha explícita ficam em grantedItems;
  // escolhas de item (categoria, preço-teto ou "X ou Y") viram
  // itemChoice/choice, no mesmo padrão das origens do livro básico.
  {
    id: "bacharel",
    name: "Bacharel",
    description:
      "Para que a justiça de Khalmyr seja cumprida, os inocentes devem ser protegidos e os culpados, punidos. Seja atuando em grandes tribunais do Reinado, seja resolvendo tumultos locais repentinos em que alguém pode acabar na forca, você foi treinado para argumentar, questionar, debater, objetar. É capaz de defender vítimas e acusar criminosos, utilizando como arma apenas argumentos, jurisprudências, filosofia e bom senso.",
    grantedItems: ["Tabardo com o símbolo de Khalmyr", "Uma coleção de livros a sua escolha"],
    grants: [
      { type: "skill", skill: "Conhecimento" },
      { type: "skill", skill: "Diplomacia" },
      { type: "skill", skill: "Nobreza" },
      { type: "ability", abilityId: "bacharel-argumento-final" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "boticario",
    name: "Boticário",
    description:
      "Você foi aprendiz de um especialista em ervas, poções e misturas alquímicas, alguém capaz de curar doenças, fabricar elixires e até criar venenos. Na loja de seu mestre, repleta de frascos misteriosos e ingredientes exóticos, você passava os dias triturando raízes, destilando essências e consultando grimórios antigos. Seus clientes variavam de camponeses com males comuns a magos em busca de componentes raros. Seu trabalho não era livre de perigos: ao manusear substâncias exóticas, uma dosagem errada podia ser fatal. Talvez você tenha cometido um erro terrível que levou a seu banimento? Seus atuais colegas aventureiros sabem disso?",
    grantedItems: ["Bálsamo Restaurador", "Instrumentos de Ofício (alquimista)", "Maleta de Medicamentos"],
    grants: [
      { type: "skill", skill: "Cura" },
      { type: "skill", skill: "Ofício" },
      { type: "ability", abilityId: "boticario-formulas-iniciais" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "cacador-ratos",
    name: "Caçador de Ratos",
    description:
      "Quando o porão da taverna está infestado de ratos, morcegos ou glops, isso pode ser trabalho para heróis iniciantes — ou para um bom caçador de ratos, como você costumava ser! Recorrendo a armadilhas, venenos ou mesmo bons golpes de clava, você sempre soube como livrar seus clientes dessas pestes. Até aquele dia, quando os ratos pareciam um pouco grandes demais, com dentes demais e olhos vermelhos demais. Você escapou sem muitos pedaços faltando. Então vieram aventureiros e deram um jeito. Eram bem durões! Você resolveu que seria durão também. Nunca mais nenhum rato crescido levaria a melhor, nem pensar!",
    grantedItems: ["Clava", "Um gato (um parceiro perseguidor iniciante)", "T$ 50 (recompensa por sua última caçada)"],
    grants: [
      { type: "skill", skill: "Furtividade" },
      { type: "skill", skill: "Investigação" },
      { type: "skill", skill: "Sobrevivência" },
      { type: "ability", abilityId: "cacador-ratos-exterminador-de-pragas" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "cao-briga",
    name: "Cão de Briga",
    description:
      "Nem todas as lutas com plateia envolvem gladiadores glamorosos em coliseus imponentes. Existe no Reinado um vasto submundo de torneios clandestinos, com poucas ou nenhuma regra, muito mais sangrentos. São sediados em tavernas suspeitas, galpões escuros, câmaras de esgotos ou mesmo masmorras, onde capangas armados garantem acesso a um público seleto. Sem carisma suficiente para as grandes arenas, mas com brutalidade de sobra, você foi um desses lutadores. O que teria acontecido para levá-lo a abandonar essa vida, juntando-se a um grupo de aventureiros?",
    grantedItems: [],
    grants: [
      { type: "ability", abilityId: "cao-briga-golpe-duplo" },
      {
        type: "choice",
        choiceId: "cao-briga:arma",
        pick: 1,
        label: "Manoplas ou uma arma marcial",
        options: [],
        query: { entity: "item", weaponCategory: "marcial" },
      },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "carcereiro",
    name: "Carcereiro",
    description:
      "Em Arton, cuidar de calabouços e prisões não é tarefa simples. Claro que havia ladrões e capangas comuns, mas muitas vezes você precisou vigiar prisioneiros mais estranhos e perigosos: assassinos, cultistas, bruxos, monstros, seres sobrenaturais. Como quando o ogro ficou faminto e simplesmente arrebentou as grades. Ou quando você encontrou a própria Rainha-Imperatriz Shivara na cela, descobrindo tarde demais ser um duplo. Ou quando aquele sszzaazita conjurou algum encanto que o forçou a entregar as chaves. Com os diabos, se você precisa mesmo viver em masmorras escuras e lidar com bandidos e monstros, que seja com um grupo de aventureiros!",
    grantedItems: ["Algemas", "Lampião"],
    grants: [
      { type: "ability", abilityId: "carcereiro-guarda-experiente" },
      {
        type: "choice",
        choiceId: "carcereiro:arma",
        pick: 1,
        label: "Uma arma de até T$ 500 a sua escolha, que você pode ou não ter obtido de um detento",
        options: [],
        query: { entity: "item", category: ["weapon"], maxPrice: 500 },
      },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "carpinteiro-guilda",
    name: "Carpinteiro de Guilda",
    description:
      "Você foi treinado em uma guilda especializada. Mais do que um mero faz-tudo em uma aldeia, você era um artesão versátil, responsável por construir e reparar desde simples mobílias até estruturas de madeira complexas, como pontes, navios e fortalezas. Seu dia começava com a escolha da melhor madeira, coletada nas redondezas ou proveniente das florestas mágicas de Tollon. Com serras, formões e martelos, você transformava troncos em criações duráveis e esteticamente belas. Entre fabricar um arco e flechas para um caçador e uma balestra para o navio de um bucaneiro, vez por outra você acabava envolvido com aventureiros. Até decidir se envolver ainda mais.",
    grantedItems: ["Instrumentos de Ofício (carpinteiro)", "Uma arma de corte a sua escolha"],
    grants: [
      { type: "skill", skill: "Ofício" },
      { type: "ability", abilityId: "carpinteiro-guilda-mestre-carpinteiro" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "catador-catastrofe",
    name: "Catador da Catástrofe",
    description:
      "A queda da Flecha de Fogo. As Guerras Táuricas. A invasão de Lenórienn. Todos os eventos cataclísmicos da história de Arton deixam ruínas e vítimas inocentes. Você foi uma delas. Antes de começar a caçar tesouros em masmorras cheias de monstros, você vasculhou lugares bem menos perigosos (mas igualmente sujos) em busca de sustento: terrenos devastados ou empobrecidos por alguma hecatombe. Você precisou viver dos restos deixados por um desses eventos — mantimentos nas ruínas de armazéns, comida em cozinhas palacianas devastadas, vazamentos em laboratórios de alquimia... Muitas vezes vendeu produtos de suas coletas por preços camaradas, mas o melhor você guardou para si mesmo. Talvez até tenha achado alguma coisa útil para um futuro aventureiro!",
    grantedItems: [],
    grants: [
      { type: "skill", skill: "Fortitude" },
      { type: "skill", skill: "Percepção" },
      { type: "ability", abilityId: "catador-catastrofe-faro-para-tesouro" },
      {
        type: "choice",
        choiceId: "catador-catastrofe:itens",
        pick: 2,
        label: "Dois equipamentos de aventura de até T$ 150 cada a sua escolha",
        options: [],
        query: { entity: "item", maxPrice: 150 },
      },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "chef-hynne",
    name: "Chef Hynne",
    description:
      "Você cozinhava em algum castelo, taverna, navio ou quartel militar, preparando refeições para nobres, guerreiros, marujos e viajantes. Mas, mais do que apenas preparar comida, você mantinha viva a tradição gastronômica de Hongari, o antigo Reino dos Hynne, engolfado por Aslothia. Mesmo que você não seja um hynne, reconhece o valor (e o sabor!) dessa culinária única em Arton. Entre caldeirões fumegantes e facas afiadas, seus pratos não apenas alimentavam, mas também revitalizavam, às vezes incluindo poções ou encantamentos sutis. Sua habilidade não apenas garantia a satisfação de seus senhores, mas também influenciava alianças e eventos — uma refeição bem servida podia selar pactos ou preparar heróis para batalhas épicas. Heróis... sim, você também poderia ser um deles!",
    grantedItems: ["Cutelo (mesmas estatísticas de uma foice)", "Instrumentos de Cozinheiro Aprimorados"],
    grants: [
      { type: "skill", skill: "Ofício" },
      { type: "ability", abilityId: "chef-hynne-tempero-especial" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "cirurgiao-barbeiro",
    name: "Cirurgião-Barbeiro",
    description:
      "Atuando em algum vilarejo, porto ou navio, além de cortar cabelos e barbas, você realizava procedimentos médicos rudimentares, como extração de dentes, tratamento de feridas e amputações. Munido de facas afiadas, ervas curativas, bebida forte (a título de anestesia) e conhecimento prático transmitido por gerações, você tratava de camponeses adoentados, feridos em acidentes ou atacados por feras. Suas habilidades misturavam medicina, alquimia e intuição, sendo a última esperança dos aflitos quando não havia curas milagrosas por perto. Grandes coisas, esses tais clérigos! Tudo se resolve cortando fora a parte que dói!",
    grantedItems: ["Dente Falso", "Instrumentos de Barbeiro", "Maleta de Medicamentos"],
    grants: [
      { type: "skill", skill: "Cura" },
      { type: "skill", skill: "Ofício" },
      { type: "ability", abilityId: "cirurgiao-barbeiro-cirurgia-de-urgencia" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "citadino-abastado",
    name: "Citadino Abastado",
    description:
      "Você nasceu em uma família rica de comerciantes ou artesãos de uma grande cidade como Valkaria, Thartann ou Tiberus. Com acesso a boa educação, cresceu com preocupações diferentes de um aldeão ou trabalhador comum. Talvez tenha sido incentivado (ou forçado) por seus pais a honrar esses privilégios, treinando duro para ser alguém melhor — ou fez isso por iniciativa própria. Seja como for, esteve sempre apenas um degrau abaixo da nobreza, mas sendo lembrado o tempo todo de que não era um nobre verdadeiro. Agora você procura provar seu valor para sua família, para aqueles que o menosprezaram, para uma pessoa importante ou para si mesmo.",
    grantedItems: [],
    grants: [
      { type: "skill", skill: "Nobreza" },
      { type: "skill", skill: "Ofício" },
      { type: "ability", abilityId: "citadino-abastado-conexoes-urbanas" },
      {
        type: "choice",
        choiceId: "citadino-abastado:item",
        pick: 1,
        label: "Uma arma, armadura, ferramenta ou vestuário no valor de até T$ 500",
        options: [],
        query: { entity: "item", maxPrice: 500 },
      },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "cocheiro",
    name: "Cocheiro",
    description:
      "Você passou anos conduzindo carroças, carruagens e charretes, transportando passageiros e mercadorias por rotas perigosas. Domando cavalos, evitando bandidos e sobrevivendo a tempestades, você garantia que sua carga chegasse intacta ao destino. Seu trabalho exigia habilidade com animais, conhecimento de vias e capacidade de improviso diante de surpresas na estrada. Com o tempo, passou a lidar com clientes mais incomuns — aventureiros, contrabandistas ou mercadores de itens raros. Até que uma viagem mudou tudo. Você levou a carga certa (ou errada) demais e o que parecia rotineiro se transformou em caos. Como você sobreviveu? Quem, ou o quê, estava nas caixas que transportou?",
    grantedItems: ["Ferramentas de Viagem"],
    grants: [
      { type: "skill", skill: "Adestramento" },
      { type: "skill", skill: "Pilotagem" },
      { type: "ability", abilityId: "cocheiro-maos-firmes-nas-redeas" },
      {
        type: "choice",
        choiceId: "cocheiro:transporte",
        pick: 1,
        label: "Uma montaria ou veículo de até T$ 500",
        options: [],
        query: { entity: "item", category: ["mount", "vehicle"], maxPrice: 500 },
      },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "construtor",
    name: "Construtor",
    description:
      "Você cresceu entre canteiros de obras, participando da construção de muros, fortificações, pontes e catedrais. Desde cedo aprendeu a moldar pedra, preparar argamassa e coordenar equipes, garantindo que cada estrutura fosse sólida e duradoura. Seu trabalho não envolvia apenas força, mas também engenhosidade, planejamento e compreensão dos materiais. Entre as edificações que ajudou a erguer estavam templos sagrados, torres arcanas e até fortalezas feitas para resistir a cercos — algumas delas, inclusive, contra monstros e criaturas das trevas. Depois de tanto tempo construindo defesas, você percebeu que seria útil saber lutar também. Afinal, de que adianta erguer muros, se você não pode ajudar a defendê-los?",
    grantedItems: ["Aríete Portátil", "Instrumentos de Ofício (pedreiro)", "Picareta (mesmas estatísticas de uma alabarda)"],
    grants: [
      { type: "skill", skill: "Fortitude" },
      { type: "skill", skill: "Ofício" },
      { type: "ability", abilityId: "construtor-demolidor" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "contrabandista",
    name: "Contrabandista",
    description:
      "O comércio em Arton nem sempre segue as leis. Como contrabandista, você transportava mercadorias proibidas, taxadas ou raras entre cidades, reinos e até planos, usando rotas secretas, subornos e disfarces. Suas cargas variavam de simples vinho tolloniano sem impostos a artefatos mágicos ou armas proibidas. Você já teve que driblar guardas, fugir de patrulhas e esconder mercadorias em lugares inusitados. Cada entrega bem-sucedida significava riqueza e novas conexões — mas também perigo crescente. Até que um carregamento foi longe demais. Você despertou a ira de alguém poderoso (um nobre? A Igreja? Uma corja de thwor?). Agora, foge dessa ameaça enquanto busca redenção, vingança ou apenas um novo começo.",
    grantedItems: [
      "Duas unidades de mercadoria contrabandeada de até T$ 200 cada a sua escolha (sujeito a aprovação do mestre)",
      "Estojo de Disfarce",
    ],
    grants: [
      { type: "skill", skill: "Enganação" },
      { type: "skill", skill: "Ladinagem" },
      { type: "ability", abilityId: "contrabandista-carga-escondida" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "coureiro",
    name: "Coureiro",
    description:
      "Você trabalhou como artesão especializado no tratamento de couros e peles, transformando-os em armaduras, botas, bolsas, selas e outros itens essenciais para aventureiros. Domando o odor forte e a dureza do material bruto, curtindo, moldando e costurando, criava produtos práticos e duráveis. Seu ofício também envolvia lidar com caçadores, que traziam peles de criaturas selvagens — às vezes, monstruosas. Talvez uma dessas peles tenha sido especial demais: a de um dragão, um lefeu ou algo pior. Ao manuseá-la, você descobriu que alguns materiais carregam histórias (ou maldições). Agora, prefere caçar suas próprias peles do que depender de terceiros!",
    grantedItems: ["Armadura de Couro Batido", "Instrumentos de Ofício (coureiro)"],
    grants: [
      { type: "skill", skill: "Fortitude" },
      { type: "skill", skill: "Ofício" },
      { type: "ability", abilityId: "coureiro-reforco-de-couro" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "escriba",
    name: "Escriba",
    description:
      "Como escriba, você dedicou sua vida a copiar textos, redigir documentos e preservar o conhecimento. Em templos, bibliotecas, palácios ou torres arcanas, produzia livros, contratos, mapas e pergaminhos com caligrafia impecável. Seu trabalho exigia paciência, precisão e erudição, pois os textos que copiava variavam de tratados históricos a grimórios arcanos e escrituras sagradas. Com o tempo, absorveu conhecimento de diferentes áreas — mitologia, geografia, magia. Porém, um dia você transcreveu algo que não deveria. Um livro proibido, um segredo antigo ou uma profecia amaldiçoada. O que estava escrito mudou você. Agora, busca respostas — ou foge das consequências daquilo que leu.",
    grantedItems: ["Conjunto de escriba (caneta, tinteiro e vários pergaminhos)", "Um livro sobre um assunto a sua escolha"],
    grants: [
      { type: "skill", skill: "Conhecimento" },
      { type: "skill", skill: "Ofício" },
      { type: "ability", abilityId: "escriba-guardiao-de-historias" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "espiao",
    name: "Espião",
    description:
      "Você viveu à sombra, operando como agente secreto para uma nação, organização ou indivíduo poderoso. Sua função envolvia coletar informações, infiltrar-se em locais proibidos e, quando necessário, eliminar alvos com discrição. Treinado em enganação, disfarces e técnicas furtivas, você assumia identidades falsas com facilidade, transitando entre nobres, mercadores e criminosos. Entre suas missões, já esteve em festas suntuosas, tavernas obscuras e até masmorras perigosas. Contudo, em algum momento, você descobriu algo incômodo: uma traição, uma conspiração, ou que estava do lado errado. Agora, usa suas habilidades para seus próprios objetivos — ou será que ainda está cumprindo ordens?",
    grantedItems: ["Dente Falso", "Estojo de Disfarce"],
    grants: [
      { type: "skill", skill: "Enganação" },
      { type: "skill", skill: "Ladinagem" },
      { type: "ability", abilityId: "espiao-identidade-encoberta" },
      {
        type: "itemChoice",
        choiceId: "espiao:arma",
        filter: { itemCategory: ["weapon"], weaponCategory: "simples" },
        quantity: 1,
        label: "Uma adaga ou arma leve a sua escolha",
      },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "ferreiro-militar",
    name: "Ferreiro Militar",
    description:
      "Diferente de um ferreiro comum, que forja ferraduras e ferramentas, você foi treinado para produzir armas e armaduras de guerra. Trabalhando em forjas de quartéis, castelos ou mercados especializados, criava espadas, lanças, escudos e couraças para soldados, cavaleiros e aventureiros. Cada golpe de martelo moldava o metal em algo letal ou protetor, exigindo força, técnica e compreensão de combate. Com o tempo, você dominou propriedades especiais: armas feitas com ligas exóticas, forjadas para heróis enfrentarem dragões ou mortos-vivos. Contudo, o melhor ferreiro precisa conhecer bem sua criação. E, para isso, nada como testar as armas pessoalmente!",
    grantedItems: ["Malho de Guerra", "Instrumentos de Ofício (armeiro)"],
    grants: [
      { type: "skill", skill: "Ofício" },
      { type: "ability", abilityId: "ferreiro-militar-forjado-para-guerra" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "freira",
    name: "Freira",
    description:
      "Você dedicou sua vida ao serviço divino em um convento, mosteiro ou ordem religiosa. Diferente de clérigos aventureiros, você focava em atividades contemplativas: orações, estudos teológicos, cuidado de doentes e preservação de conhecimento sagrado. Sua rotina era disciplinada, alternando entre devoção, meditação e obras de caridade. No entanto, sua fé não era passiva. Você testemunhou o sofrimento do mundo e percebeu que preces nem sempre bastam. Talvez tenha recebido uma visão divina, ou presenciado um milagre (ou horror) que a levou a abandonar a clausura. Agora, leva sua fé para além dos muros sagrados, determinada a fazer a diferença com ações, e não apenas palavras.",
    grantedItems: ["Símbolo Sagrado", "Um livro de orações"],
    grants: [
      { type: "skill", skill: "Cura" },
      { type: "ability", abilityId: "freira-maos-que-consolam" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "goradista",
    name: "Goradista",
    description:
      "Você é especialista na confecção de gorad, a delícia açucarada mundialmente conhecida de Gorendill. Como artesão, dominava técnicas para misturar ingredientes exóticos, criando doces não apenas saborosos, mas também energizantes e revigorantes. Suas criações variavam de guloseimas simples a receitas complexas, usadas por aventureiros e soldados para recuperar forças. Trabalhando em Gorendill ou viajando como mercador ambulante, você aprendeu que gorad não é apenas alimento, mas símbolo de esperança, recompensa e prazer em um mundo muitas vezes cruel. Talvez você tenha criado uma receita especial demais, ou alguém tenha roubado seu segredo, ou você simplesmente busque expandir seu comércio. Afinal, heróis precisam de lanches!",
    grantedItems: ["Instrumentos de Cozinheiro", "Uma unidade de gorad"],
    grants: [
      { type: "skill", skill: "Ofício" },
      { type: "ability", abilityId: "goradista-gorad-especial" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "insciente",
    name: "Insciente",
    description:
      "Você nasceu em uma comunidade que rejeita a magia arcana e divina, como os Filhos de Wynna. Esses grupos acreditam que depender de magia enfraquece o espírito e corrompe a alma, devendo ser evitada a todo custo. Crescendo nesse ambiente, foi ensinado a confiar apenas em suas próprias habilidades, força e astúcia. Contudo, nem todos os inscientes permanecem isolados. Talvez você tenha deixado sua comunidade em busca de algo maior, ou foi expulso por questionar dogmas rígidos. Agora, embora despreze magia, você reconhece seu poder — e, ironicamente, pode estar cercado de conjuradores em seu grupo de aventureiros.",
    grantedItems: ["Odre de Água"],
    grants: [
      { type: "skill", skill: "Sobrevivência" },
      { type: "ability", abilityId: "insciente-desprezo-a-magia" },
      {
        type: "itemChoice",
        choiceId: "insciente:arma",
        filter: { itemCategory: ["weapon"], weaponCategory: "simples" },
        quantity: 1,
        label: "Uma azagaia ou lança a sua escolha",
      },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "interrogador",
    name: "Interrogador",
    description:
      "Você extraía informações de prisioneiros, usando métodos que variavam de persuasão psicológica a tortura física. Trabalhando para senhores, templos ou organizações secretas, sua função era descobrir a verdade — ou arrancar confissões, verdadeiras ou não. Seus métodos incluíam intimidação, manipulação e, quando necessário, ferramentas de dor. Você via o pior da natureza humana e, às vezes, se tornava parte dele. Talvez tenha torturado um inocente e agora busque redenção. Ou descobriu que seu empregador era ainda pior que os prisioneiros. Seja como for, carrega cicatrizes — visíveis ou não.",
    grantedItems: ["Algemas", "Chicote", "Instrumentos de tortura (mesmas estatísticas de instrumentos de ladrão)"],
    grants: [
      { type: "skill", skill: "Intimidação" },
      { type: "skill", skill: "Investigação" },
      { type: "ability", abilityId: "interrogador-extrair-a-verdade" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "ladrao-de-tumulos",
    name: "Ladrão de Túmulos",
    description:
      "Você não apenas rouba dos vivos, mas também dos mortos. Como saqueador de tumbas, catacumbas e necrópoles, explorava locais sombrios em busca de tesouros esquecidos. Equipado com ferramentas de arrombamento e conhecimentos sobre armadilhas antigas, você desafiava maldições, mortos-vivos e espíritos vingativos. Cada tesouro vinha acompanhado de risco, mas a recompensa valia a pena — ou quase. Até que você violou o túmulo errado. Talvez tenha despertado algo terrível, ou roubado uma relíquia amaldiçoada. Agora, busca desfazer o que fez, destruir a maldição ou simplesmente sobreviver.",
    grantedItems: ["Pé de Cabra", "Instrumentos de Ladrão"],
    grants: [
      { type: "skill", skill: "Ladinagem" },
      { type: "skill", skill: "Sobrevivência" },
      { type: "ability", abilityId: "ladrao-de-tumulos-profanador-experiente" },
      {
        type: "itemChoice",
        choiceId: "ladrao-de-tumulos:arma",
        filter: { itemCategory: ["weapon"], weaponCategory: "simples" },
        quantity: 1,
        label: "Uma arma leve a sua escolha",
      },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "menestrel",
    name: "Menestrel",
    description:
      "Você percorria tavernas, praças e festas, entretendo plateias com canções, poesia e histórias. Diferente de bardos aventureiros, sua vida era mais tranquila: cantar em troca de comida, bebida e algumas moedas. Mas nem tudo era simples. Em suas performances, você ouvia fofocas, segredos e até conspirações. Sua arte era também uma forma de conexão com pessoas comuns, nobres e viajantes. Talvez você tenha cantado algo que ofendeu alguém poderoso. Ou testemunhou algo durante uma apresentação que mudou tudo. Agora, usa sua voz não apenas para entreter, mas também para influenciar o destino.",
    grantedItems: ["Instrumento Musical", "Traje de Artista"],
    grants: [
      { type: "skill", skill: "Atuação" },
      { type: "ability", abilityId: "menestrel-voz-que-viaja" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "mensageiro",
    name: "Mensageiro",
    description:
      "Velocidade e confiabilidade eram suas marcas. Como mensageiro, você entregava correspondências, encomendas e até pessoas através de longas distâncias, enfrentando estradas perigosas, clima adverso e bandidos. Suas pernas eram rápidas, sua mente alerta e sua determinação inabalável. Entre as entregas, transportou de cartas de amor a ordens militares, documentos diplomáticos e até itens mágicos. Cada missão podia ser vital para alguém. Até que uma delas foi vital demais. O que você transportou? Para quem? E por que isso mudou sua vida?",
    grantedItems: [],
    grants: [
      { type: "movement", mode: "walk", value: 3, kind: "bonus" },
      { type: "skillBonus", skill: "Fortitude", value: 2 },
      { type: "skillBonus", skill: "Reflexos", value: 2 },
      { type: "skillBonus", skill: "Vontade", value: 2 },
      {
        type: "choice",
        choiceId: "mensageiro:itens",
        pick: 2,
        label: "Dois equipamentos de aventura de até T$ 150 cada a sua escolha",
        options: [],
        query: { entity: "item", maxPrice: 150 },
      },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "naufrago",
    name: "Náufrago",
    description:
      "Você estava em um navio — de carga, guerra ou exploração — quando a tempestade, monstros marinhos ou sabotagem o levaram ao desastre. Jogado ao mar, lutou para sobreviver: nadou, flutuou em destroços, enfrentou a exaustão e a sede. Talvez tenha chegado a uma ilha deserta, onde passou dias, semanas ou meses antes de ser resgatado. A experiência mudou você. Agora é mais resistente, adaptável e determinado. Mas as memórias do naufrágio ainda assombram. O que causou o desastre? Havia sobreviventes além de você? E como foi o resgate — ou a fuga?",
    grantedItems: [],
    grants: [
      { type: "pv", base: 5 },
      { type: "pm", base: 2 },
      { type: "ability", abilityId: "naufrago-sobrevivente-adaptavel" },
      {
        type: "choice",
        choiceId: "naufrago:itens",
        pick: 4,
        label: "Quatro itens mundanos de até T$ 100 cada a sua escolha (destroços que você achou no mar)",
        options: [],
        query: { entity: "item", maxPrice: 100 },
      },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "padeiro",
    name: "Padeiro",
    description:
      "Você trabalhava em uma padaria, produzindo pães, bolos e outras delícias. Seus dias começavam antes do amanhecer, preparando a massa, acendendo o forno e garantindo que cada fornada saísse perfeita. O aroma de pão fresco atraía clientes de todas as classes sociais. Contudo, seu ofício não se resumia a cozinhar: envolvia força para sovar massa, resistência ao calor intenso e habilidade para evitar queimaduras. Talvez tenha descoberto que pães podem ser armas, ou que um rolo de massa bem usado é quase tão eficaz quanto uma maça. Afinal, aventureiros precisam comer — e você pode garantir isso!",
    grantedItems: ["Instrumentos de Ofício (cozinheiro)"],
    grants: [
      { type: "skill", skill: "Ofício" },
      { type: "ability", abilityId: "padeiro-mao-de-padeiro" },
      {
        type: "choice",
        choiceId: "padeiro:arma",
        pick: 1,
        label: "Maça ou mangual",
        options: [
          { type: "item", itemId: "Maça" },
          { type: "item", itemId: "Mangual" },
        ],
      },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "pedinte",
    name: "Pedinte",
    description:
      "Você conhece as ruas melhor que ninguém. Como pedinte, mendigava por comida, moedas e abrigo, sobrevivendo à margem da sociedade. Aprendeu a interpretar gestos, detectar compaixão (ou desprezo) e contar histórias convincentes para sensibilizar transeuntes. Sua vida exigia criatividade, resiliência e, às vezes, pequenos truques. Você também observava tudo: quem entrava e saía de palácios, mercadores transportando mercadorias valiosas, guardas mudando turnos. Informações que, um dia, poderiam ser úteis. Até que uma oportunidade surgiu — ou você foi recrutado por aventureiros que viram potencial em você.",
    grantedItems: [
      "Roupas velhas (sua aparência miserável confere +2 em testes de Enganação para pedir esmolas)",
      "Uma moeda de ouro encontrada (que você nunca gastou)",
    ],
    grants: [
      { type: "skill", skill: "Enganação" },
      { type: "skill", skill: "Furtividade" },
      { type: "ability", abilityId: "pedinte-compartilhar-o-pouco" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "pescador",
    name: "Pescador",
    description:
      "Você vivia da pesca, lançando redes, anzóis e armadilhas em rios, lagos ou no mar. Acordava ao amanhecer, enfrentava tempestades e voltava ao pôr do sol com o sustento do dia. Seu ofício exigia paciência, conhecimento sobre as águas e atenção a sinais — cardumes, marés, predadores. Às vezes, pescava algo incomum: um peixe mágico, um artefato perdido ou até criaturas aquáticas hostis. Talvez tenha fisgado algo que não deveria, despertando a ira de algum ser das profundezas. Agora, usa suas habilidades de espera e precisão em combate. Afinal, monstros não são tão diferentes de peixes grandes!",
    grantedItems: ["Rede", "Instrumentos de Ofício (pescador)"],
    grants: [
      { type: "skill", skill: "Ofício" },
      { type: "skill", skill: "Sobrevivência" },
      { type: "ability", abilityId: "pescador-golpe-certeiro" },
      {
        type: "choice",
        choiceId: "pescador:arma",
        pick: 1,
        label: "Lança ou tridente",
        options: [
          { type: "item", itemId: "Lança" },
          { type: "item", itemId: "Tridente" },
        ],
      },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "servo",
    name: "Servo",
    description:
      "Você cresceu servindo em um castelo, mansão ou palácio, atendendo nobres, magos ou clérigos poderosos. Sua rotina incluía limpar aposentos, servir banquetes, carregar bagagens e, acima de tudo, manter-se invisível. Observava intrigas, alianças e traições sem jamais se envolver — pelo menos diretamente. Com o tempo, aprendeu etiqueta, protocolos e como lidar com personalidades difíceis. Talvez tenha servido um herói que partiu para uma aventura e nunca voltou. Ou testemunhou algo que não deveria e precisou fugir. Agora, usa suas habilidades de discrição e serviço em um grupo de aventureiros. Afinal, até heróis precisam de alguém que saiba arrumar acampamentos!",
    grantedItems: ["Uniforme de servo"],
    grants: [
      { type: "skill", skill: "Diplomacia" },
      { type: "skill", skill: "Ofício" },
      { type: "ability", abilityId: "servo-discricao-domestica" },
      {
        type: "itemChoice",
        choiceId: "servo:ferramenta",
        filter: { itemCategory: ["gear"] },
        quantity: 1,
        label: "Uma ferramenta ou utensílio doméstico a sua escolha",
      },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    id: "suporte-de-tropas",
    name: "Suporte de Tropas",
    description:
      "Você não era um soldado comum. Como parte do suporte militar, cuidava da logística: transporte de suprimentos, manutenção de equipamentos e assistência médica em campanhas. Marchava ao lado de guerreiros, mas sua função era garantir que eles tivessem armas afiadas, armaduras reparadas e comida suficiente. Sem glamour, mas essencial. Durante batalhas, você via o caos de perto — corpos caindo, magia explodindo, monstros atacando. Talvez tenha salvado a vida de um soldado ferido, ou recuperado uma arma crucial. Agora, decidiu que quer mais do que apenas apoiar: quer lutar lado a lado com heróis.",
    grantedItems: ["Kit de Primeiros Socorros"],
    grants: [
      { type: "ability", abilityId: "suporte-de-tropas-logistica-de-campo" },
      {
        type: "choice",
        choiceId: "suporte-de-tropas:arma",
        pick: 1,
        label: "Uma arma de até T$ 500 a sua escolha",
        options: [],
        query: { entity: "item", category: ["weapon"], maxPrice: 500 },
      },
    ],
    supplementSource: "Heróis de Arton",
  },
];

export const ORIGIN_BY_ID: Record<string, OriginDef> = Object.fromEntries(
  ORIGINS.map((o) => [o.id, o])
);
