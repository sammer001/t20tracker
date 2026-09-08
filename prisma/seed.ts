// ============================================================
// SEED DO BANCO — Tormenta20 Jogo do Ano
// Execute: npm run db:seed
// ============================================================

import { PrismaClient } from "@prisma/client";
import { DIVINDADES } from "../src/lib/data/divindades";
export const prisma = new PrismaClient();

// ── Deuses ──────────────────────────────────────────────────
// Character.godId é FK real para esta tabela, mas ela nunca tinha sido
// semeada — qualquer devoção com deus real (Divindade.id, ex. "thyatis")
// falhava ao salvar (Zod exigia UUID; a linha nem existia no banco). O `id`
// aqui usa o MESMO slug do catálogo de código (lib/data/divindades), não um
// uuid gerado — assim o godId que o client já envia bate direto com a PK.
const GODS = DIVINDADES.map((d) => ({
  id: d.id,
  name: d.nome,
  description: d.crencas,
  domain: d.dominio,
}));

// ── Raças T20 (17 do Livro Básico) ────────────────────────
// Fonte: Tormenta20 Jogo do Ano, Capítulo 2 — Raças
// Bônus fixos refletem os modificadores de atributo diretos do livro.
// flexibleAttrCount: quantos atributos o jogador escolhe (+1 cada).
// restrictedAttrs: atributos proibidos na escolha flexível.
export const RACES = [
  {
    name: "Humano",
    description:
      "Versáteis e adaptáveis, os humanos são a raça mais comum de Arton. Sua ambição e determinação os levam a todos os cantos do mundo.",
    strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 0,
    flexibleAttrCount: 3,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Versátil", description: "Recebe +1 em três atributos à escolha do jogador.", type: "passive" },
      { name: "Habilidade Extra", description: "Aprende uma habilidade extra de qualquer lista no 1º nível.", type: "passive" },
    ],
  },
  {
    name: "Anão",
    description:
      "Robustos e determinados, os anões são conhecidos por sua resistência excepcional e habilidade artesanal incomparável.",
    strBonus: 0, dexBonus: -1, conBonus: 2, intBonus: 0, wisBonus: 1, chaBonus: 0,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Resistência Anã", description: "Você tem resistência a veneno e vantagem em testes de resistência contra efeitos de veneno.", type: "passive" },
      { name: "Visão no Escuro", description: "Enxerga em escuridão total até 9 metros como se fosse luz fraca.", type: "passive" },
      { name: "Treino com Armas Anãs", description: "Proficiente com machados e martelos de guerra.", type: "passive" },
    ],
  },
  {
    name: "Dahllan",
    description:
      "Protetoras da natureza, as dahllan são seres metade mulher, metade planta. Têm galhos e folhas brotando de seus corpos e uma ligação profunda com a floresta.",
    strBonus: 0, dexBonus: 1, conBonus: 0, intBonus: -1, wisBonus: 2, chaBonus: 0,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Filha da Floresta", description: "Não precisa de alimento ou água enquanto estiver exposta à luz solar. Pode descansar em pé.", type: "passive" },
      { name: "Galhos Protetores", description: "Uma vez por rodada, pode usar reação para aumentar sua Defesa em +2 contra um ataque.", type: "reaction" },
    ],
  },
  {
    name: "Elfo",
    description:
      "Graciosos e longevos, os elfos habitam as florestas de Arton há milênios. Sua ligação com a magia e a natureza é inata.",
    strBonus: 0, dexBonus: 1, conBonus: -1, intBonus: 2, wisBonus: 0, chaBonus: 0,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Visão no Escuro", description: "Enxerga em escuridão total até 9 metros como se fosse luz fraca.", type: "passive" },
      { name: "Sentidos Aguçados", description: "Proficiente em Percepção. Imune ao estado sonolento.", type: "passive" },
      { name: "Transe", description: "Em vez de dormir, medita por 4 horas para obter os benefícios de um descanso longo.", type: "passive" },
    ],
  },
  {
    name: "Goblin",
    description:
      "Pequenos e astutos, os goblins sobrevivem com sua esperteza e velocidade. São encontrados em todos os lugares, adaptando-se a qualquer situação.",
    strBonus: 0, dexBonus: 2, conBonus: 0, intBonus: 1, wisBonus: 0, chaBonus: -1,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Visão no Escuro", description: "Enxerga em escuridão total até 9 metros como se fosse luz fraca.", type: "passive" },
      { name: "Fuga Furtiva", description: "Pode se Esconder como ação bônus quando estiver pelo menos a 1,5m de um aliado maior que você.", type: "active" },
      { name: "Coração Cruel", description: "Causa dano adicional contra alvos incapacitados.", type: "passive" },
    ],
  },
  {
    name: "Lefou",
    description:
      "Marcados por um patrono das trevas, os lefou carregam o sangue de entidades malignas. Possuem traços físicos perturbadores e poderes sombrios.",
    strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: -1,
    flexibleAttrCount: 3,
    restrictedAttrs: ["cha"] as string[],
    specialAbilities: [
      { name: "Herança das Trevas", description: "Recebe +1 em três atributos à escolha, exceto Carisma.", type: "passive" },
      { name: "Visão no Escuro", description: "Enxerga em escuridão total até 9 metros como se fosse luz fraca.", type: "passive" },
      { name: "Resistência Infernal", description: "Resistência a dano de frio, fogo ou elétrico (escolha no 1º nível).", type: "passive" },
    ],
  },
  {
    name: "Minotauro",
    description:
      "Poderosos e imponentes, os minotauros são guerreiros natos com corpos de touro e mentes afiadas para o combate.",
    strBonus: 2, dexBonus: 0, conBonus: 1, intBonus: 0, wisBonus: -1, chaBonus: 0,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Chifrada", description: "Ataque natural de chifres que causa 1d6 + mod. Força de dano perfurante.", type: "active" },
      { name: "Compleição Poderosa", description: "Pode usar equipamento feito para criaturas Grandes sem penalidade.", type: "passive" },
      { name: "Labiríntico", description: "Vantagem em testes de Sobrevivência para não se perder.", type: "passive" },
    ],
  },
  {
    name: "Qareen",
    description:
      "Descendentes de djinn e gênios, os qareen possuem beleza sobrenatural e um toque de magia elemental em seu sangue.",
    strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 1, wisBonus: -1, chaBonus: 2,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Herança Elemental", description: "Aprende um truque de magia elemental (fogo, gelo, raio ou vento) no 1º nível.", type: "passive" },
      { name: "Encantador Natural", description: "Vantagem em testes de Diplomacia e Enganação.", type: "passive" },
    ],
  },
  {
    name: "Golem",
    description:
      "Construtos criados por magos antigos, os golens ganharam consciência e vida própria. São feitos de pedra, metal ou madeira encantada.",
    strBonus: 2, dexBonus: 0, conBonus: 1, intBonus: 0, wisBonus: 0, chaBonus: -1,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Corpo Construto", description: "Imune a veneno, doença e efeitos de sono. Não precisa comer, beber ou respirar.", type: "passive" },
      { name: "Armadura Natural", description: "Defesa mínima de 14 independente do equipamento.", type: "passive" },
      { name: "Reinicialização", description: "Uma vez por dia longo descanso, pode recuperar 1d6 + nível PV como ação bônus.", type: "active" },
    ],
  },
  {
    name: "Hynne",
    description:
      "Pequenos e alegres, os hynne (halflings de Arton) são conhecidos por sua sorte lendária e coragem desproporcional ao seu tamanho.",
    strBonus: -1, dexBonus: 2, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 1,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Sortudo", description: "Uma vez por turno, quando tirar 1 natural em um d20, pode rolar novamente.", type: "passive" },
      { name: "Valente", description: "Vantagem em testes de resistência contra o estado amedrontado.", type: "passive" },
      { name: "Furtividade Natural", description: "Pode se esconder atrás de criaturas de tamanho Médio ou maior.", type: "passive" },
    ],
  },
  {
    name: "Kliren",
    description:
      "Inventores e curiosos por natureza, os kliren são criaturas de tamanho pequeno com uma mente brilhante para ciências e engenhocas.",
    strBonus: -1, dexBonus: 0, conBonus: 0, intBonus: 2, wisBonus: 0, chaBonus: 1,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Mente Inventiva", description: "Proficiente com ferramentas de artesão à escolha. Pode criar itens simples com a metade do tempo e custo.", type: "passive" },
      { name: "Magia Gnômica", description: "Conhece o truque Ilusão Menor e pode lançá-lo gratuitamente.", type: "passive" },
      { name: "Comunicação Animal", description: "Pode comunicar-se de forma básica com animais.", type: "passive" },
    ],
  },
  {
    name: "Medusa",
    description:
      "As medusas de Arton são seres com cabelos de serpente e um olhar que pode petrificar. Vivem em sociedades matriarcais nas regiões mais isoladas.",
    strBonus: 0, dexBonus: 2, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 1,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Olhar Petrificante", description: "Uma vez por descanso longo, pode forçar uma criatura a fazer um teste de Constituição ou ficar paralisada por 1 rodada.", type: "active" },
      { name: "Escamas Serpenteantes", description: "Armadura natural que concede +1 à Defesa.", type: "passive" },
      { name: "Veneno Serpentino", description: "Mordida que pode envenenar o alvo (CD Constituição).", type: "active" },
    ],
  },
  {
    name: "Osteon",
    description:
      "Mortos-vivos conscientes que mantiveram sua personalidade, os osteons buscam seu lugar num mundo que os teme e rejeita.",
    strBonus: 0, dexBonus: 0, conBonus: -1, intBonus: 0, wisBonus: 0, chaBonus: 0,
    flexibleAttrCount: 3,
    restrictedAttrs: ["con"] as string[],
    specialAbilities: [
      { name: "Corpo Morto-Vivo", description: "Imune a veneno, doença e efeitos de sono. Não precisa comer, beber ou respirar.", type: "passive" },
      { name: "Visão no Escuro", description: "Enxerga em escuridão total até 18 metros.", type: "passive" },
      { name: "Toque Gelado", description: "Uma vez por turno, pode causar 1d4 de dano frio extra num ataque corpo-a-corpo.", type: "active" },
    ],
  },
  {
    name: "Sereia/Tritão",
    description:
      "Seres do mar profundo, sereias e tritões possuem beleza sobrenatural e o dom da magia aquática. Adaptam-se tanto na água quanto em terra.",
    strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 0,
    flexibleAttrCount: 3,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Anfíbio", description: "Pode respirar tanto ar quanto água. Velocidade de natação de 9 metros.", type: "passive" },
      { name: "Canto da Sereia", description: "Uma vez por descanso longo, pode encantar uma criatura que pode ouvi-lo por 1 minuto.", type: "active" },
      { name: "Magia das Profundezas", description: "Conhece o truque Forma de Água e pode lançá-lo gratuitamente.", type: "passive" },
    ],
  },
  {
    name: "Sílfide",
    description:
      "Criaturas etéreas com asas de inseto, as sílfides são descendentes de espíritos do ar. Ágeis e caprichosas, vivem em harmonia com os ventos.",
    strBonus: -2, dexBonus: 1, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 2,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Voo", description: "Possui velocidade de voo de 9 metros, mas não pode voar com armadura média ou pesada.", type: "passive" },
      { name: "Leveza Etérea", description: "Vantagem em testes de Acrobacia e nunca sofre dano de queda.", type: "passive" },
      { name: "Magia Silvana", description: "Conhece o truque Toque Chocante e pode lançá-lo gratuitamente.", type: "passive" },
    ],
  },
  {
    name: "Suraggel Aggelus",
    description:
      "Suraggel de linhagem celestial, os aggelus carregam a herança de deuses e anjos em seu sangue. Sua presença serena e sua luz interior os marcam como seres tocados pela divindade.",
    strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 0, wisBonus: 2, chaBonus: 1,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Herança Divina", description: "Enxerga em escuridão total até 9 metros como se fosse luz fraca.", type: "passive" },
      { name: "Luz Sagrada", description: "Habilidade racial ligada à sua linhagem celestial.", type: "passive" },
    ],
  },
  {
    name: "Suraggel Sulfure",
    description:
      "Suraggel de linhagem abissal, os sulfure carregam a herança de demônios e entidades das trevas em seu sangue. Sua presença inquietante e seus poderes sombrios os marcam como seres tocados pelo abismo.",
    strBonus: 0, dexBonus: 2, conBonus: 0, intBonus: 1, wisBonus: 0, chaBonus: 0,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Herança Divina", description: "Enxerga em escuridão total até 9 metros como se fosse luz fraca.", type: "passive" },
      { name: "Sombras Profanas", description: "Habilidade racial ligada à sua linhagem abissal.", type: "passive" },
    ],
  },
  {
    name: "Trog",
    description:
      "Descendentes de dragões que perderam suas asas, os trogs são criaturas escamosas com uma resistência extraordinária e um sopro elemental.",
    strBonus: 1, dexBonus: 0, conBonus: 2, intBonus: -1, wisBonus: 0, chaBonus: 0,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    specialAbilities: [
      { name: "Escamas Dracônicas", description: "Armadura natural que concede +2 à Defesa.", type: "passive" },
      { name: "Sopro Elemental", description: "Uma vez por descanso curto, pode soprar uma linha de 9m ou cone de 4,5m causando 2d6 de dano elemental (CD Constituição para metade).", type: "active" },
      { name: "Resistência Dracônica", description: "Resistência ao tipo de dano do seu sopro elemental.", type: "passive" },
    ],
  },

  // ── Heróis de Arton (5 raças) ─────────────────────────────
  // Bônus/traços completos vivem em lib/constants/raceGrants.ts
  // (DUENDE_GRANTS etc.) — as linhas abaixo só alimentam a ficha do banco
  // (RaceOption) e o filtro de entitlements por supplementSource.
  {
    name: "Duende",
    description:
      "Fadas de Nimb com tamanhos, formas e aparências tão diversas quanto o humor de sua rainha — nenhuma é igual à outra. Todo duende tem um tabu, um ato que ele nunca pode fazer (ou deixar de fazer); quando impedido de cumpri-lo, morre em poucos dias.",
    strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 0,
    flexibleAttrCount: 2,
    restrictedAttrs: [] as string[],
    creatureType: "Espírito",
    size: "Médio",
    specialAbilities: [
      { name: "Natureza, Tamanho, Dons e Presentes", description: "Raça 100% modular — escolhas de Natureza (Animal/Vegetal/Mineral), Tamanho, Dons (+1 em 2 atributos) e 3 Presentes feéricos são feitas na criação. Ver traços raciais completos na ficha.", type: "passive" },
      { name: "Tabu", description: "Todo duende tem um tabu pessoal cujo desrespeito é fatal em poucos dias.", type: "passive" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Eiradaan",
    description:
      "Seres féericos ancestrais criados pelo Panteão para proteger Vitalia, expulsos após uma tragédia que trouxe grande tristeza à Deusa da Vida. Refugiaram-se nas florestas mais densas de Arton, onde erguem reinos mágicos regidos por seus caprichos.",
    strBonus: -1, dexBonus: 0, conBonus: 0, intBonus: 0, wisBonus: 2, chaBonus: 1,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    creatureType: "Espírito",
    size: "Médio",
    specialAbilities: [
      { name: "Essência Feérica", description: "Criatura do tipo espírito; visão na penumbra; fala com animais livremente.", type: "passive" },
      { name: "Magia Instintiva", description: "Usa Sabedoria como atributo-chave de magias arcanas e Misticismo.", type: "passive" },
      { name: "Sentidos Místicos", description: "Sempre sob o efeito básico de Visão Mística.", type: "passive" },
      { name: "Canção da Melancolia", description: "Rola dois dados e usa o pior em testes de Vontade contra efeitos mentais.", type: "passive" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Galokk",
    description:
      "Também chamados de meios-gigantes, galokk não são um povo, mas humanos manifestando o poder de Megalokk — nascem em famílias humanas e crescem muito além do normal, chegando a três metros de altura, com corpos duros como rocha mas proporções humanas.",
    strBonus: 1, dexBonus: 0, conBonus: 1, intBonus: 0, wisBonus: 0, chaBonus: -1,
    flexibleAttrCount: 1,
    restrictedAttrs: [] as string[],
    // CreatureType (types/index.ts) não tem variante "(gigante)" — o livro
    // diz "humanoide (gigante)", mas o app só modela o tipo raiz; o detalhe
    // "gigante" fica na especial ability "Meio-Gigante" abaixo.
    creatureType: "Humanoide",
    size: "Grande",
    specialAbilities: [
      { name: "Força dos Titãs", description: "1 PM ao acertar: dados de dano no máximo explodem, até um limite igual à Força.", type: "active" },
      { name: "Meio-Gigante", description: "Tamanho Grande; pode usar Força como atributo-chave de Intimidação.", type: "passive" },
      { name: "Infância entre os Pequenos", description: "Treinado em uma perícia à escolha.", type: "passive" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Meio-Elfo",
    description:
      "Descendentes da mistura entre humanos e elfos após a queda de Lenórienn, hoje mais numerosos que os elfos 'puros'. Tolerantes por natureza, convivem bem com todas as raças, embora às vezes enfrentem preconceito de elfos puros.",
    strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 1, wisBonus: 0, chaBonus: 0,
    flexibleAttrCount: 2,
    restrictedAttrs: ["con"],
    creatureType: "Humanoide",
    size: "Médio",
    specialAbilities: [
      { name: "Ambição Herdada", description: "Recebe um poder geral ou poder único de origem à escolha.", type: "passive" },
      { name: "Entre Dois Mundos", description: "+1 em perícias baseadas em Carisma.", type: "passive" },
      { name: "Sangue Élfico", description: "Visão na penumbra; +1 PM a cada nível ímpar; conta como elfo para efeitos de raça.", type: "passive" },
    ],
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Sátiro",
    description:
      "Humanoides feéricos de baixa estatura com tronco, cabeça e braços humanos, chifres recurvados, pelagem castanha e pernas de bode com cascos. Bem-humorados, joviais e apreciadores dos prazeres da vida — comida, bebida, dança e romance.",
    strBonus: 0, dexBonus: 1, conBonus: 0, intBonus: 0, wisBonus: -1, chaBonus: 2,
    flexibleAttrCount: 0,
    restrictedAttrs: [] as string[],
    creatureType: "Espírito",
    size: "Médio",
    specialAbilities: [
      { name: "Festeiro Feérico", description: "Criatura do tipo espírito; visão na penumbra; +2 em Atuação e Fortitude.", type: "passive" },
      { name: "Instrumentista Mágico", description: "Empunhando um instrumento musical, lança Amedrontar, Enfeitiçar, Hipnotismo e Sono (Carisma).", type: "active" },
      { name: "Marrada", description: "Arma natural de marrada (1d6, x2, impacto).", type: "active" },
      { name: "Pernas Caprinas", description: "Deslocamento 12m; pode usar Destreza como atributo-chave de Atletismo.", type: "passive" },
    ],
    supplementSource: "Heróis de Arton",
  },
] as const;

// ── Classes T20 com HP/PM, Perícias e Equipamento Inicial ───
// As 14 classes reais do livro básico (04-classes/01-arcanista.md … 14-paladino.md).
// hpPerLevel/manaPerLevel batem com o catálogo vivo (src/lib/data/classes/*.ts —
// getClassDef) e com CLASS_ABILITIES; initialEquipment só usa nomes existentes
// em src/lib/constants/items.ts (indexação por nome exato).
export const CLASSES = [
  {
    name: "Arcanista",
    description: "O grande mestre da magia — lança feitiços arcanos através de um dos três caminhos: Bruxo, Feiticeiro ou Mago.",
    hitDie: "d6", primaryAttribute: "int",
    initialHp: 8, hpPerLevel: 2, initialMana: 6, manaPerLevel: 6,
    fixedSkills: ["Misticismo", "Vontade"],
    classSkills: ["Conhecimento", "Diplomacia", "Enganação", "Guerra", "Iniciativa", "Intimidação", "Intuição", "Investigação", "Nobreza", "Ofício", "Percepção"],
    flexibleSkillChoices: 2,
    initialEquipment: ["Cajado", "Grimório", "Vestes de Mago", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve"], savingThrows: ["int", "wis"] },
    levelFeatures: {},
  },
  {
    name: "Bárbaro",
    description: "Herói primitivo tomado por uma fúria guerreira em combate, confiando em força e resistência animalescas.",
    hitDie: "d12", primaryAttribute: "str",
    initialHp: 24, hpPerLevel: 6, initialMana: 3, manaPerLevel: 3,
    fixedSkills: ["Fortitude", "Luta"],
    classSkills: ["Adestramento", "Atletismo", "Cavalgar", "Iniciativa", "Intimidação", "Ofício", "Percepção", "Pontaria", "Sobrevivência", "Vontade"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Machado Grande", "Roupa Comum", "Mochila"],
    proficiencies: { weapons: ["Simples", "Marciais"], armors: ["Leve"], savingThrows: ["str", "con"] },
    levelFeatures: {},
  },
  {
    name: "Bardo",
    description: "Menestrel versátil que usa música e arte para lançar magias, inspirar aliados e confundir inimigos.",
    hitDie: "d8", primaryAttribute: "cha",
    initialHp: 12, hpPerLevel: 3, initialMana: 4, manaPerLevel: 4,
    fixedSkills: ["Atuação", "Reflexos"],
    classSkills: ["Acrobacia", "Cavalgar", "Conhecimento", "Diplomacia", "Enganação", "Furtividade", "Iniciativa", "Intuição", "Investigação", "Jogatina", "Ladinagem", "Luta", "Misticismo", "Nobreza", "Percepção", "Pontaria", "Vontade"],
    flexibleSkillChoices: 6,
    initialEquipment: ["Espada Curta", "Roupa de Artista", "Instrumento Musical", "Mochila"],
    proficiencies: { weapons: ["Simples", "Marciais"], armors: ["Leve"], savingThrows: ["dex", "cha"] },
    levelFeatures: {},
  },
  {
    name: "Bucaneiro",
    description: "Aventureiro dos mares e rios — pirata, corsário ou marinheiro que luta com audácia e esperteza.",
    hitDie: "d8", primaryAttribute: "cha",
    initialHp: 16, hpPerLevel: 4, initialMana: 3, manaPerLevel: 3,
    fixedSkills: ["Luta", "Reflexos"],
    classSkills: ["Acrobacia", "Atletismo", "Atuação", "Enganação", "Fortitude", "Furtividade", "Iniciativa", "Intimidação", "Jogatina", "Ofício", "Percepção", "Pilotagem", "Pontaria"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Espada Curta", "Traje de Viajante", "Mochila"],
    proficiencies: { weapons: ["Simples", "Marciais"], armors: ["Leve"], savingThrows: ["dex", "cha"] },
    levelFeatures: {},
  },
  {
    name: "Caçador",
    description: "Especialista em sobrevivência nos ermos, que estuda, persegue e mata suas presas com paciência e astúcia.",
    hitDie: "d8", primaryAttribute: "wis",
    initialHp: 16, hpPerLevel: 4, initialMana: 4, manaPerLevel: 4,
    fixedSkills: ["Luta", "Sobrevivência"],
    classSkills: ["Adestramento", "Atletismo", "Cavalgar", "Cura", "Fortitude", "Furtividade", "Iniciativa", "Investigação", "Ofício", "Percepção", "Pontaria", "Reflexos"],
    flexibleSkillChoices: 6,
    initialEquipment: ["Arco Curto", "Flechas (20)", "Couro Batido", "Mochila"],
    proficiencies: { weapons: ["Simples", "Marciais"], armors: ["Leve"], savingThrows: ["dex", "wis"] },
    levelFeatures: {},
  },
  {
    name: "Cavaleiro",
    description: "Combatente nobre e honrado, herdeiro da tradição da cavalaria, que defende os inocentes por juramento.",
    hitDie: "d10", primaryAttribute: "str",
    initialHp: 20, hpPerLevel: 5, initialMana: 3, manaPerLevel: 3,
    fixedSkills: ["Fortitude", "Luta"],
    classSkills: ["Adestramento", "Atletismo", "Cavalgar", "Diplomacia", "Guerra", "Iniciativa", "Intimidação", "Nobreza", "Percepção", "Vontade"],
    flexibleSkillChoices: 2,
    initialEquipment: ["Espada Longa", "Cota de Malha", "Escudo Leve", "Mochila"],
    proficiencies: { weapons: ["Simples", "Marciais"], armors: ["Leve", "Pesada"], savingThrows: ["str", "con"] },
    levelFeatures: {},
  },
  {
    name: "Clérigo",
    description: "Sacerdote devoto que canaliza o poder de uma divindade para curar aliados e combater os inimigos da fé.",
    hitDie: "d8", primaryAttribute: "wis",
    initialHp: 16, hpPerLevel: 4, initialMana: 5, manaPerLevel: 5,
    fixedSkills: ["Religião", "Vontade"],
    classSkills: ["Conhecimento", "Cura", "Diplomacia", "Fortitude", "Iniciativa", "Intuição", "Luta", "Misticismo", "Nobreza", "Ofício", "Percepção"],
    flexibleSkillChoices: 2,
    initialEquipment: ["Maça", "Cota de Malha", "Símbolo Sagrado", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve", "Pesada"], savingThrows: ["wis", "cha"] },
    levelFeatures: {},
  },
  {
    name: "Druida",
    description: "Guardião da natureza devotado a Allihanna, Megalokk ou Oceano, capaz de se transformar em animais.",
    hitDie: "d8", primaryAttribute: "wis",
    initialHp: 16, hpPerLevel: 4, initialMana: 4, manaPerLevel: 4,
    fixedSkills: ["Sobrevivência", "Vontade"],
    classSkills: ["Adestramento", "Atletismo", "Cavalgar", "Conhecimento", "Cura", "Fortitude", "Iniciativa", "Intuição", "Luta", "Misticismo", "Ofício", "Percepção", "Religião"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Cajado", "Roupa Comum", "Símbolo Sagrado", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve"], savingThrows: ["wis", "con"] },
    levelFeatures: {},
  },
  {
    name: "Guerreiro",
    description: "O combatente mais versátil de Arton, mestre de armas e armaduras através de disciplina e treino incessante.",
    hitDie: "d10", primaryAttribute: "str",
    initialHp: 20, hpPerLevel: 5, initialMana: 3, manaPerLevel: 3,
    fixedSkills: ["Fortitude", "Luta"],
    classSkills: ["Adestramento", "Atletismo", "Cavalgar", "Guerra", "Iniciativa", "Intimidação", "Ofício", "Percepção", "Pontaria", "Reflexos"],
    flexibleSkillChoices: 2,
    initialEquipment: ["Espada Longa", "Escudo Leve", "Cota de Malha", "Mochila"],
    proficiencies: { weapons: ["Simples", "Marciais"], armors: ["Leve", "Pesada"], savingThrows: ["str", "con"] },
    levelFeatures: {},
  },
  {
    name: "Inventor",
    description: "Engenheiro e alquimista raro que confia na ciência — ofício, mecânica e engenhocas — para resolver qualquer problema.",
    hitDie: "d6", primaryAttribute: "int",
    initialHp: 12, hpPerLevel: 3, initialMana: 4, manaPerLevel: 4,
    fixedSkills: ["Ofício", "Vontade"],
    classSkills: ["Conhecimento", "Cura", "Diplomacia", "Fortitude", "Iniciativa", "Investigação", "Luta", "Misticismo", "Pilotagem", "Percepção", "Pontaria"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Faca", "Couro Reforçado", "Ferramentas de Artífice", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve"], savingThrows: ["con", "int"] },
    levelFeatures: {},
  },
  {
    name: "Ladino",
    description: "O mais esperto, discreto e malandro dos heróis, especializado em furtividade, ladinagem e golpes certeiros.",
    hitDie: "d8", primaryAttribute: "dex",
    initialHp: 12, hpPerLevel: 3, initialMana: 4, manaPerLevel: 4,
    fixedSkills: ["Ladinagem", "Reflexos"],
    classSkills: ["Acrobacia", "Atletismo", "Atuação", "Cavalgar", "Conhecimento", "Diplomacia", "Enganação", "Furtividade", "Iniciativa", "Intimidação", "Intuição", "Investigação", "Jogatina", "Luta", "Ofício", "Percepção", "Pilotagem", "Pontaria"],
    flexibleSkillChoices: 8,
    initialEquipment: ["Adaga", "Adaga", "Armadura de Couro", "Ferramentas de Ladrão", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve"], savingThrows: ["dex", "int"] },
    levelFeatures: {},
  },
  {
    name: "Lutador",
    description: "Especialista em combate desarmado que enfrenta a morte com as próprias mãos, sem proteção nem armas.",
    hitDie: "d10", primaryAttribute: "str",
    initialHp: 20, hpPerLevel: 5, initialMana: 3, manaPerLevel: 3,
    fixedSkills: ["Fortitude", "Luta"],
    classSkills: ["Acrobacia", "Adestramento", "Atletismo", "Enganação", "Furtividade", "Iniciativa", "Intimidação", "Ofício", "Percepção", "Pontaria", "Reflexos"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Roupa Comum", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve"], savingThrows: ["str", "con"] },
    levelFeatures: {},
  },
  {
    name: "Nobre",
    description: "Herói de linhagem prestigiada, com recursos, educação e contatos sociais que a maioria dos aventureiros não tem.",
    hitDie: "d8", primaryAttribute: "cha",
    initialHp: 16, hpPerLevel: 4, initialMana: 4, manaPerLevel: 4,
    fixedSkills: ["Nobreza", "Vontade"],
    classSkills: ["Adestramento", "Atletismo", "Atuação", "Cavalgar", "Conhecimento", "Diplomacia", "Enganação", "Guerra", "Iniciativa", "Intimidação", "Intuição", "Jogatina", "Luta", "Misticismo", "Ofício", "Percepção", "Pontaria", "Reflexos"],
    flexibleSkillChoices: 8,
    initialEquipment: ["Roupa Fina", "Adaga", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve"], savingThrows: ["cha", "wis"] },
    levelFeatures: {},
  },
  {
    name: "Paladino",
    description: "Soldado a serviço do bem e da justiça, campeão divino escolhido pelos deuses para defender os inocentes.",
    hitDie: "d10", primaryAttribute: "cha",
    initialHp: 20, hpPerLevel: 5, initialMana: 3, manaPerLevel: 3,
    fixedSkills: ["Luta", "Vontade"],
    classSkills: ["Adestramento", "Atletismo", "Cavalgar", "Cura", "Diplomacia", "Fortitude", "Guerra", "Iniciativa", "Intuição", "Nobreza", "Percepção", "Religião"],
    flexibleSkillChoices: 2,
    initialEquipment: ["Espada Longa", "Cota de Malha", "Escudo Leve", "Símbolo Sagrado", "Mochila"],
    proficiencies: { weapons: ["Simples", "Marciais"], armors: ["Leve", "Pesada"], savingThrows: ["wis", "cha"] },
    levelFeatures: {},
  },

  // ── Heróis de Arton (1 classe nova + 14 variantes) ───────────
  // Estrutura (PV/PM/perícias/proficiências) fiel ao livro; a progressão
  // de habilidades por nível ainda não está no motor de grants — ver
  // src/lib/data/classes/*.ts (completeness: "partial") e PROBLEMS.md.
  {
    name: "Treinador",
    description: "Mestre das criaturas ferais que compartilham Arton com os povos humanoides. Convoca e comanda animais, monstros e outras feras como combatentes, montarias ou mascotes, guiando-os em combate com seu Carisma.",
    hitDie: "d6", primaryAttribute: "cha",
    initialHp: 12, hpPerLevel: 3, initialMana: 4, manaPerLevel: 4,
    fixedSkills: ["Adestramento", "Vontade"],
    classSkills: ["Atletismo", "Cavalgar", "Diplomacia", "Guerra", "Iniciativa", "Intimidação", "Intuição", "Luta", "Ofício", "Percepção", "Pontaria", "Reflexos", "Religião", "Sobrevivência"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Rede de Caça", "Roupa de Viajante", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve"], savingThrows: ["cha", "wis"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Alquimista",
    description: "Inventor que busca a transcendência espiritual através da alquimia: cada preparado carrega um componente místico capaz de afetar a alma de quem o usa. Variante de Inventor com Ofício inicial em alquimista.",
    hitDie: "d6", primaryAttribute: "int",
    initialHp: 12, hpPerLevel: 3, initialMana: 4, manaPerLevel: 4,
    fixedSkills: ["Ofício", "Vontade"],
    classSkills: ["Conhecimento", "Cura", "Diplomacia", "Fortitude", "Iniciativa", "Investigação", "Luta", "Misticismo", "Pilotagem", "Percepção", "Pontaria"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Kit de Alquimista", "Couro Reforçado", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve"], savingThrows: ["con", "int"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Atleta",
    description: "Aventureiro que cultiva o próprio corpo ao limite — corre, salta e nada além de qualquer rival, erguendo pesos impressionantes sem depender de técnicas de luta. Variante de Lutador focada em proezas físicas.",
    hitDie: "d10", primaryAttribute: "str",
    initialHp: 20, hpPerLevel: 5, initialMana: 3, manaPerLevel: 3,
    fixedSkills: ["Atletismo", "Luta"],
    classSkills: ["Acrobacia", "Adestramento", "Cavalgar", "Cura", "Fortitude", "Iniciativa", "Intimidação", "Ofício", "Percepção", "Pilotagem", "Pontaria", "Reflexos"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Roupa de Ginástica", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve"], savingThrows: ["str", "con"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Burguês",
    description: "Aventureiro que, como o nobre, usa sua posição social para inspirar e liderar — mas em vez de brasões e linhagem, negocia e compra o que deseja. Variante de Nobre movida a poder econômico.",
    hitDie: "d8", primaryAttribute: "cha",
    initialHp: 12, hpPerLevel: 3, initialMana: 4, manaPerLevel: 4,
    fixedSkills: ["Diplomacia", "Vontade"],
    classSkills: ["Adestramento", "Atuação", "Cavalgar", "Conhecimento", "Enganação", "Fortitude", "Guerra", "Iniciativa", "Intimidação", "Intuição", "Investigação", "Jogatina", "Luta", "Nobreza", "Ofício", "Percepção", "Pontaria"],
    flexibleSkillChoices: 6,
    initialEquipment: ["Roupa Fina", "Bolsa de Moedas", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve"], savingThrows: ["cha", "wis"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Duelista",
    description: "O mais austero e honrado dos bucaneiros: um esgrimista que troca o mar por salões de baile e ruelas de capitais, sempre pronto para um duelo por uma grande causa. Variante de Bucaneiro focada em combate individual.",
    hitDie: "d8", primaryAttribute: "cha",
    initialHp: 16, hpPerLevel: 4, initialMana: 3, manaPerLevel: 3,
    fixedSkills: ["Luta", "Reflexos"],
    classSkills: ["Acrobacia", "Atletismo", "Atuação", "Diplomacia", "Fortitude", "Iniciativa", "Intimidação", "Luta", "Ofício", "Percepção", "Pilotagem", "Pontaria"],
    flexibleSkillChoices: 2,
    initialEquipment: ["Espada Curta", "Traje de Viajante", "Mochila"],
    proficiencies: { weapons: ["Simples", "Marciais"], armors: ["Leve"], savingThrows: ["dex", "cha"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Ermitão",
    description: "O mais radical dos druidas: recluso ao extremo, abandona a sociedade para guardar um local selvagem específico — um bosque, uma montanha, um vale — e só sai de seu sítio sagrado quando a natureza está em perigo.",
    hitDie: "d8", primaryAttribute: "wis",
    initialHp: 12, hpPerLevel: 3, initialMana: 4, manaPerLevel: 4,
    fixedSkills: ["Sobrevivência", "Vontade"],
    classSkills: ["Adestramento", "Atletismo", "Cavalgar", "Conhecimento", "Cura", "Fortitude", "Iniciativa", "Intuição", "Luta", "Misticismo", "Ofício", "Percepção", "Religião"],
    flexibleSkillChoices: 2,
    initialEquipment: ["Cajado", "Roupa Comum", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve"], savingThrows: ["wis", "con"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Inovador",
    description: "Guerreiro que rejeita tudo que já existe em combate: usa armas esquisitas, manobras complicadas e armaduras chamativas, tornando-se imprevisível — o mestre do inédito no campo de batalha.",
    hitDie: "d10", primaryAttribute: "str",
    initialHp: 20, hpPerLevel: 5, initialMana: 3, manaPerLevel: 3,
    fixedSkills: ["Acrobacia", "Luta"],
    classSkills: ["Adestramento", "Atletismo", "Conhecimento", "Fortitude", "Guerra", "Iniciativa", "Intimidação", "Investigação", "Luta", "Ofício", "Pontaria", "Reflexos"],
    flexibleSkillChoices: 2,
    initialEquipment: ["Arma Incomum", "Armadura Incomum", "Mochila"],
    proficiencies: { weapons: ["Simples", "Marciais"], armors: ["Leve", "Pesada"], savingThrows: ["str", "con"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Machado de Pedra",
    description: "O mais primitivo dos bárbaros de Arton: vem de comunidades sem contato com forasteiros, sem metalurgia ou agricultura, confiando em implementos de pedra e osso e na fúria mais pura para sobreviver.",
    hitDie: "d12", primaryAttribute: "str",
    initialHp: 24, hpPerLevel: 6, initialMana: 3, manaPerLevel: 3,
    fixedSkills: ["Fortitude", "Luta"],
    classSkills: ["Adestramento", "Atletismo", "Cavalgar", "Iniciativa", "Intimidação", "Ofício", "Percepção", "Pontaria", "Sobrevivência", "Vontade"],
    flexibleSkillChoices: 2,
    initialEquipment: ["Machadinha", "Tanga de Peles", "Mochila"],
    proficiencies: { weapons: [], armors: [], savingThrows: ["str", "con"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Magimarcialista",
    description: "Variante de bardo que funde treinamento marcial e magia destrutiva, abrindo mão de repertório de lendas, talento musical e furtividade em favor do combate.",
    hitDie: "d8", primaryAttribute: "cha",
    initialHp: 16, hpPerLevel: 4, initialMana: 4, manaPerLevel: 4,
    fixedSkills: ["Atuação", "Luta"],
    classSkills: ["Acrobacia", "Atletismo", "Cavalgar", "Conhecimento", "Diplomacia", "Enganação", "Fortitude", "Guerra", "Iniciativa", "Jogatina", "Misticismo", "Reflexos"],
    flexibleSkillChoices: 6,
    initialEquipment: ["Espada Curta", "Roupa de Artista", "Mochila"],
    proficiencies: { weapons: ["Simples", "Marciais"], armors: [], savingThrows: ["dex", "cha"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Necromante",
    description: "Arcanista que estuda a vida, a morte e todos os estados intermediários, acessando magia por meio de uma conexão com a morte.",
    hitDie: "d6", primaryAttribute: "int",
    initialHp: 8, hpPerLevel: 2, initialMana: 6, manaPerLevel: 6,
    fixedSkills: ["Misticismo", "Vontade"],
    classSkills: ["Conhecimento", "Cura", "Diplomacia", "Enganação", "Fortitude", "Iniciativa", "Intimidação", "Intuição", "Investigação", "Nobreza", "Ofício", "Percepção"],
    flexibleSkillChoices: 2,
    initialEquipment: ["Cajado", "Grimório", "Vestes de Mago", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve"], savingThrows: ["int", "wis"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Santo",
    description: "O mais altruísta dos paladinos, quase sem vontade própria, cuja Ladainha de Combate projeta uma aura escalável de bônus sobre si e aliados.",
    hitDie: "d10", primaryAttribute: "cha",
    initialHp: 20, hpPerLevel: 5, initialMana: 4, manaPerLevel: 4,
    fixedSkills: ["Religião", "Vontade"],
    classSkills: ["Adestramento", "Atletismo", "Conhecimento", "Cura", "Diplomacia", "Fortitude", "Guerra", "Iniciativa", "Intuição", "Luta", "Ofício", "Percepção"],
    flexibleSkillChoices: 2,
    initialEquipment: ["Espada Longa", "Cota de Malha", "Escudo Leve", "Símbolo Sagrado", "Mochila"],
    proficiencies: { weapons: ["Simples", "Marciais"], armors: ["Leve", "Pesada"], savingThrows: ["wis", "cha"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Seteiro",
    description: "Franco-atirador que faz do arco seu modo de vida, abrindo mão da ligação do caçador com os ermos por especialização total em arcos e bestas.",
    hitDie: "d8", primaryAttribute: "wis",
    initialHp: 16, hpPerLevel: 4, initialMana: 4, manaPerLevel: 4,
    fixedSkills: ["Pontaria", "Sobrevivência"],
    classSkills: ["Adestramento", "Atletismo", "Cavalgar", "Cura", "Fortitude", "Furtividade", "Iniciativa", "Investigação", "Luta", "Ofício", "Percepção", "Reflexos"],
    flexibleSkillChoices: 6,
    initialEquipment: ["Arco Curto", "Flechas (20)", "Couro Batido", "Mochila"],
    proficiencies: { weapons: ["Marciais"], armors: [], savingThrows: ["dex", "wis"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Usurpador",
    description: "Herege que aprendeu a roubar o poder milagroso dos deuses sem devoção, lançando magias divinas de qualquer origem por meio de um teste de Enganação.",
    hitDie: "d8", primaryAttribute: "cha",
    initialHp: 16, hpPerLevel: 4, initialMana: 5, manaPerLevel: 5,
    fixedSkills: ["Enganação", "Vontade"],
    classSkills: ["Atuação", "Conhecimento", "Cura", "Diplomacia", "Furtividade", "Iniciativa", "Intimidação", "Intuição", "Misticismo", "Nobreza", "Ofício", "Percepção", "Reflexos", "Religião"],
    flexibleSkillChoices: 2,
    initialEquipment: ["Adaga", "Roupa Comum", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve"], savingThrows: ["cha", "wis"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Vassalo",
    description: "Cavaleiro servo por natureza, vinculado a um suserano nobre, que ascende por uma hierarquia fixa de títulos — de pajem a imperador.",
    hitDie: "d10", primaryAttribute: "str",
    initialHp: 20, hpPerLevel: 5, initialMana: 3, manaPerLevel: 3,
    fixedSkills: ["Fortitude", "Luta"],
    classSkills: ["Adestramento", "Atletismo", "Cavalgar", "Diplomacia", "Guerra", "Iniciativa", "Intimidação", "Nobreza", "Percepção", "Vontade"],
    flexibleSkillChoices: 2,
    initialEquipment: ["Espada Longa", "Escudo Leve", "Mochila"],
    proficiencies: { weapons: ["Marciais"], armors: [], savingThrows: ["str", "con"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
  {
    name: "Ventanista",
    description: "O mais silencioso e galante dos ladinos, que troca força física por sutileza e uma capacidade de enganar tão afiada que simula magias de Encantamento e Ilusão.",
    hitDie: "d8", primaryAttribute: "dex",
    initialHp: 12, hpPerLevel: 3, initialMana: 4, manaPerLevel: 4,
    fixedSkills: ["Ladinagem", "Reflexos"],
    classSkills: ["Acrobacia", "Atletismo", "Atuação", "Cavalgar", "Conhecimento", "Diplomacia", "Enganação", "Furtividade", "Iniciativa", "Intimidação", "Intuição", "Investigação", "Jogatina", "Nobreza", "Ofício", "Percepção", "Pilotagem"],
    flexibleSkillChoices: 8,
    initialEquipment: ["Adaga", "Adaga", "Armadura de Couro", "Ferramentas de Ladrão", "Mochila"],
    proficiencies: { weapons: ["Simples"], armors: ["Leve"], savingThrows: ["dex", "int"] },
    levelFeatures: {},
    supplementSource: "Heróis de Arton",
  },
] as const;

export async function main() {
  console.log("🌱 Seedando banco de dados Tormenta20...");

  // ── Raças ─────────────────────────────────────────────────
  const raceResults = await Promise.all(
    RACES.map((race) =>
      prisma.race.upsert({
        where: { name: race.name },
        update: {
          description: race.description,
          strBonus: race.strBonus,
          dexBonus: race.dexBonus,
          conBonus: race.conBonus,
          intBonus: race.intBonus,
          wisBonus: race.wisBonus,
          chaBonus: race.chaBonus,
          flexibleAttrCount: race.flexibleAttrCount,
          restrictedAttrs: [...race.restrictedAttrs],
          specialAbilities: race.specialAbilities,
          supplementSource: (race as { supplementSource?: string }).supplementSource ?? "Livro Básico",
          creatureType: (race as { creatureType?: string }).creatureType ?? "Humanoide",
          size: (race as { size?: string }).size ?? "Médio",
          isActive: true,
        },
        create: {
          name: race.name,
          description: race.description,
          strBonus: race.strBonus,
          dexBonus: race.dexBonus,
          conBonus: race.conBonus,
          intBonus: race.intBonus,
          wisBonus: race.wisBonus,
          chaBonus: race.chaBonus,
          flexibleAttrCount: race.flexibleAttrCount,
          restrictedAttrs: [...race.restrictedAttrs],
          specialAbilities: race.specialAbilities,
          supplementSource: (race as { supplementSource?: string }).supplementSource ?? "Livro Básico",
          creatureType: (race as { creatureType?: string }).creatureType ?? "Humanoide",
          size: (race as { size?: string }).size ?? "Médio",
        },
      })
    )
  );

  // ── Classes ───────────────────────────────────────────────
  const classResults = await Promise.all(
    CLASSES.map((cls) =>
      prisma.class.upsert({
        where: { name: cls.name },
        update: {
          description: cls.description,
          hitDie: cls.hitDie,
          primaryAttribute: cls.primaryAttribute,
          initialHp: cls.initialHp,
          hpPerLevel: cls.hpPerLevel,
          initialMana: cls.initialMana,
          manaPerLevel: cls.manaPerLevel,
          fixedSkills: [...cls.fixedSkills],
          classSkills: [...cls.classSkills],
          flexibleSkillChoices: cls.flexibleSkillChoices,
          initialEquipment: [...cls.initialEquipment],
          proficiencies: cls.proficiencies,
          levelFeatures: cls.levelFeatures,
          supplementSource: (cls as { supplementSource?: string }).supplementSource ?? "Livro Básico",
          isActive: true,
        },
        create: {
          name: cls.name,
          description: cls.description,
          hitDie: cls.hitDie,
          primaryAttribute: cls.primaryAttribute,
          initialHp: cls.initialHp,
          hpPerLevel: cls.hpPerLevel,
          initialMana: cls.initialMana,
          manaPerLevel: cls.manaPerLevel,
          fixedSkills: [...cls.fixedSkills],
          classSkills: [...cls.classSkills],
          flexibleSkillChoices: cls.flexibleSkillChoices,
          initialEquipment: [...cls.initialEquipment],
          proficiencies: cls.proficiencies,
          levelFeatures: cls.levelFeatures,
          supplementSource: (cls as { supplementSource?: string }).supplementSource ?? "Livro Básico",
        },
      })
    )
  );

  // ── Deuses ────────────────────────────────────────────────
  const godResults = await Promise.all(
    GODS.map((god) =>
      prisma.god.upsert({
        where: { id: god.id },
        update: {
          name: god.name,
          description: god.description,
          domain: god.domain,
          supplementSource: "Livro Básico",
          isActive: true,
        },
        create: {
          id: god.id,
          name: god.name,
          description: god.description,
          domain: god.domain,
          supplementSource: "Livro Básico",
        },
      })
    )
  );

  // ── Poda: o que saiu do catálogo sai de circulação ────────
  // O upsert sozinho só ADICIONA — linha semeada por uma versão antiga do
  // catálogo (Mago, Monge, Patrulheiro…) ficava no banco para sempre. Desativa
  // em vez de apagar: personagem antigo pode referenciar a linha por FK, e as
  // queries de catálogo já filtram por isActive.
  const [racasPodadas, classesPodadas, deusesPodados] = await Promise.all([
    prisma.race.updateMany({
      where: { name: { notIn: RACES.map((r) => r.name) }, isActive: true },
      data: { isActive: false },
    }),
    prisma.class.updateMany({
      where: { name: { notIn: CLASSES.map((c) => c.name) }, isActive: true },
      data: { isActive: false },
    }),
    prisma.god.updateMany({
      where: { id: { notIn: GODS.map((g) => g.id) }, isActive: true },
      data: { isActive: false },
    }),
  ]);

  // ── Itens básicos ─────────────────────────────────────────
  await Promise.all([
    prisma.item.upsert({
      where: { id: "00000000-0000-0000-0000-000000000001" },
      update: {},
      create: {
        id: "00000000-0000-0000-0000-000000000001",
        name: "Espada Longa",
        description: "Uma espada de aço bem balanceada, padrão dos guerreiros de Arton.",
        itemType: "weapon", equipmentSlot: "mainHand",
        attackBonus: 1, damageDice: "1d8",
        properties: { weight: 2, value: 15, twoHanded: false },
        supplementSource: "Livro Básico",
      },
    }),
    prisma.item.upsert({
      where: { id: "00000000-0000-0000-0000-000000000002" },
      update: {},
      create: {
        id: "00000000-0000-0000-0000-000000000002",
        name: "Cota de Malha",
        description: "Armadura de anéis entrelaçados que oferece boa proteção.",
        itemType: "armor", equipmentSlot: "armor",
        acBonus: 6,
        properties: { weight: 15, value: 75, armorCategory: "medium" },
        supplementSource: "Livro Básico",
      },
    }),
    prisma.item.upsert({
      where: { id: "00000000-0000-0000-0000-000000000003" },
      update: {},
      create: {
        id: "00000000-0000-0000-0000-000000000003",
        name: "Anel da Força",
        description: "Um anel encantado que confere vigor sobrenatural ao portador.",
        itemType: "accessory", equipmentSlot: "ringLeft",
        strBonus: 2,
        properties: { weight: 0, value: 200, magical: true },
        supplementSource: "Livro Básico",
      },
    }),
    prisma.item.upsert({
      where: { id: "00000000-0000-0000-0000-000000000004" },
      update: {},
      create: {
        id: "00000000-0000-0000-0000-000000000004",
        name: "Botas da Agilidade",
        description: "Botas élficas que aprimoram a leveza dos movimentos.",
        itemType: "accessory", equipmentSlot: "boots",
        dexBonus: 2,
        properties: { weight: 0.5, value: 180, magical: true },
        supplementSource: "Livro Básico",
      },
    }),
    prisma.item.upsert({
      where: { id: "00000000-0000-0000-0000-000000000005" },
      update: {},
      create: {
        id: "00000000-0000-0000-0000-000000000005",
        name: "Poção de Cura",
        description: "Um frasco de líquido vermelho que restaura 2d4+2 pontos de vida.",
        itemType: "consumable",
        properties: { weight: 0.5, value: 50, healDice: "2d4+2" },
        supplementSource: "Livro Básico",
      },
    }),
  ]);

  console.log("✅ Seed completo!");
  console.log(`   ${raceResults.length} raças | ${classResults.length} classes | ${godResults.length} deuses | 5 itens`);
  if (racasPodadas.count || classesPodadas.count || deusesPodados.count) {
    console.log(
      `   podadas: ${racasPodadas.count} raças | ${classesPodadas.count} classes | ${deusesPodados.count} deuses (isActive=false)`
    );
  }
}

// So semeia quando executado direto (npm run db:seed). Importar o modulo — para
// gerar SQL a partir do catalogo, ou num teste — nao pode disparar escrita.
if (process.argv[1]?.includes("seed.ts")) {
  main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
}
