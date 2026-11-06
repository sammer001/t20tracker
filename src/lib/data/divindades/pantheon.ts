// ============================================================
// PANTEÃO — os 17 deuses restantes (Khalmyr/Tenebra/Wynna já tinham
// arquivo próprio antes deste cutover — mantidos como estão)
// ============================================================
// Fonte: Tormenta20 JDA, cap. 02 "Deuses do Panteão de Arton". Cada deus
// referencia poderes já cadastrados em lib/data/grantedPowers.ts.
//
// `devotos.races`/`classes` usa os slugs já em uso no motor (raças ainda não
// implementadas como RaceDef entram aqui como string solta — não quebra nada,
// só não terá efeito de raça-completa até a raça existir). Ver relatório de
// gaps: "Qualquer humanoide" (Thwor) e "todas as classes" (Valkaria) foram
// aproximados por listas exaustivas das raças/classes conhecidas hoje — não
// há um flag estrutural de "qualquer" no motor de elegibilidade.

import type { Divindade } from "../../../types/devotion";

const ALL_KNOWN_RACES = [
  "humano", "anao", "elfo", "dahllan", "silfide", "osteon", "qareen", "golem",
  "hynne", "sereia", "trog", "minotauro", "medusa", "suraggel sulfure",
  "suraggel aggelus", "kliren", "goblin",
];
const ALL_KNOWN_CLASSES = [
  "arcanista", "bardo", "barbaro", "bucaneiro", "cacador", "cavaleiro",
  "clerigo", "druida", "guerreiro", "inventor", "ladino", "lutador",
  "nobre", "paladino",
];

export const AHARADAK: Divindade = {
  id: "aharadak",
  nome: "Aharadak",
  dominio: "Tormenta",
  devotos: { races: ALL_KNOWN_RACES, classes: ALL_KNOWN_CLASSES }, // "Quaisquer. A Tormenta aceita tudo e todos."
  canalizarEnergia: "negativa",
  armaPreferida: "Corrente de espinhos",
  poderesConcedidos: [
    "aharadak-afinidade-com-tormenta",
    "extase-da-loucura",
    "aharadak-percepcao-temporal",
    "aharadak-rejeicao-divina",
    "aharadak-corromper-equipamento",
    "aharadak-espalhar-a-corrupcao",
    "aharadak-jubilo-na-dor",
    "aharadak-mediador-da-tempestade",
  ],
  obrigacoes:
    "No início de qualquer cena de ação, role 1d6. Com resultado ímpar, você fica fascinado na primeira rodada (mesmo que seja imune a esta condição).",
  crencas:
    "Reverenciar a Tormenta, apregoar a inevitabilidade de sua chegada ao mundo. Praticar a devassidão e a perversão. Deturpar tudo que é correto, desfigurar tudo que é normal. Abraçar a agonia, crueldade e loucura.",
  domainTheme: "trevas",
};

export const ALLIHANNA: Divindade = {
  id: "allihanna",
  nome: "Allihanna",
  dominio: "Natureza",
  devotos: { races: ["dahllan", "elfo", "silfide"], classes: ["barbaro", "cacador", "druida"] },
  canalizarEnergia: "positiva",
  armaPreferida: "Bordão",
  poderesConcedidos: [
    "allihanna-compreender-os-ermos",
    "allihanna-dedo-verde",
    "allihanna-descanso-natural",
    "allihanna-voz-da-natureza",
    "allihanna-companheiro-silvestre",
    "allihanna-espirito-animal",
    "allihanna-estouro-da-trobada",
    "o-sol-que-nos-aquece",
    "allihanna-trilha-desimpedida",
  ],
  obrigacoes:
    "Não podem usar armaduras e escudos feitos de metal (só armadura acolchoada, de couro, gibão de peles e escudo leve). Não podem descansar em nenhuma comunidade maior que uma aldeia (não perdem poderes, mas não recuperam PV/PM).",
  crencas:
    "Reverenciar os seres da natureza. Proteger a vida selvagem. Promover harmonia entre a natureza e a civilização. Combater monstros, mortos-vivos e outras criaturas que perturbam o equilíbrio natural.",
  domainTheme: "natureza",
};

