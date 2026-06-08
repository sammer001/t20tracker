// ============================================================
// CATÁLOGO LOCAL DE FALLBACK (raças / classes / deuses)
// ============================================================
//
// Usado quando o banco (Supabase) está INACESSÍVEL — ex.: projeto free
// pausado por inatividade, ou desenvolvimento offline. Espelha o mesmo
// conteúdo de prisma/seed.ts, para a tela de criação renderizar sem o DB.
//
// Mantido em sincronia manual com o seed. IDs locais são estáveis
// (prefixo "local-") e servem apenas de chave de UI/seleção.

import type {
  RaceOption,
  ClassOption,
} from "../../components/character-sheet/CharacterSheet";

const SRC = "Livro Básico";

export const FALLBACK_RACES: RaceOption[] = [
  {
    id: "local-humano", name: "Humano",
    description:
      "Versáteis e adaptáveis, os humanos são a raça mais comum de Arton. Sua ambição e determinação os levam a todos os cantos do mundo.",
    strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 0,
    flexibleAttrCount: 3, restrictedAttrs: [], supplementSource: SRC,
  },
  {
    id: "local-anao", name: "Anão",
    description:
      "Robustos e determinados, os anões são conhecidos por sua resistência excepcional e habilidade artesanal incomparável.",
    strBonus: 0, dexBonus: 0, conBonus: 2, intBonus: 0, wisBonus: 1, chaBonus: -1,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: SRC,
  },
  {
    id: "local-dahllan", name: "Dahllan",
    description:
      "Protetoras da natureza, as dahllan são seres metade mulher, metade planta, com ligação profunda com a floresta.",
    strBonus: 0, dexBonus: 1, conBonus: 1, intBonus: 0, wisBonus: 1, chaBonus: 0,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: SRC,
  },
  {
    id: "local-elfo", name: "Elfo",
    description:
      "Graciosos e longevos, os elfos habitam as florestas de Arton há milênios. Sua ligação com a magia e a natureza é inata.",
    strBonus: 0, dexBonus: 2, conBonus: -1, intBonus: 1, wisBonus: 0, chaBonus: 0,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: SRC,
  },
  {
    id: "local-goblin", name: "Goblin",
    description:
      "Pequenos e astutos, os goblins sobrevivem com sua esperteza e velocidade, adaptando-se a qualquer situação.",
    strBonus: -1, dexBonus: 2, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 1,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: SRC,
  },
  {
    id: "local-lefou", name: "Lefou",
    description:
      "Marcados por um patrono das trevas, os lefou carregam o sangue de entidades malignas e poderes sombrios.",
    strBonus: 1, dexBonus: 0, conBonus: 0, intBonus: 1, wisBonus: 0, chaBonus: 0,
    flexibleAttrCount: 3, restrictedAttrs: ["cha"], supplementSource: SRC,
  },
  {
    id: "local-minotauro", name: "Minotauro",
    description:
      "Poderosos e imponentes, os minotauros são guerreiros natos com corpos de touro e mentes afiadas para o combate.",
    strBonus: 3, dexBonus: 0, conBonus: 1, intBonus: 0, wisBonus: 0, chaBonus: -1,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: SRC,
  },
  {
    id: "local-qareen", name: "Qareen",
    description:
      "Descendentes de djinn e gênios, os qareen possuem beleza sobrenatural e um toque de magia elemental no sangue.",
    strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 1, wisBonus: 0, chaBonus: 2,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: SRC,
  },
  {
    id: "local-golem", name: "Golem",
    description:
      "Construtos criados por magos antigos, os golens ganharam consciência. São feitos de pedra, metal ou madeira encantada.",
    strBonus: 2, dexBonus: 0, conBonus: 2, intBonus: 0, wisBonus: 0, chaBonus: -2,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: SRC,
  },
  {
    id: "local-hynne", name: "Hynne",
    description:
      "Pequenos e alegres, os hynne são conhecidos por sua sorte lendária e coragem desproporcional ao seu tamanho.",
    strBonus: -1, dexBonus: 2, conBonus: 0, intBonus: 0, wisBonus: 1, chaBonus: 0,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: SRC,
  },
  {
    id: "local-kliren", name: "Kliren",
    description:
      "Inventores e curiosos por natureza, os kliren são criaturas pequenas com uma mente brilhante para ciências e engenhocas.",
    strBonus: -1, dexBonus: 1, conBonus: 0, intBonus: 2, wisBonus: 0, chaBonus: 0,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: SRC,
  },
  {
    id: "local-medusa", name: "Medusa",
    description:
      "Seres com cabelos de serpente e um olhar que pode petrificar. Vivem em sociedades matriarcais isoladas.",
    strBonus: 0, dexBonus: 1, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 2,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: SRC,
  },
  {
    id: "local-osteon", name: "Osteon",
    description:
      "Mortos-vivos conscientes que mantiveram sua personalidade, buscando seu lugar num mundo que os teme.",
    strBonus: 0, dexBonus: 0, conBonus: 2, intBonus: 0, wisBonus: 1, chaBonus: -1,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: SRC,
  },
  {
    id: "local-sereia", name: "Sereia/Tritão",
    description:
      "Seres do mar profundo, com beleza sobrenatural e o dom da magia aquática. Adaptam-se na água e em terra.",
    strBonus: 0, dexBonus: 1, conBonus: 0, intBonus: 0, wisBonus: 1, chaBonus: 1,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: SRC,
  },
  {
    id: "local-silfide", name: "Sílfide",
    description:
      "Criaturas etéreas com asas de inseto, descendentes de espíritos do ar. Ágeis e caprichosas.",
    strBonus: -1, dexBonus: 2, conBonus: -1, intBonus: 1, wisBonus: 0, chaBonus: 1,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: SRC,
  },
  {
    id: "local-trog", name: "Trog",
    description:
      "Descendentes de dragões que perderam as asas, escamosos, com resistência extraordinária e um sopro elemental.",
    strBonus: 1, dexBonus: 0, conBonus: 2, intBonus: 0, wisBonus: 0, chaBonus: -1,
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: SRC,
  },
];

