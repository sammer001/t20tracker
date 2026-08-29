// ============================================================
// PODERES DE MAGIA — Tormenta20 JDA (livro básico, cap. 05)
// ============================================================
// Todos exigem a habilidade de classe "Magias" (spellcasting). Os poderes de
// Aprimoramento (Acelerada/Ampliada/Discreta) modificam a magia NO MOMENTO
// de lançar, pagando PM extra — mecânica de execução, não bônus persistente;
// ficam como flag `ability` (consumida pela UI de conjuração no futuro).

import type { Power } from "../../../types/powers";

export const MAGIC_POWERS: Power[] = [
  {
    id: "celebrar-ritual",
    name: "Celebrar Ritual",
    description:
      "Você pode lançar magias como rituais: dobra seu limite de PM, mas a execução vira 1 hora (ou o dobro, o que for maior) e exige gasto de T$ 10 por PM gasto. Magias lançadas como rituais não podem ser armazenadas em itens.",
    category: "magic",
    prerequisites: [
      { type: "spellcasting" },
      { type: "skillAnyOf", skillIds: ["Misticismo", "Religião"] },
      { type: "level", min: 8 },
    ],
    grants: [{ type: "ability", abilityId: "celebrar-ritual" }],
  },
  {
    id: "escrever-pergaminho",
    name: "Escrever Pergaminho",
    description:
      "Você pode usar Ofício (escriba) para fabricar pergaminhos com magias que conheça.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }, { type: "skill", skillId: "Ofício" }],
    grants: [{ type: "ability", abilityId: "escrever-pergaminho" }],
  },
  {
    id: "preparar-pocao",
    name: "Preparar Poção",
    description:
      "Você pode usar Ofício (alquimista) para fabricar poções com magias de 1º e 2º círculos que conheça.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }, { type: "skill", skillId: "Ofício" }],
    grants: [{ type: "ability", abilityId: "preparar-pocao" }],
  },
  {
    id: "foco-em-magia",
    name: "Foco em Magia",
    repeatable: true,
    description:
      "Escolha uma magia. Seu custo diminui em –1 PM (cumulativo com outras reduções). Pode ser escolhido outras vezes para magias diferentes.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }],
    grants: [
      {
        type: "choice",
        choiceId: "foco-em-magia:alvo",
        pick: 1,
        options: [],
        query: { entity: "spell" },
      },
    ],
    // ponytail: reduzir custo da magia ESCOLHIDA especificamente — pmCostReduction
    // hoje usa `scope: string` livre (ex. "magia"), não uma magia individual; a
    // escolha acima registra o alvo, mas o –1 PM por-spell ainda não é aplicado. TODO.
  },
  {
    id: "magia-acelerada",
    name: "Magia Acelerada",
    description:
      "Muda a execução da magia para ação livre (só em magias de execução movimento/padrão/completa; uma por rodada). Custo: +4 PM.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }, { type: "spellCircle", min: 2 }],
    grants: [{ type: "ability", abilityId: "magia-acelerada" }],
  },
  {
    id: "magia-ampliada",
    name: "Magia Ampliada",
    description:
      "Aumenta o alcance da magia em um passo ou dobra sua área de efeito. Custo: +2 PM.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }],
    grants: [{ type: "ability", abilityId: "magia-ampliada" }],
  },
  {
    id: "magia-discreta",
    name: "Magia Discreta",
    description:
      "Você lança a magia sem gesticular ou falar, usando apenas concentração — permite lançar com as mãos presas, amordaçado, com armadura arcana sem teste de Misticismo etc. Custo: +2 PM.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }],
    grants: [{ type: "ability", abilityId: "magia-discreta" }],
  },
  {
    id: "magia-ilimitada",
    name: "Magia Ilimitada",
    description:
      "Você soma seu modificador do atributo-chave no limite de PM que pode gastar numa única magia.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }],
    grants: [{ type: "ability", abilityId: "magia-ilimitada" }],
  },

  // ─────────────────────────────────────────────────────────
  // Heróis de Arton, cap. 02 — Poderes de Magia
  // ─────────────────────────────────────────────────────────
  {
    id: "barreira-mistica",
    name: "Barreira Mística",
    description:
      "Quando lança uma magia, você pode gastar 1 PM. Se fizer isso, você recebe +4 na Defesa até o início do seu próximo turno.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }],
    // ATIVO: custa 1 PM e dura até o próximo turno. Com `activation: "active"`
    // o +4 só entra na Defesa quando o jogador liga o toggle — que é
    // exatamente a semântica do livro.
    activation: "active", pmCost: 1,
    grants: [{ type: "defense", value: 4 }],
  },
  {
    id: "encantar-itens-menores",
    name: "Encantar Itens Menores",
    description:
      "Você pode encantar itens mágicos menores permanentes, seguindo as regras de fabricação desses itens, mas usando Misticismo (magias arcanas) ou Religião (magias divinas) no lugar de Ofício e precisando já possuir o item base.",
    category: "magic",
    prerequisites: [
      { type: "spellcasting" },
      { type: "spellCircle", min: 3 },
      { type: "skillAnyOf", skillIds: ["Misticismo", "Religião"] },
    ],
    // ponytail: fabricação de itens é regra de downtime — a ficha não tem
    // pipeline de crafting. Flag.
    grants: [{ type: "ability", abilityId: "encantar-itens-menores" }],
  },
  {
    id: "encantar-itens-medios",
    name: "Encantar Itens Médios",
    description: "Como Encantar Itens Menores, mas você pode encantar itens médios.",
    category: "magic",
    prerequisites: [
      { type: "spellcasting" },
      { type: "spellCircle", min: 4 },
      { type: "power", powerId: "encantar-itens-menores" },
    ],
    grants: [{ type: "ability", abilityId: "encantar-itens-medios" }],
  },
  {
    id: "encantar-itens-maiores",
    name: "Encantar Itens Maiores",
    description: "Como Encantar Itens Menores, mas você pode encantar itens maiores.",
    category: "magic",
    prerequisites: [
      { type: "spellcasting" },
      { type: "spellCircle", min: 5 },
      { type: "power", powerId: "encantar-itens-medios" },
    ],
    grants: [{ type: "ability", abilityId: "encantar-itens-maiores" }],
  },
  {
    id: "especializacao-em-magia",
    name: "Especialização em Magia",
    description: "Escolha uma magia que possa lançar. A CD para resistir a essa magia aumenta em +2.",
    category: "magic",
    prerequisites: [
      { type: "spellcasting" },
      // ponytail: o livro pede Foco em Magia COM A MAGIA ESCOLHIDA; o validador
      // enxerga o poder, não o alvo dele (a escolha vive em resolvedChoices).
      { type: "power", powerId: "foco-em-magia" },
    ],
    grants: [
      {
        type: "choice",
        choiceId: "especializacao-em-magia:alvo",
        pick: 1,
        options: [],
        query: { entity: "spell", upToMaxCircle: true },
      },
    ],
    // ponytail: mesmo teto de Foco em Magia — a escolha registra o alvo, mas a
    // CD por-magia ainda não é um número calculado pela ficha.
  },
  {
    id: "esoterismo",
    name: "Esoterismo",
    description:
      "Quando lança uma magia, você pode pagar 2 PM para canalizá-la através de dois itens esotéricos diferentes simultaneamente, recebendo os benefícios de ambos.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }, { type: "spellCircle", min: 2 }],
    grants: [{ type: "ability", abilityId: "esoterismo" }],
  },
  {
    id: "estilo-esoterico",
    name: "Estilo Esotérico",
    description:
      "Uma vez por rodada, quando faz a ação agredir em corpo a corpo empunhando um item esotérico, você pode gastar 2 PM para lançar uma magia (de execução original de movimento, padrão ou completa) como uma ação livre.",
    category: "magic",
    prerequisites: [
      { type: "spellcasting" },
      { type: "skill", skillId: "Luta" },
      { type: "skill", skillId: "Misticismo" },
      { type: "level", min: 5 },
    ],
    grants: [{ type: "ability", abilityId: "estilo-esoterico" }],
  },
  {
    id: "explosao-fulgente",
    name: "Explosão Fulgente",
    description:
      "Aprimoramento. Um alvo que falhe no teste de resistência fica cego por 1 rodada (ou ofuscado, se já ficou cego por este aprimoramento nessa cena). Só pode ser aplicado em magias que causam dano de fogo e permitem testes de resistência. Custo: +1 PM.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }],
    // ponytail: aprimoramento — modifica a magia no momento de lançar, pagando
    // PM extra. Mesmo teto de Magia Acelerada/Ampliada/Discreta. Flag.
    grants: [{ type: "ability", abilityId: "explosao-fulgente" }],
  },
  {
    id: "genese-elemental",
    name: "Gênese Elemental",
    description:
      "Aprimoramento. Além do normal, a magia cria 1d4 (+1 por círculo) capangas elementais Pequenos em espaços desocupados adjacentes ao alvo ou dentro da área de efeito. Eles desaparecem quando são reduzidos a 0 PV ou no fim da cena. Custo: +3 PM.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }, { type: "spellCircle", min: 2 }],
    grants: [{ type: "ability", abilityId: "genese-elemental" }],
  },
  {
    id: "magia-dividida",
    name: "Magia Dividida",
    description:
      "Aprimoramento. A área da magia é dividida em duas, cada uma com metade do tamanho da original, que não podem se sobrepor. Custo: +2 PM.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }, { type: "spellCircle", min: 2 }],
    grants: [{ type: "ability", abilityId: "magia-dividida" }],
  },
  {
    id: "magia-suspensa",
    name: "Magia Suspensa",
    description:
      "Quando lança uma magia com execução de ação de movimento ou padrão, você pode aumentar sua execução para uma ação completa ou para 2 ou 3 rodadas. Se fizer isso, a CD para resistir à magia aumenta respectivamente em +1, +2 ou +5.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }, { type: "spellCircle", min: 2 }],
    grants: [{ type: "ability", abilityId: "magia-suspensa" }],
  },
  {
    id: "miasma-toxico",
    name: "Miasma Tóxico",
    description:
      "Aprimoramento. Um alvo que falhe no teste de resistência fica enjoado por 1 rodada. Só pode ser aplicado em magias que causam dano de ácido e permitem testes de resistência. Custo: +1 PM.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }],
    grants: [{ type: "ability", abilityId: "miasma-toxico" }],
  },
  {
    id: "prisao-gelida",
    name: "Prisão Gélida",
    description:
      "Aprimoramento. Um alvo que falhe no teste de resistência fica enredado por 1 rodada. Só pode ser aplicado em magias que causam dano de frio e permitem testes de resistência. Custo: +1 PM.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }],
    grants: [{ type: "ability", abilityId: "prisao-gelida" }],
  },
  {
    id: "trovao-retumbante",
    name: "Trovão Retumbante",
    description:
      "Aprimoramento. Um alvo que falhe no teste de resistência fica caído (apenas uma vez por cena) e surdo. Só pode ser aplicado em magias que causam dano de eletricidade e permitem testes de resistência. Custo: +1 PM.",
    category: "magic",
    prerequisites: [{ type: "spellcasting" }],
    grants: [{ type: "ability", abilityId: "trovao-retumbante" }],
  },
];
