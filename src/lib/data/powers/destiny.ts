// ============================================================
// PODERES DE DESTINO — Tormenta20 JDA (livro básico, cap. 05)
// ============================================================
// Ver nota de modelagem em combat.ts: bônus passivos numéricos viram Grant[]
// real; mecânicas sem grant type hoje (escolher 10, escalas por nível,
// substituir Carisma/Constituição em PV) ficam como flag `ability`.

import type { Power } from "../../../types/powers";
import { ALL_SKILLS } from "../../../types/grants";

export const DESTINY_POWERS: Power[] = [
  {
    id: "acrobatico",
    name: "Acrobático",
    description:
      "Você pode usar sua Destreza em vez de Força em testes de Atletismo. Terreno difícil não reduz seu deslocamento nem o impede de realizar investidas.",
    category: "destiny",
    prerequisites: [{ type: "attribute", attr: "dex", min: 2 }],
    grants: [
      { type: "attributeSwap", scope: { kind: "skill", skill: "Atletismo" }, from: "str", to: "dex" },
      // ponytail: ignorar terreno difícil/permitir investida — sem grant type; flag.
      { type: "ability", abilityId: "acrobatico" },
    ],
  },
  {
    id: "ao-sabor-do-destino",
    name: "Ao Sabor do Destino",
    description:
      "Você abre mão de usar itens mágicos. Em troca, ganha bônus crescentes por nível (perícia, Defesa, dano, atributo) que não se acumulam no mesmo alvo duas vezes. Perde o benefício até o fim da aventura se usar voluntariamente um item mágico (exceto poções).",
    category: "destiny",
    prerequisites: [{ type: "level", min: 5 }],
    // ponytail: progressão por nível + gating por não-uso de itens mágicos — flag.
    grants: [{ type: "ability", abilityId: "ao-sabor-do-destino" }],
  },
  {
    id: "aparencia-inofensiva",
    name: "Aparência Inofensiva",
    description:
      "A primeira criatura inteligente (Int 3+) que atacar você em uma cena deve passar em Vontade (CD Car) ou perde a ação. Uma vez por cena.",
    category: "destiny",
    prerequisites: [{ type: "attribute", attr: "cha", min: 1 }],
    grants: [{ type: "ability", abilityId: "aparencia-inofensiva" }],
  },
  {
    id: "atletico",
    name: "Atlético",
    description: "Você recebe +2 em Atletismo e +3m em seu deslocamento.",
    category: "destiny",
    prerequisites: [{ type: "attribute", attr: "str", min: 2 }],
    grants: [
      { type: "skillBonus", skill: "Atletismo", value: 2 },
      { type: "movement", mode: "walk", value: 3, kind: "bonus" },
    ],
  },
  {
    id: "atraente",
    name: "Atraente",
    description:
      "Você recebe +2 em testes de perícias baseadas em Carisma (Diplomacia, Enganação, Intimidação, Atuação) contra criaturas que possam se sentir fisicamente atraídas por você.",
    category: "destiny",
    prerequisites: [{ type: "attribute", attr: "cha", min: 1 }],
    // ponytail: bônus condicionado à atração do alvo — situacional, sem condição modelada; flag.
    grants: [{ type: "ability", abilityId: "atraente" }],
  },
  {
    id: "comandar",
    name: "Comandar",
    description:
      "Você pode gastar uma ação de movimento e 1 PM para gritar ordens a aliados em alcance médio: +1 em testes de perícia até o fim da cena.",
    category: "destiny",
    prerequisites: [{ type: "attribute", attr: "cha", min: 1 }],
    grants: [{ type: "ability", abilityId: "comandar" }],
  },
  {
    id: "costas-largas",
    name: "Costas Largas",
    description:
      "Seu limite de carga aumenta em 5 espaços e você pode se beneficiar de um item vestido adicional.",
    category: "destiny",
    prerequisites: [
      { type: "attribute", attr: "con", min: 1 },
      { type: "attribute", attr: "str", min: 1 },
    ],
    // ponytail: "um item vestido adicional" segue sem grant (o paper-doll tem
    // slots fixos); os +5 espaços agora são reais.
    grants: [
      { type: "carryCapacity", value: 5 },
      { type: "ability", abilityId: "costas-largas" },
    ],
  },
  {
    id: "foco-em-pericia",
    name: "Foco em Perícia",
    // "várias vezes para perícias diferentes": sem o marcador, o picker
    // travava o card como "já adquirido" depois da primeira escolha.
    repeatable: true,
    description:
      "Escolha uma perícia. Ao testá-la, pode gastar 1 PM para rolar dois dados e usar o melhor. Não pode ser aplicado em Luta ou Pontaria (veja Foco em Arma). Pode ser escolhido várias vezes para perícias diferentes.",
    category: "destiny",
    prerequisites: [],
    grants: [
      {
        type: "choice",
        choiceId: "foco-em-pericia:alvo",
        pick: 1,
        options: [],
        query: { entity: "skill", exclude: ["Luta", "Pontaria"] },
      },
    ],
  },
  {
    id: "inventario-organizado",
    name: "Inventário Organizado",
    description:
      "Você soma sua Inteligência no limite de espaços que pode carregar. Itens muito leves ou pequenos (meio espaço) ocupam 1/4 de espaço para você.",
    category: "destiny",
    prerequisites: [{ type: "attribute", attr: "int", min: 1 }],
    // ponytail: a fração de espaço dos itens leves segue sem grant; o
    // "+Inteligência no limite de espaços" agora é real.
    grants: [
      { type: "carryCapacity", value: { attr: "int" } },
      { type: "ability", abilityId: "inventario-organizado" },
    ],
  },
  {
    id: "investigador",
    name: "Investigador",
    description: "Você recebe +2 em Investigação e soma sua Inteligência em Intuição.",
    category: "destiny",
    prerequisites: [{ type: "attribute", attr: "int", min: 1 }],
    grants: [
      { type: "skillBonus", skill: "Investigação", value: 2 },
      // ponytail: somar INT (não um valor fixo) em Intuição — skillBonus.value:Scaled
      // não tem forma "modificador de outro atributo"; flag parcial.
      { type: "ability", abilityId: "investigador" },
    ],
  },
  {
    id: "lobo-solitario",
    name: "Lobo Solitário",
    description:
      "Você recebe +1 em testes de perícia e +1 na Defesa se estiver sem nenhum aliado em alcance curto. Não sofre penalidade por usar Cura em si mesmo.",
    category: "destiny",
    prerequisites: [],
    // ponytail: a isenção de penalidade em Cura em si mesmo segue na flag.
    grants: [
      { type: "conditional", when: "sem-aliados-por-perto", grants: [
        { type: "skillBonus", skill: ALL_SKILLS, value: 1 },
        { type: "defense", value: 1 },
      ] },
      { type: "ability", abilityId: "lobo-solitario" },
    ],
  },
  {
    id: "medicina",
    name: "Medicina",
    description:
      "Você pode gastar uma ação completa para um teste de Cura (CD 15) numa criatura: se passar, ela recupera 1d6 PV, mais 1d6 a cada 5 pontos que exceder a CD. Uma vez por dia por criatura.",
    category: "destiny",
    prerequisites: [
      { type: "attribute", attr: "wis", min: 1 },
      { type: "skill", skillId: "Cura" },
    ],
    grants: [{ type: "ability", abilityId: "medicina" }],
  },
  {
    id: "parceiro",
    name: "Parceiro",
    description:
      "Você possui um parceiro animal ou humanoide (aliado iniciante de um tipo à sua escolha) que o acompanha em aventuras.",
    category: "destiny",
    prerequisites: [
      { type: "skillAnyOf", skillIds: ["Adestramento", "Diplomacia"] },
      { type: "level", min: 6 },
    ],
    grants: [{ type: "ability", abilityId: "parceiro" }],
  },
  {
    id: "sentidos-agucados",
    name: "Sentidos Aguçados",
    description:
      "Você recebe +2 em Percepção, não fica desprevenido contra inimigos que não possa ver e pode rolar novamente a chance de falha ao errar por camuflagem.",
    category: "destiny",
    prerequisites: [
      { type: "attribute", attr: "wis", min: 1 },
      { type: "skill", skillId: "Percepção" },
    ],
    grants: [
      { type: "skillBonus", skill: "Percepção", value: 2 },
      { type: "ability", abilityId: "sentidos-agucados" },
    ],
  },
  {
    id: "sortudo",
    name: "Sortudo",
    description: "Você pode gastar 3 PM para rolar novamente um teste recém realizado. Apenas uma vez por teste.",
    category: "destiny",
    prerequisites: [],
    grants: [{ type: "ability", abilityId: "sortudo" }],
  },
  {
    id: "surto-heroico",
    name: "Surto Heroico",
    description:
      "Uma vez por rodada, você pode gastar 5 PM para realizar uma ação padrão ou de movimento adicional.",
    category: "destiny",
    prerequisites: [],
    grants: [{ type: "ability", abilityId: "surto-heroico" }],
  },
  {
    id: "torcida",
    name: "Torcida",
    description:
      "Você recebe +2 em testes de perícia e +2 na Defesa quando tem a torcida a seu favor (criaturas em alcance médio torcendo por você).",
    category: "destiny",
    prerequisites: [{ type: "attribute", attr: "cha", min: 1 }],
    grants: [
      { type: "conditional", when: "com-torcida", grants: [
        { type: "skillBonus", skill: ALL_SKILLS, value: 2 },
        { type: "defense", value: 2 },
      ] },
    ],
  },
  {
    id: "treinamento-em-pericia",
    name: "Treinamento em Perícia",
    repeatable: true,
    description:
      "Você se torna treinado em uma perícia à sua escolha. Pode ser escolhido várias vezes para perícias diferentes.",
    category: "destiny",
    prerequisites: [],
    grants: [
      { type: "choice", choiceId: "treinamento-em-pericia:alvo", pick: 1, options: [], query: { entity: "skill" } },
    ],
  },
  {
    id: "vontade-de-ferro",
    name: "Vontade de Ferro",
    description: "Você recebe +1 PM para cada dois níveis de personagem e +2 em Vontade.",
    category: "destiny",
    prerequisites: [{ type: "attribute", attr: "wis", min: 1 }],
    grants: [
      { type: "skillBonus", skill: "Vontade", value: 2 },
      // ponytail: "+1 PM a cada 2 níveis" — Scaled só tem porNivel (divisor 1), sem
      // porNivel fracionado/divisor-N; flag até o engine ganhar essa forma.
      { type: "ability", abilityId: "vontade-de-ferro" },
    ],
  },
  // Pré-existente no catálogo antes deste cutover — não está nos capítulos de
  // Poderes Gerais do livro básico fornecidos (possível homebrew); preservado.
  {
    id: "bravura",
    name: "Bravura",
    description:
      "Você é imune a efeitos de Medo. Aliados a até 9m de você recebem +2 em testes contra Medo.",
    category: "destiny",
    prerequisites: [],
    grants: [{ type: "ability", abilityId: "bravura" }],
  },
];
