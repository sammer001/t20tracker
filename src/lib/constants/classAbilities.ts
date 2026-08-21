// ============================================================
// TORMENTA20 — Habilidades de Classe (nível 1)
// Fonte: Tormenta20 Jogo do Ano, Capítulo 3 — Classes
// ============================================================
//
// O store guarda o ID de banco da classe (cuid), que não é estável
// entre ambientes. Assim como spells.ts (indexado por nome) e
// isDivineClass (match por nome), a chave estável aqui é o NOME da
// classe, normalizado para um slug sem acentos.

import type { EquipSlot } from "./items";
import type { SpellTradition } from "../../types/grants";

export type AbilityChoiceType = "text" | "skills" | "arcane-path" | "spell-schools";

export type ArcanePath = "bruxo" | "mago" | "feiticeiro";

// Escolha rica do Caminho do Arcanista: caminho + sub-escolha condicional.
// `focus` (Bruxo) e `lineage` (Feiticeiro) guardam o rótulo legível
// (ex.: "Cajado", "Rubra") — usado direto no nome do item e no resumo.
export interface ArcanePathChoiceData {
  path: ArcanePath;
  focus?: string;
  lineage?: string;
}

// Dados da sub-escolha salvos na store:
//   - "text"        → string única (ex.: "mago")
//   - "skills"      → lista de perícias (ex.: ["Furtividade", "Ladinagem"])
//   - "arcane-path" → objeto ArcanePathChoiceData
export type AbilityChoiceData = string | string[] | ArcanePathChoiceData;

// Registro de uma sub-escolha na store: os dados + o trancamento permanente.
// Uma vez `isFinalized = true`, a UI sela a escolha (sem mais edição).
export interface ClassAbilityChoice {
  data: AbilityChoiceData;
  isFinalized: boolean;
}

// Opção mutuamente exclusiva para escolhas do tipo "text" (radio/select).
// Cada caminho carrega sua própria descrição, exibida ao ser selecionado.
export interface AbilityChoiceOption {
  value: string;
  label: string;
  description: string;
}

export interface Ability {
  id: string;
  name: string;
  description: string;
  pmCost?: number;          // custo em Pontos de Mana, se ativa
  hasChoices?: boolean;     // exige sub-escolha do jogador
  choiceType?: AbilityChoiceType;
  // Para choiceType "text": opções do radio/select (Caminho do Arcanista).
  choiceOptions?: AbilityChoiceOption[];
  // Para choiceType "skills": quantas perícias treinadas escolher.
  maxSkillChoices?: number;
  // Para choiceType "spell-schools": tradições concedidas e nº de escolas.
  spellTraditions?: SpellTradition[];
  schoolPick?: number;
}