export const FALLBACK_CLASSES: ClassOption[] = [
  {
    id: "local-guerreiro", name: "Guerreiro",
    description: "Mestre das armas e armaduras, o guerreiro é o combatente mais versátil de Arton.",
    hitDie: "d10", primaryAttribute: "str",
    initialHp: 20, hpPerLevel: 5, initialMana: 0, manaPerLevel: 0,
    fixedSkills: ["Luta", "Fortitude"],
    classSkills: ["Acrobacia", "Adestramento", "Atletismo", "Cavalgar", "Guerra", "Iniciativa", "Intimidação", "Luta", "Fortitude", "Sobrevivência", "Vontade"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Espada Longa", "Escudo Leve", "Cota de Malha", "Mochila"],
    supplementSource: SRC,
  },
  {
    id: "local-mago", name: "Mago",
    description: "Estudioso das artes arcanas, o mago manipula a Tormenta para lançar magias devastadoras.",
    hitDie: "d6", primaryAttribute: "int",
    initialHp: 8, hpPerLevel: 2, initialMana: 5, manaPerLevel: 4,
    fixedSkills: ["Misticismo", "Vontade"],
    classSkills: ["Guerra", "Investigação", "Misticismo", "Nobreza", "Percepção", "Religião", "Vontade"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Cajado", "Grimório", "Vestes de Mago", "Mochila"],
    supplementSource: SRC,
  },
  {
    id: "local-ladino", name: "Ladino",
    description: "Ágil e sorrateiro, o ladino usa a astúcia para superar seus inimigos.",
    hitDie: "d8", primaryAttribute: "dex",
    initialHp: 12, hpPerLevel: 3, initialMana: 0, manaPerLevel: 0,
    fixedSkills: ["Furtividade", "Ladinagem"],
    classSkills: ["Acrobacia", "Atuação", "Diplomacia", "Enganação", "Furtividade", "Iniciativa", "Intimidação", "Investigação", "Jogatina", "Ladinagem", "Percepção", "Pilotagem"],
    flexibleSkillChoices: 6,
    initialEquipment: ["Adaga", "Adaga", "Armadura de Couro", "Mochila"],
    supplementSource: SRC,
  },
  {
    id: "local-barbaro", name: "Bárbaro",
    description: "Guerreiro selvagem que canaliza uma fúria ancestral para se tornar uma força da natureza no combate.",
    hitDie: "d12", primaryAttribute: "str",
    initialHp: 24, hpPerLevel: 6, initialMana: 0, manaPerLevel: 0,
    fixedSkills: ["Luta", "Fortitude"],
    classSkills: ["Acrobacia", "Adestramento", "Atletismo", "Fortitude", "Iniciativa", "Intimidação", "Luta", "Percepção", "Sobrevivência"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Machado Grande", "Roupa Comum", "Mochila"],
    supplementSource: SRC,
  },
  {
    id: "local-bardo", name: "Bardo",
    description: "Artista e aventureiro, o bardo usa música e palavras para inspirar aliados e confundir inimigos.",
    hitDie: "d8", primaryAttribute: "cha",
    initialHp: 12, hpPerLevel: 3, initialMana: 3, manaPerLevel: 3,
    fixedSkills: ["Atuação"],
    classSkills: ["Acrobacia", "Atletismo", "Atuação", "Diplomacia", "Enganação", "Iniciativa", "Investigação", "Jogatina", "Misticismo", "Nobreza", "Percepção", "Religião"],
    flexibleSkillChoices: 6,
    initialEquipment: ["Espada Curta", "Roupa de Artista", "Instrumento Musical", "Mochila"],
    supplementSource: SRC,
  },
  {
    id: "local-arcanista", name: "Arcanista",
    description: "Canal vivo para as energias da Tormenta, o arcanista lança magias movidas pela força bruta arcana.",
    hitDie: "d6", primaryAttribute: "int",
    initialHp: 8, hpPerLevel: 2, initialMana: 6, manaPerLevel: 5,
    fixedSkills: ["Misticismo"],
    classSkills: ["Diplomacia", "Enganação", "Iniciativa", "Investigação", "Misticismo", "Nobreza", "Percepção", "Religião"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Cajado", "Grimório", "Mochila"],
    supplementSource: SRC,
  },
  {
    id: "local-clerigo", name: "Clérigo",
    description: "Devoto de uma divindade, o clérigo canaliza o poder divino para curar aliados e destruir os servos do mal.",
    hitDie: "d8", primaryAttribute: "wis",
    initialHp: 12, hpPerLevel: 3, initialMana: 3, manaPerLevel: 3,
    fixedSkills: ["Religião", "Vontade"],
    classSkills: ["Atletismo", "Diplomacia", "Fortitude", "Iniciativa", "Intimidação", "Investigação", "Misticismo", "Percepção", "Religião", "Vontade"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Maça", "Cota de Malha", "Símbolo Sagrado", "Mochila"],
    supplementSource: SRC,
  },
  {
    id: "local-druida", name: "Druida",
    description: "Guardião da natureza que se transforma em animais e comanda as forças elementais.",
    hitDie: "d8", primaryAttribute: "wis",
    initialHp: 12, hpPerLevel: 3, initialMana: 3, manaPerLevel: 3,
    fixedSkills: ["Sobrevivência", "Vontade"],
    classSkills: ["Adestramento", "Atletismo", "Iniciativa", "Misticismo", "Percepção", "Religião", "Sobrevivência", "Vontade"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Cajado", "Roupa Comum", "Símbolo Sagrado", "Mochila"],
    supplementSource: SRC,
  },
  {
    id: "local-paladino", name: "Paladino",
    description: "Guerreiro sagrado que une a força do combate com o poder divino, protegendo inocentes e punindo ímpios.",
    hitDie: "d10", primaryAttribute: "str",
    initialHp: 20, hpPerLevel: 5, initialMana: 2, manaPerLevel: 2,
    fixedSkills: ["Luta", "Religião"],
    classSkills: ["Atletismo", "Cavalgar", "Diplomacia", "Fortitude", "Iniciativa", "Investigação", "Luta", "Percepção", "Religião", "Vontade"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Espada Longa", "Cota de Malha", "Escudo Leve", "Símbolo Sagrado"],
    supplementSource: SRC,
  },
  {
    id: "local-patrulheiro", name: "Patrulheiro",
    description: "Caçador experiente que domina o combate em terrenos selvagens e o rastreamento de presas.",
    hitDie: "d10", primaryAttribute: "dex",
    initialHp: 20, hpPerLevel: 5, initialMana: 2, manaPerLevel: 2,
    fixedSkills: ["Pontaria", "Sobrevivência"],
    classSkills: ["Acrobacia", "Adestramento", "Atletismo", "Cavalgar", "Furtividade", "Iniciativa", "Investigação", "Percepção", "Pontaria", "Sobrevivência"],
    flexibleSkillChoices: 6,
    initialEquipment: ["Arco Curto", "Flechas (20)", "Espada Curta", "Armadura de Couro", "Mochila"],
    supplementSource: SRC,
  },
  {
    id: "local-monge", name: "Monge",
    description: "Mestre das artes marciais que aproveita o ki interior para realizar proezas físicas e espirituais.",
    hitDie: "d8", primaryAttribute: "dex",
    initialHp: 12, hpPerLevel: 3, initialMana: 0, manaPerLevel: 0,
    fixedSkills: ["Luta", "Fortitude"],
    classSkills: ["Acrobacia", "Atletismo", "Fortitude", "Iniciativa", "Intuição", "Luta", "Percepção", "Religião", "Vontade"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Roupa Comum", "Mochila"],
    supplementSource: SRC,
  },
  {
    id: "local-inventor", name: "Inventor",
    description: "Engenheiro e alquimista que cria dispositivos mecânicos e poções para resolver qualquer problema.",
    hitDie: "d8", primaryAttribute: "int",
    initialHp: 12, hpPerLevel: 3, initialMana: 2, manaPerLevel: 2,
    fixedSkills: ["Investigação", "Ofício"],
    classSkills: ["Atletismo", "Diplomacia", "Enganação", "Guerra", "Iniciativa", "Investigação", "Misticismo", "Ofício", "Percepção"],
    flexibleSkillChoices: 4,
    initialEquipment: ["Faca", "Couro Reforçado", "Ferramentas de Artífice", "Mochila"],
    supplementSource: SRC,
  },
];

// Nota: divindades NÃO têm fallback aqui — o eixo de Devoção consome
// lib/data/divindades diretamente, sem depender do banco.
