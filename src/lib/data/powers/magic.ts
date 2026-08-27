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
];