export const ARSENAL: Divindade = {
  id: "arsenal",
  nome: "Arsenal",
  dominio: "Guerra",
  devotos: { races: ["anao", "minotauro"], classes: ["barbaro", "cavaleiro", "guerreiro", "lutador"] },
  canalizarEnergia: "positiva",
  armaPreferida: "Martelo de guerra",
  poderesConcedidos: [
    "arsenal-conjurar-arma",
    "coragem-total",
    "arsenal-fe-guerreira",
    "arsenal-sangue-de-ferro",
    "arsenal-armas-da-destruicao",
    "arsenal-expurgar-a-derrota",
    "arsenal-ferramentas-da-guerra",
    "arsenal-vitoria-a-qualquer-custo",
  ],
  obrigacoes:
    "Proibido de ser derrotado em qualquer tipo de combate ou disputa (incluindo testes opostos). Se o grupo for derrotado, também é uma violação.",
  crencas:
    "Promover a guerra e o conflito. Vencer a qualquer custo, pela força ou estratégia. Jamais oferecer ou aceitar rendição. Eliminar as próprias fraquezas. Sempre encontrar (ou criar) condições de vitória.",
  domainTheme: "guerra",
};

export const AZGHER: Divindade = {
  id: "azgher",
  nome: "Azgher",
  dominio: "Sol",
  devotos: {
    races: ["suraggel aggelus", "qareen"],
    classes: ["arcanista", "barbaro", "cacador", "cavaleiro", "guerreiro", "nobre", "paladino"],
  },
  canalizarEnergia: "positiva",
  armaPreferida: "Cimitarra",
  poderesConcedidos: [
    "azgher-espada-solar",
    "azgher-fulgor-solar",
    "azgher-habitante-do-deserto",
    "azgher-inimigo-de-tenebra",
    "imolacao-sagrada",
    "o-sol-que-nos-aquece",
    "azgher-proeminencia-solar",
    "azgher-resplendor-divino",
  ],
  obrigacoes:
    "Deve manter o rosto sempre coberto (máscara, capuz ou trapos), revelando-o só ao sumo-sacerdote ou em seu funeral. Deve doar 20% de qualquer tesouro obtido (em ouro) à igreja de Azgher.",
  crencas:
    "Praticar a gratidão pela proteção e generosidade do sol. Promover a honestidade, expor embustes e mentiras. Praticar a caridade e o altruísmo. Oferecer clemência, perdão e redenção. Combater o mal.",
  domainTheme: "justica",
};

export const HYNINN: Divindade = {
  id: "hyninn",
  nome: "Hyninn",
  dominio: "Trapaça",
  devotos: { races: ["hynne", "goblin", "silfide"], classes: ["bardo", "bucaneiro", "ladino", "inventor", "nobre"] },
  canalizarEnergia: "escolha",
  armaPreferida: "Adaga",
  poderesConcedidos: [
    "hyninn-apostar-com-o-trapaceiro",
    "hyninn-farsa-do-fingidor",
    "hyninn-forma-de-macaco",
    "hyninn-golpista-divino",
    "hyninn-a-ferramenta-certa",
    "hyninn-armadilha-divina",
    "hyninn-dom-da-furtividade",
    "o-dobro-ou-nada",
  ],
  obrigacoes:
    "Não recusa participação em um golpe, trapaça ou artimanha (exceto quando prejudica os próprios aliados). Deve fazer um ato furtivo, ousado ou proibido por dia (ou por sessão) — teste de Enganação ou Ladinagem, CD mínima 15 + metade do nível.",
  crencas:
    "Praticar a astúcia e a esperteza. Demonstrar que honestidade e sinceridade levam ao fracasso. Desafiar a lei e a ordem. Ser vitorioso sem seguir regras. Levar vantagem em tudo.",
  domainTheme: "neutro",
};