// ─── Mapa: slug da classe → habilidades iniciais ──────────────
export const CLASS_ABILITIES: Record<string, Ability[]> = {

  arcanista: [
    {
      id: "arcanista-caminho",
      name: "Caminho do Arcanista",
      description:
        "A fonte do seu poder mágico define quem você é. Escolha um caminho — ele molda como você aprende e conjura suas magias.",
      hasChoices: true,
      choiceType: "arcane-path",
      choiceOptions: [
        {
          value: "bruxo",
          label: "Bruxo",
          description:
            "Bruxo: seu poder vem de um pacto com uma entidade sobrenatural. Você recebe a habilidade Penumbra (um familiar espiritual) e usa Carisma como atributo-chave de conjuração.",
        },
        {
          value: "mago",
          label: "Mago",
          description:
            "Mago: você trilha o estudo acadêmico da magia. Possui um grimório, usa Inteligência como atributo-chave e pode aprender magias adicionais de qualquer escola arcana.",
        },
        {
          value: "feiticeiro",
          label: "Feiticeiro",
          description:
            "Feiticeiro: a magia corre no seu sangue. Você recebe uma Linhagem Feiticeira (herança mágica inata), usa Carisma como atributo-chave e conjura sem precisar de grimório.",
        },
      ],
    },
  ],
  
  barbaro: [
    {
      id:"furia",
      name:"Fúria",
      description:"Você pode gastar 2 PM para invocar uma fúria selvagem.\nVocê recebe +2 em testes de ataque e rolagens de dano corpo a corpo, mas não pode fazer nenhuma ação que exija calma e concentração (Como usar a pericia Furtividade ou lançar magias).\nA cada cinco níveis pode gastar +1 PM para aumentar o bônus em +1.\nA Fúria termina se, ao fim da rodada, você não tiver atacado nem sido alvo de um efeito (ataque, habilidade, magia...) hostil.",
      pmCost:2,
    },
  ],

  bardo: [
    {
      id: "inspiracao-bardo",
      name: "Inspiração",
      description:
        "Você pode gastar uma ação padrão e 2 PM para inspirar as pessoas com sua arte. Você e todos os seus aliados em alcance curto ganham +1 em testes de perícia até o fim da cena.",
      pmCost: 2,
    },
    {
      id: "bardo-escolas",
      name: "Magias",
      description:
        "Escolha três escolas de magia. Uma vez feita, essa escolha não pode ser mudada. Você pode lançar magias arcanas de 1º círculo que pertençam a essas escolas. À medida que sobe de nível, pode lançar magias de círculos maiores.",
      hasChoices: true,
      choiceType: "spell-schools",
      schoolPick: 3,
      spellTraditions: ["arcana"],
    },
  ],

  bucaneiro: [
    {
      id: "audacia",
      name: "Audácia",
      description:
        "Quando faz um teste de perícia, você pode gastar 2 PM para somar seu Carisma no teste. Você não pode usar esta habilidade em testes de ataque.",
      pmCost: 2,
    },
    {
      id: "insolencia",
      name: "Insolência",
      description:
        "Você soma seu Carisma na Defesa, limitado pelo seu nível. Esta habilidade exige liberdade de movimentos; você não pode usá-la se estiver de armadura pesada ou imóvel.",
    },
  ],

  cacador: [
    {
      id: "marca-da-presa",
      name: "Marca da Presa",
      description:
        "Você pode gastar uma ação de movimento e 1 PM para analisar uma criatura em alcance curto. Até o fim da cena, você recebe bônus no dano contra essa criatura.",
      pmCost: 1,
    },
    {
      id: "rastreador",
      name: "Rastreador",
      description:
        "Você recebe +2 em Sobrevivência. Além disso, pode se mover com seu deslocamento normal enquanto rastreia sem sofrer penalidades no teste.",
    },
  ],

  cavaleiro: [
    {
      id: "codigo-de-honra",
      name: "Código de Honra",
      description:
        "Você não pode atacar um oponente pelas costas, caído, desprevenido ou incapaz de lutar. Se violar o código, perde todos os seus PM e só pode recuperá-los a partir do próximo dia.",
    },
    {
      id: "baluarte",
      name: "Baluarte",
      description:
        "Quando sofre um ataque ou faz um teste de resistência, você pode gastar 1 PM para receber +2 na Defesa e nos testes de resistência até o início do seu próximo turno.",
      pmCost: 1,
    },
  ],

  clerigo: [
    {
      id: "clerigo-devoto-fiel",
      name: "Devoto Fiel",
      description:
        "Você se torna devoto de um deus maior e recebe dois poderes concedidos a sua escolha, em vez de apenas um. Alternativa: cultuar o Panteão (sem poder concedido, só a restrição de não usar armas cortantes/perfurantes).",
    },
  ],

  druida: [
    {
      id: "druida-escolas",
      name: "Magias",
      description:
        "Escolha três escolas de magia. Uma vez feita, essa escolha não pode ser mudada. Você pode lançar magias arcanas e divinas de 1º círculo que pertençam a essas escolas. À medida que sobe de nível, pode lançar magias de círculos maiores.",
      hasChoices: true,
      choiceType: "spell-schools",
      schoolPick: 3,
      spellTraditions: ["arcana", "divina"],
    },
    {
      id: "druida-devoto-fiel",
      name: "Devoto Fiel",
      description:
        "Você se torna devoto de Allihanna, Megalokk ou Oceano e recebe dois poderes concedidos a sua escolha, em vez de apenas um.",
    },
    {
      id: "empatia-selvagem",
      name: "Empatia Selvagem",
      description:
        "Você pode se comunicar com animais por meio de linguagem corporal e vocalizações. Pode usar Adestramento para mudar atitude e pedir favores.",
    },
  ],

  guerreiro: [
    {
      id: "guerreiro-ataque-especial",
      name: "Ataque Especial",
      description:
        "Ao fazer um ataque corpo a corpo, você pode canalizar energia para um golpe mais preciso ou brutal. Gaste 1 PM para receber, à sua escolha, +2 na rolagem de acerto OU +2 na rolagem de dano deste ataque.",
      pmCost: 1,
    },
    {
      id: "guerreiro-aparar",
      name: "Aparar",
      description:
        "Quando é alvo de um ataque corpo a corpo, você pode gastar 1 PM para somar seu bônus de ataque à sua Defesa contra aquele golpe, desviando a lâmina com a própria arma.",
      pmCost: 1,
    },
  ],
  inventor: [
    {
      id: "engenhosidade-inventor",
      name: "Engenhosidade",
      description:
        "Quando faz um teste de perícia, você pode gastar 2 PM para somar sua Inteligência no teste. Você não pode usar esta habilidade em testes de ataque.",
      pmCost: 2,
    },
    {
      id: "prototipo",
      name: "Protótipo",
      description:
        "Você começa o jogo com um item superior, ou com 10 itens alquímicos, com preço total de até T$ 500.",
    },
  ],

  lutador: [
    {
      id: "briga",
      name: "Briga",
      description:
        "Seus ataques desarmados causam 1d6 pontos de dano e podem causar dano letal ou não letal, sem penalidades. O dano aumenta conforme você sobe de nível.",
    },
    {
      id: "golpe-relampago",
      name: "Golpe Relâmpago",
      description:
        "Quando usa a ação agredir para fazer um ataque desarmado, você pode gastar 1 PM para realizar um ataque desarmado adicional.",
      pmCost: 1,
    },
  ],

  ladino: [
    {
      id: "ladino-ataque-furtivo",
      name: "Ataque Furtivo",
      description:
        "Quando acerta um ataque contra um alvo desprevenido, ou enquanto estiver flanqueando, você causa +1d6 de dano. O dado aumenta conforme você sobe de nível.",
      // Passiva — sem custo de PM e sem sub-escolha.
    },
    {
      id: "ladino-especialista",
      name: "Especialista",
      description:
        "Anos de prática refinaram seus talentos. Escolha duas perícias em que você já seja treinado: você recebe +2 em cada uma delas.",
      hasChoices: true,
      choiceType: "skills",
      maxSkillChoices: 2,
    },
  ],
  nobre: [
    {
      id: "autoconfianca",
      name: "Autoconfiança",
      description:
        "Você soma seu Carisma na Defesa, limitado pelo seu nível. Você não pode usar esta habilidade se estiver usando armadura pesada ou escudo.",
    },
    {
      id: "espolio",
      name: "Espólio",
      description:
        "Você começa com um item à sua escolha com preço de até T$ 2.000.",
    },
    {
      id: "orgulho",
      name: "Orgulho",
      description:
        "Você pode gastar 2 PM para somar seu Carisma em um teste de perícia. Você não pode usar esta habilidade em testes de ataque ou em perícias que já recebam seu Carisma.",
      pmCost: 2,
    },
  ],

  paladino: [
    {
      id: "abençoado",
      name: "Abençoado",
      description:
        "Você soma seu Carisma no seu total de pontos de mana no 1º nível. Além disso, torna-se devoto de uma divindade disponível para paladinos (ou pode ser um paladino do bem, sem Poder Concedido).",
    },
    {
      id: "codigo-do-heroi",
      name: "Código do Herói",
      description:
        "Você deve sempre manter sua palavra e nunca pode recusar um pedido de ajuda de alguém inocente. Nunca pode mentir, trapacear ou roubar. Se violar o código, perde todos os seus PM e só pode recuperá-los a partir do próximo dia.",
    },
    {
      id: "cura-pelas-maos",
      name: "Cura pelas Mãos",
      description:
        "Ação de movimento + 1 PM para curar 1d8+1 pontos de vida de um alvo em alcance corpo a corpo (incluindo você). A cada quatro níveis pode gastar +1 PM para curar +1d8+1.",
      pmCost: 1,
    },
    {
      id: "golpe-divino",
      name: "Golpe Divino",
      description:
        "Quando faz um ataque corpo a corpo, você pode gastar 2 PM para desferir um golpe destruidor: soma seu Carisma no teste de ataque e +1d8 na rolagem de dano.",
      pmCost: 2,
    },
  ],
};

