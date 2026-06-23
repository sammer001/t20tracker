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

  bucaneiro: [],


  cacador: [],

  cavaleiro: [],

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
  inventor:[],

  lutador:[],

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
  nobre:[],

  paladino:[],
  
};

// ─── Acesso direto a tradição (sem escolha de escolas) ─────────
// Conjuradores cujo acesso é a lista INTEIRA de uma tradição.
// (Bardo/Druida NÃO entram: o acesso deles flui pelo choice de escolas.)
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