export const KALLYADRANOCH: Divindade = {
  id: "kallyadranoch",
  nome: "Kallyadranoch",
  dominio: "Dragões",
  devotos: {
    races: ["elfo", "medusa", "suraggel sulfure"],
    classes: ["arcanista", "cavaleiro", "guerreiro", "lutador", "nobre"],
  },
  canalizarEnergia: "negativa",
  armaPreferida: "Lança",
  poderesConcedidos: [
    "kallyadranoch-aura-de-medo",
    "kallyadranoch-escamas-dracronicas",
    "presas-primordiais",
    "kallyadranoch-servos-do-dragao",
    "alimentar-se-do-pavor",
    "kallyadranoch-baforada-draconica",
    "kallyadranoch-poder-sem-limites",
    "kallyadranoch-temor-arcano",
    "terror-profundo",
  ],
  obrigacoes:
    "Para subir de nível, além do XP, deve realizar uma oferenda em tesouro igual a 20% da diferença do dinheiro inicial do nível que vai alcançar para o nível atual.",
  crencas:
    "Praticar a soberania. Demonstrar orgulho, superioridade, majestade. Praticar o acúmulo de riquezas. Proteger suas posses e sua dignidade. Ser implacável com seus inimigos. Reverenciar os dragões e suas crias.",
  domainTheme: "guerra",
};

export const LENA: Divindade = {
  id: "lena",
  nome: "Lena",
  dominio: "Vida",
  devotos: { races: ["dahllan", "qareen"], classes: ["nobre", "paladino"] },
  canalizarEnergia: "positiva",
  armaPreferida: "Não há (servos não podem lançar Arma Espiritual e similares)",
  poderesConcedidos: [
    "ataque-piedoso",
    "lena-aura-restauradora",
    "lena-cura-gentil",
    "lena-curandeira-perfeita",
    "companheiro-celeste",
    "lena-curar-o-espirito",
    "magia-piedosa",
    "lena-transbordar-cura",
  ],
  obrigacoes:
    "Não podem causar dano letal ou perda de PV a criaturas vivas (habilidades com bônus em dano letal também são proibidas). Apenas mulheres podem ser devotas (clériga precisa ter dado à luz ao menos uma vez); paladinos de Lena podem ser homens ou mulheres.",
  crencas:
    "Reverenciar e proteger a vida em todas as suas formas. Reverenciar a fertilidade, a fecundidade, a maternidade e a infância. Praticar a caridade e o altruísmo. Aliviar a dor e o sofrimento físico, mental ou espiritual.",
  domainTheme: "natureza",
};

export const LINWU: Divindade = {
  id: "lin-wu",
  nome: "Lin-Wu",
  dominio: "Samurai",
  devotos: { races: ["anao"], classes: ["cavaleiro", "guerreiro", "nobre", "paladino"] },
  canalizarEnergia: "escolha",
  armaPreferida: "Katana",
  poderesConcedidos: [
    "coragem-total",
    "linwu-kiai-divino",
    "linwu-mente-vazia",
    "linwu-tradicao-de-linwu",
    "linwu-cerimonialista-divino",
    "linwu-exaltar-honra",
    "jurista-divino",
    "linwu-mestre-de-si",
    "linwu-saque-celestial",
  ],
  obrigacoes:
    "Deve demonstrar comportamento honrado, jamais recorrendo a mentiras e subterfúgios. Proibido de tentar qualquer ação que exigiria teste de Enganação, Furtividade ou Ladinagem.",
  crencas:
    "Promover a honra acima de tudo. Proteger Tamu-ra e o Reinado de Arton. Praticar honestidade, coragem, cortesia e compaixão. Demonstrar integridade e dignidade. Buscar redenção após cometer desonra.",
  domainTheme: "justica",
};