// ─── Acesso direto a tradição (sem escolha de escolas) ─────────
// Conjuradores cujo acesso é a lista INTEIRA de uma tradição.
//
// SÓ Clérigo e Arcanista entram aqui, e isto NÃO é omissão: as demais
// classes com magia acessam via outro caminho —
//   • Bardo/Druida: escolhem 3 ESCOLAS (choice "spell-schools" em CLASS_ABILITIES),
//     não a tradição inteira → não usam este mapa.
//   • Paladino/Caçador/Bárbaro etc.: não têm a habilidade "Magias" de classe;
//     magia neles vem de PODERES avulsos (Orar, Elo com a Natureza, Totem…),
//     cada um concedendo sua própria magia. Logo, nada a listar aqui.
export const CLASS_SPELL_TRADITIONS: Record<string, SpellTradition[]> = {
  clerigo: ["divina"],
  arcanista: ["arcana"],
};

// ─── Sub-escolhas do Caminho do Arcanista (opções mockadas) ───
// `equipSlot` define onde o Foco vira item equipável no paper-doll:
// implementos de mão → mainHand; a Orbe (não-arma) → mão secundária (foco).
export const ARCANE_FOCI: { id: string; label: string; equipSlot: EquipSlot }[] = [
  { id: "varinha", label: "Varinha", equipSlot: "mainHand" },
  { id: "cajado",  label: "Cajado",  equipSlot: "mainHand" },
  { id: "orbe",    label: "Orbe",    equipSlot: "offHand"  },
  { id: "arma",    label: "Chapéu",  equipSlot: "head"     },
];

