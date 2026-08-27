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

  // ─────────────────────────────────────────────────────────
  // Heróis de Arton, cap. 02 — Poderes de Destino
  // ─────────────────────────────────────────────────────────
  {
    id: "alma-livre",
    name: "Alma Livre",
    description:
      "Escolha uma classe. Você pode escolher um poder dessa classe como se pertencesse a ela (para efeitos de nível na classe desse poder, considere seu nível de personagem −4). Note que você não recebe o poder, apenas o direito de escolhê-lo mais tarde.",
    category: "destiny",
    prerequisites: [],
    // ponytail: o poder não CONCEDE nada — só abre o direito de escolher, mais
    // tarde, um poder de outra classe com nível efetivo −4. Um `choice` aqui
    // entregaria o poder na hora (errado) e o motor ainda não tem o conceito de
    // "nível efetivo por classe" para o gating. Flag.
    grants: [{ type: "ability", abilityId: "alma-livre" }],
  },
  {
    id: "andarilho-urbano",
    name: "Andarilho Urbano",
    description:
      "Nas tavernas mais sujas e nos becos mais escuros você está em casa. Se estiver em uma cidade, você recebe +2 na Defesa, em Enganação e em Investigação.",
    category: "destiny",
    prerequisites: [],
    grants: [
      {
        type: "conditional",
        when: "em-cidade",
        grants: [
          { type: "defense", value: 2 },
          { type: "skillBonus", skill: "Enganação", value: 2 },
          { type: "skillBonus", skill: "Investigação", value: 2 },
        ],
      },
    ],
  },
  {
    id: "caricias-revigorantes",
    name: "Carícias Revigorantes",
    description:
      "Você pode gastar 1 minuto e 2 PM para recuperar 2d4 PM de uma criatura adjacente. Uma mesma criatura só pode receber os benefícios deste poder uma vez por dia.",
    category: "destiny",
    prerequisites: [
      { type: "attribute", attr: "cha", min: 2 },
      { type: "power", powerId: "seducao-lasciva" },
    ],
    // ponytail: cura de PM em OUTRA criatura — a ficha modela recursos do
    // próprio personagem, não transferência entre fichas. Flag.
    grants: [{ type: "ability", abilityId: "caricias-revigorantes" }],
  },
  {
    id: "diligente",
    name: "Diligente",
    description:
      "Você pode gastar uma ação de movimento para se concentrar na tarefa à frente. Se fizer isso, recebe +2 em um teste de perícia (exceto testes de ataque) que exija no máximo uma ação completa e seja realizado até o fim do seu próximo turno.",
    category: "destiny",
    prerequisites: [],
    // ponytail: bônus de UM teste, comprado com ação — não é bônus persistente
    // na ficha nem toggle de cena. Flag.
    grants: [{ type: "ability", abilityId: "diligente" }],
  },
  {
    id: "foco-em-habilidade",
    name: "Foco em Habilidade",
    repeatable: true,
    description:
      "Escolha uma habilidade. A CD para resistir a essa habilidade aumenta em +2. Você pode escolher este poder outras vezes para habilidades diferentes. Este poder não pode ser aplicado a magias.",
    category: "destiny",
    prerequisites: [],
    // ponytail: mesmo teto de Foco em Perícia/Foco em Magia — a CD de uma
    // habilidade específica não é um número que a ficha calcule hoje, e não há
    // query `entity: "ability"` para registrar o alvo. Flag.
    grants: [{ type: "ability", abilityId: "foco-em-habilidade" }],
  },
  {
    id: "grandao",
    name: "Grandão",
    description:
      "Você conta como uma categoria de tamanho maior para propósitos do modificador de Furtividade e manobras, espaço ocupado e alcance natural. Além disso, seu limite de carga aumenta em 5 espaços.",
    category: "destiny",
    prerequisites: [{ type: "attribute", attr: "con", min: 2 }],
    grants: [
      { type: "carryCapacity", value: 5 },
      // ponytail: "conta como uma categoria maior" muda tamanho SÓ para
      // Furtividade/manobras/espaço/alcance — o tamanho real (Defesa, PV, arma)
      // continua o mesmo, e o motor tem um único `size`. Flag.
      { type: "ability", abilityId: "grandao" },
    ],
  },
  {
    id: "heroi-dos-sete-instrumentos",
    name: "Herói dos Sete Instrumentos",
    description:
      "Você recebe um bônus de +1 em testes de perícias nas quais não é treinado. No 7º nível esse bônus aumenta para +2 e, no 15º nível, aumenta para +3.",
    category: "destiny",
    prerequisites: [],
    grants: [
      {
        type: "skillBonus",
        skill: ALL_SKILLS,
        onlyUntrained: true,
        value: { byLevel: [{ min: 1, value: 1 }, { min: 7, value: 2 }, { min: 15, value: 3 }] },
      },
    ],
  },
  {
    id: "impostor",
    name: "Impostor",
    description:
      "Uma vez por cena, quando faz um teste de perícia que exija no máximo uma ação completa para ser realizado, você pode gastar 2 PM para usar Enganação no lugar dessa perícia.",
    category: "destiny",
    prerequisites: [
      { type: "attribute", attr: "cha", min: 3 },
      // ponytail: o livro pede Foco em Perícia (Enganação) — o pré-requisito
      // cobra o poder, mas a PERÍCIA escolhida nele não é inspecionável pelo
      // validador (a escolha vive em resolvedChoices, fora do ValidatorContext).
      { type: "power", powerId: "foco-em-pericia" },
    ],
    // ponytail: troca de perícia paga por uso, uma vez por cena — não é
    // attributeSwap (que é permanente e por atributo). Flag.
    grants: [{ type: "ability", abilityId: "impostor" }],
  },
  {
    id: "lideranca-inspiradora",
    name: "Liderança Inspiradora",
    description:
      "Você gasta uma ação padrão (em vez de completa) para posicionar seus capangas em combate. Além disso, uma vez por rodada, pode gastar uma ação livre para fazê-los movimentar-se ou causar dano.",
    category: "destiny",
    prerequisites: [{ type: "attribute", attr: "cha", min: 1 }],
    // ponytail: economia de ação sobre capangas — capangas não são entidades da
    // ficha. Flag.
    grants: [{ type: "ability", abilityId: "lideranca-inspiradora" }],
  },
  {
    id: "meditacao-autoafirmativa",
    name: "Meditação Autoafirmativa",
    description:
      "Você medita por 1 dia e escolhe um benefício (bônus em ataque, Defesa ou testes de resistência, treinamento em uma perícia ou o uso de um poder). No fim do dia, faça um teste de Carisma pela CD do benefício; se passar, você o adquire por uma semana ou até usar este poder novamente.",
    category: "destiny",
    prerequisites: [
      { type: "attribute", attr: "wis", min: 1 },
      { type: "attribute", attr: "cha", min: 1 },
      { type: "level", min: 5 },
    ],
    // ponytail: o benefício é escolhido POR SEMANA e depende de um teste feito
    // na mesa — não há como fixá-lo na ficha sem inventar um estado que o motor
    // não tem (buff temporário com validade). Flag.
    grants: [{ type: "ability", abilityId: "meditacao-autoafirmativa" }],
  },
  {
    id: "pose-assustadora",
    name: "Pose Assustadora",
    description:
      "Você recebe +2 em Intimidação e pode gastar 1 PM para assustar como uma ação de movimento.",
    category: "destiny",
    prerequisites: [
      { type: "attribute", attr: "cha", min: 1 },
      { type: "skill", skillId: "Intimidação" },
    ],
    grants: [
      { type: "skillBonus", skill: "Intimidação", value: 2 },
      // ponytail: reduzir a ação de assustar não tem grant type. Flag.
      { type: "ability", abilityId: "pose-assustadora" },
    ],
  },
  {
    id: "seducao-lasciva",
    name: "Sedução Lasciva",
    description:
      "Gastando alguns minutos de interação e 3 PM, faça um teste de Enganação oposto pela Vontade do alvo. Se vencer, o alvo fica enfeitiçado por 1 dia; se falhar, não pode mais tentar com esse alvo nessa cena.",
    category: "destiny",
    prerequisites: [
      { type: "attribute", attr: "cha", min: 1 },
      { type: "skill", skillId: "Enganação" },
    ],
    grants: [{ type: "ability", abilityId: "seducao-lasciva" }],
  },
  {
    id: "ventriloquismo",
    name: "Ventriloquismo",
    description:
      "Você pode gastar 1 PM para fazer sua voz parecer vir de outro lugar por 1 rodada. Se o uso gerar uma situação muito suspeita, faça um teste de Enganação oposto pela Intuição de quem está tentando enganar.",
    category: "destiny",
    prerequisites: [
      { type: "skill", skillId: "Atuação" },
      { type: "skill", skillId: "Enganação" },
    ],
    grants: [{ type: "ability", abilityId: "ventriloquismo" }],
  },
];