export const MARAH: Divindade = {
  id: "marah",
  nome: "Marah",
  dominio: "Paz",
  devotos: { races: ["suraggel aggelus", "elfo", "hynne", "qareen"], classes: ["bardo", "nobre", "paladino"] },
  canalizarEnergia: "positiva",
  armaPreferida: "Não há (devotos não podem lançar Arma Espiritual e similares)",
  poderesConcedidos: [
    "marah-aura-de-paz",
    "marah-dom-da-esperanca",
    "marah-palavras-de-bondade",
    "marah-talento-artistico",
    "marah-cancioneiro-da-esperanca",
    "companheiro-celeste",
    "marah-discurso-conciliador",
    "marah-remorso-do-belicista",
  ],
  obrigacoes:
    "Não podem causar dano, perda de PV ou condições a criaturas, exceto fascinado e pasmo (habilidades com bônus em dano também são proibidas). Em combate só podem proteger, curar, fugir, render-se ou aceitar a morte.",
  crencas:
    "Praticar o amor e a gratidão pela vida, pela bondade dos deuses. Promover a paz, harmonia e felicidade. Aliviar a dor e o sofrimento, trazer conforto aos aflitos. Oferecer clemência, perdão e redenção.",
  domainTheme: "neutro",
};

export const MEGALOKK: Divindade = {
  id: "megalokk",
  nome: "Megalokk",
  dominio: "Monstros",
  devotos: {
    races: ["goblin", "medusa", "minotauro", "suraggel sulfure", "trog"],
    classes: ["barbaro", "cacador", "druida", "lutador"],
  },
  canalizarEnergia: "negativa",
  armaPreferida: "Maça",
  poderesConcedidos: [
    "megalokk-urro-divino",
    "olhar-amedrontador",
    "presas-primordiais",
    "megalokk-voz-dos-monstros",
    "alimentar-se-do-pavor",
    "megalokk-armas-da-selvageria",
    "megalokk-chamado-monstruoso",
    "terror-profundo",
  ],
  obrigacoes:
    "Proibido de usar perícias baseadas em Inteligência ou Carisma (exceto Adestramento e Intimidação). Não pode preparar uma ação, escolher 10 ou 20 em testes, nem lançar magias sustentadas.",
  crencas:
    "Praticar a violência, a soberania do mais forte. Jamais reprimir os próprios instintos e desejos. Jamais ser domado. Jamais oferecer perdão ou rendição. Eliminar os fracos. Destruir seus inimigos.",
  domainTheme: "guerra",
};

export const NIMB: Divindade = {
  id: "nimb",
  nome: "Nimb",
  dominio: "Caos",
  devotos: {
    races: ["goblin", "qareen", "silfide"],
    classes: ["arcanista", "barbaro", "bardo", "bucaneiro", "inventor", "ladino"],
  },
  canalizarEnergia: "escolha",
  armaPreferida: "Nenhuma e todas (qualquer arma ou objeto, a critério do mestre)",
  poderesConcedidos: [
    "extase-da-loucura",
    "nimb-poder-oculto",
    "nimb-sorte-dos-loucos",
    "nimb-transmissao-da-loucura",
    "nimb-magia-caotica",
    "nimb-nimb",
    "o-dobro-ou-nada",
    "nimb-so-os-loucos-sabem",
  ],
  obrigacoes:
    "Não têm obrigações verdadeiras (nunca perdem PM por não cumpri-las), mas sofrem restrições: –5 em testes de perícias baseadas em Carisma. No início de cada cena de ação, role 1d6 — com resultado 1, fica confuso até o fim da cena.",
  crencas:
    "Reverenciar o caos, a aleatoriedade, a sorte e o azar. Praticar a ousadia e a rebeldia, desafiar regras e leis. Rejeitar o bom senso. Tornar o mundo mais interessante. Ou divertido. Ou terrível. Ou não.",
  domainTheme: "trevas",
};