// `description` alimenta a caixa de texto exibida ao passar o mouse.
// `accent`/`ring` são classes Tailwind para a cor sutil de cada linhagem.
export const ARCANE_LINEAGES: {
  id: string;
  label: string;
  description: string;
  accent: string;
  ring: string;
}[] = [
  {
    id: "draconica",
    label: "Dracônica",
    description:
      `Um de seus antepassados foi um majestoso dragão. Escolha um tipo de dano entre ácido, eletricidade, fogo ou frio.
    - Básica: Você soma seu Carisma em seus pontos de vida iniciais e recebe redução de dano de 5 ao tipo escolhido. 
    
    - Avançada: Suas magias do tipo escolhido custam -1 PM e causam +1 de dano por dado.

    - Superior: você passa o dobro do seu Carisma em seus pontos de vida iniciais e se torna imune a dano do tipo escolhido. Além disso, sempre que reduz um ou mais inimigos a 0 PV ou menos com uma magia do tipo escolhido, você recebe uma quantidade de PM temporários igual ao círculo da magia.`,
    accent: "border-amber-700/60 bg-amber-950/30",
    ring: "ring-amber-500/50",
  },
  {
    id: "feerica",
    label: "Feérica",
    description:
      "Herança das cortes feéricas. Você aprende uma magia de Encantamento ou Ilusão adicional e recebe vantagem em testes para resistir a medo e a efeitos de enfeitiçamento.",
    accent: "border-emerald-700/60 bg-emerald-950/30",
    ring: "ring-emerald-500/50",
  },
  {
    id: "rubra",
    label: "Rubra",
    description:
      "Tocado pela Tormenta. Seu poder arcano é instável e voraz: ao conjurar, você pode pagar 2 PV no lugar de 1 PM — mas falhas mágicas podem atrair a atenção da Tempestade Rubra.",
    accent: "border-red-800/60 bg-red-950/30",
    ring: "ring-red-500/60",
  },
];

// ─── Helpers ──────────────────────────────────────────────────
export function classSlug(className: string): string {
  return className
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // remove diacríticos (acentos)
    .toLowerCase()
    .trim();
}

export function getClassAbilities(className: string | undefined): Ability[] {
  if (!className) return [];
  return CLASS_ABILITIES[classSlug(className)] ?? [];
}