export const OCEANO: Divindade = {
  id: "oceano",
  nome: "Oceano",
  dominio: "Mares",
  devotos: {
    races: ["dahllan", "hynne", "minotauro", "sereia"],
    classes: ["barbaro", "bucaneiro", "cacador", "druida"],
  },
  canalizarEnergia: "escolha",
  armaPreferida: "Tridente",
  poderesConcedidos: [
    "oceano-anfibio",
    "oceano-arsenal-das-profundezas",
    "oceano-mestre-dos-mares",
    "oceano-sopro-do-mar",
    "oceano-barreira-de-coral",
    "oceano-egide-dos-mares",
    "oceano-golpe-tempestuoso",
    "oceano-mar-revolto",
    "oceano-navegador-sagrado",
  ],
  obrigacoes:
    "Só pode usar azagaia, lança, tridente e rede como armas. Só pode usar armaduras de couro. Não pode se manter afastado do oceano por mais de um mês.",
  crencas:
    "Reverenciar os mares, o oceano e os seres que ali habitam. Promover harmonia entre o oceano e o mundo seco. Proteger os seres marinhos e os que se aventuram sobre as ondas. Demandar devido respeito ao mar.",
  domainTheme: "natureza",
};

export const SSZZAAS: Divindade = {
  id: "sszzaas",
  nome: "Sszzaas",
  dominio: "Traição",
  devotos: { races: ["medusa"], classes: ["arcanista", "bardo", "bucaneiro", "inventor", "ladino", "nobre"] },
  canalizarEnergia: "negativa",
  armaPreferida: "Adaga",
  poderesConcedidos: [
    "sszzaas-astucia-da-serpente",
    "sszzaas-familiar-ofidico",
    "sszzaas-presas-venenosas",
    "sszzaas-sangue-ofidico",
    "sszzaas-dom-dos-segredos",
    "sszzaas-magia-venenosa",
    "sszzaas-manto-ardiloso",
    "sszzaas-mordida-de-vibora",
  ],
  obrigacoes:
    "Deve fazer um ato de traição, intriga ou corrupção por dia (ou por sessão) como oferenda — teste de Enganação, CD mínima 15 + metade do nível.",
  crencas:
    "Praticar a mentira e a trapaça. Buscar sempre a solução mais inteligente. Demonstrar que lealdade e confiança são fraquezas. Promover competição, rivalidade, desconfiança. Levar outros a se sacrificarem em seu lugar.",
  domainTheme: "trevas",
};

export const TANNATOH: Divindade = {
  id: "tanna-toh",
  nome: "Tanna-Toh",
  dominio: "Conhecimento",
  devotos: { races: ["golem", "kliren"], classes: ["arcanista", "bardo", "inventor", "nobre", "paladino"] },
  canalizarEnergia: "escolha",
  armaPreferida: "Bordão",
  poderesConcedidos: [
    "tannatoh-conhecimento-enciclopedico",
    "tannatoh-mente-analitica",
    "tannatoh-pesquisa-abencoada",
    "tannatoh-voz-da-civilizacao",
    "tanna-toh-biblioteca-divina",
    "tanna-toh-espirito-do-conhecimento",
    "tanna-toh-golpe-semantico",
    "tanna-toh-palavra-de-poder",
    "tanna-toh-perceber-farsas",
  ],
  obrigacoes:
    "Jamais pode recusar uma missão envolvendo busca por novo conhecimento ou informação. Deve sempre dizer a verdade e nunca pode se recusar a responder uma pergunta direta; proibido esconder qualquer conhecimento.",
  crencas:
    "Reverenciar a mente racional, o conhecimento, a civilização, a verdade. Proteger o progresso dos povos civilizados. Promover o ensino e a prática das artes e ciências. Buscar novo conhecimento. Não tolerar a ignorância.",
  domainTheme: "magia",
};

export const THWOR: Divindade = {
  id: "thwor",
  nome: "Thwor",
  dominio: "Goblinoides",
  devotos: { races: ALL_KNOWN_RACES, classes: ALL_KNOWN_CLASSES }, // "Qualquer humanoide" — sem flag de "qualquer" no motor (ver gaps)
  canalizarEnergia: "escolha",
  armaPreferida: "Machado de guerra",
  poderesConcedidos: [
    "almejar-o-impossivel",
    "thwor-furia-divina",
    "olhar-amedrontador",
    "thwor-tropas-duyshidakk",
    "alma-de-mudanca",
    "thwor-o-futuro-que-vier-disso",
    "terror-profundo",
    "thwor-ushultt",
  ],
  obrigacoes:
    "Deve ser considerado duyshidakk (membro do povo goblinoide), esforçar-se para espalhar esse modo de vida, procurar sempre alianças com goblinoides e só lutar contra eles em último caso.",
  crencas:
    "Reverenciar a lealdade, a força e a coragem. Promover a união entre goblinoides. Reverenciar o caos, a mutação, a vida sempre em movimento. Proteger a cultura duyshidakk. Destruir os elfos.",
  domainTheme: "guerra",
};

export const THYATIS: Divindade = {
  id: "thyatis",
  nome: "Thyatis",
  dominio: "Ressurreição",
  devotos: { races: ["suraggel aggelus"], classes: ["cavaleiro", "guerreiro", "inventor", "lutador", "paladino"] },
  canalizarEnergia: "positiva",
  armaPreferida: "Espada longa",
  poderesConcedidos: [
    "ataque-piedoso",
    "thyatis-dom-da-imortalidade",
    "thyatis-dom-da-profecia",
    "thyatis-dom-da-ressurreicao",
    "thyatis-abraco-da-fenix",
    "imolacao-sagrada",
    "magia-piedosa",
    "thyatis-redirecionar-destino",
  ],
  obrigacoes:
    "Proibidos de matar seres inteligentes (Int –3 ou mais); podem atacar e causar dano, mas jamais levar à morte.",
  crencas:
    "Proteger a vida e aqueles necessitados de novas chances. Renegar a morte e a mentira. Ajudar os perdidos a encontrar seus caminhos. Oferecer clemência, perdão e redenção.",
  domainTheme: "justica",
};

export const VALKARIA: Divindade = {
  id: "valkaria",
  nome: "Valkaria",
  dominio: "Ambição",
  devotos: { races: [], classes: ALL_KNOWN_CLASSES }, // "membros de todas as classes"
  canalizarEnergia: "positiva",
  armaPreferida: "Mangual",
  poderesConcedidos: [
    "almejar-o-impossivel",
    "armas-da-ambicao",
    "coragem-total",
    "valkaria-liberdade-divina",
    "alma-de-mudanca",
    "valkaria-andarilho-carregado",
    "valkaria-aventureiro-inquieto",
    "valkaria-conviccao-ambiciosa",
  ],
  obrigacoes:
    "Proibidos de fixar moradia em um mesmo lugar (máx. 2d10+10 dias na mesma cidade, 1d4+2 meses no mesmo reino). Proibidos de se casar ou formar união estável.",
  crencas:
    "Praticar o otimismo, a evolução, a rebeldia. Desafiar limites, almejar o impossível. Combater o mal, a opressão e a tirania. Proteger a liberdade. Demonstrar ambição, paixão e coragem.",
  domainTheme: "neutro",
};

export const PANTHEON_REST: Divindade[] = [
  AHARADAK, ALLIHANNA, ARSENAL, AZGHER, HYNINN, KALLYADRANOCH, LENA, LINWU,
  MARAH, MEGALOKK, NIMB, OCEANO, SSZZAAS, TANNATOH, THWOR, THYATIS, VALKARIA,
];
