// ============================================================
// TORMENTA20 — Origens (Backgrounds)
// Fonte: Tormenta20 Jogo do Ano, Capítulo 2 — Origens
// ============================================================

import type { Grant } from "../../types/grants";

export type BenefitType = "skill" | "power";

export interface OriginBenefit {
  id: string;
  name: string;
  type: BenefitType;
  description: string;
}

export interface OriginDef {
  id: string;
  name: string;
  description: string;
  grantedItems: string[];
  benefitOptions: OriginBenefit[];
  grants?: Grant[];
}

export const ORIGINS: OriginDef[] = [
  {
    id: "acolito",
    name: "Acólito",
    description:
      "Você serviu um templo ou culto religioso, aprendendo os rituais sagrados e cultivando uma fé inabalável. Seja como iniciado, sacerdote menor ou guardião de relíquias, a vida devota moldou sua visão de mundo.",
    grantedItems: ["Símbolo Sagrado", "Vestes de Mago", "15 TO"],
    benefitOptions: [
      {
        id: "acolito-religiao",
        name: "Religião",
        type: "skill",
        description: "Treinamento em Religião — conhecimento de dogmas, divindades e rituais sagrados.",
      },
      {
        id: "acolito-intuicao",
        name: "Intuição",
        type: "skill",
        description: "Treinamento em Intuição — leitura de pessoas e percepção de intenções ocultas.",
      },
      {
        id: "acolito-misticismo",
        name: "Misticismo",
        type: "skill",
        description: "Treinamento em Misticismo — teoria arcana, runas e fenômenos sobrenaturais.",
      },
      {
        id: "acolito-devoto",
        name: "Devoto",
        type: "power",
        description:
          "Poder Geral: uma vez por dia, ao rezar por 1 minuto, você recupera 1d6 PM sem custo.",
      },
    ],
    grants: [
      {
        type: "choice",
        choiceId: "acolito:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Religião" },
          { type: "skill", skill: "Intuição" },
          { type: "skill", skill: "Misticismo" },
          { type: "ability", abilityId: "acolito-devoto" },
        ],
      },
    ],
  },
  {
    id: "aristocrata",
    name: "Aristocrata",
    description:
      "Nascido ou criado entre a nobreza de Arton, você domina os jogos de poder, as intrigas da corte e as regras não escritas da alta sociedade. Um olhar afiado e palavras bem escolhidas são suas armas prediletas.",
    grantedItems: ["Roupa Fina", "Cavalo de Sela", "200 TO"],
    benefitOptions: [
      {
        id: "aristo-diplomacia",
        name: "Diplomacia",
        type: "skill",
        description: "Treinamento em Diplomacia — negociação, persuasão e resolução de conflitos.",
      },
      {
        id: "aristo-nobreza",
        name: "Nobreza",
        type: "skill",
        description: "Treinamento em Nobreza — genealogias, protocolos e política de Arton.",
      },
      {
        id: "aristo-enganacao",
        name: "Enganação",
        type: "skill",
        description: "Treinamento em Enganação — blefe, disfarce e manipulação social.",
      },
      {
        id: "aristo-autoridade",
        name: "Autoridade",
        type: "power",
        description:
          "Poder Geral: NPCs comuns obedecem suas ordens simples sem questionar; ordens perigosas requerem teste.",
      },
    ],
    grants: [
      {
        type: "choice",
        choiceId: "aristocrata:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Diplomacia" },
          { type: "skill", skill: "Nobreza" },
          { type: "skill", skill: "Enganação" },
          { type: "ability", abilityId: "aristo-autoridade" },
        ],
      },
    ],
  },
  {
    id: "camponês",
    name: "Camponês",
    description:
      "Você cresceu trabalhando a terra, criando animais ou exercendo ofício artesanal em alguma vila de Arton. A dureza da vida simples lhe deu força, determinação e um profundo respeito pelo suor honesto.",
    grantedItems: ["Mochila", "Ferramentas de Artífice", "30 TO"],
    benefitOptions: [
      {
        id: "camponês-atletismo",
        name: "Atletismo",
        type: "skill",
        description: "Treinamento em Atletismo — escalar, nadar, saltar e esforços físicos.",
      },
      {
        id: "camponês-oficio",
        name: "Ofício",
        type: "skill",
        description: "Treinamento em Ofício — criação, reparo e avaliação de produtos artesanais.",
      },
      {
        id: "camponês-sobrevivencia",
        name: "Sobrevivência",
        type: "skill",
        description: "Treinamento em Sobrevivência — caça, rastreamento e vida selvagem.",
      },
      {
        id: "camponês-resistencia",
        name: "Resistência",
        type: "power",
        description:
          "Poder Geral: uma vez por dia, ignore os efeitos de uma condição menor (Lento, Enjoado, etc.) por 1 hora.",
      },
    ],
    grants: [
      {
        type: "choice",
        choiceId: "camponês:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Atletismo" },
          { type: "skill", skill: "Ofício" },
          { type: "skill", skill: "Sobrevivência" },
          { type: "ability", abilityId: "camponês-resistencia" },
        ],
      },
    ],
  },
  {
    id: "gladiador",
    name: "Gladiador",
    description:
      "Você lutou nas arenas de entretenimento de Arton — por glória, por sobrevivência ou por dívidas que nunca escolheu ter. Conhece o sabor da multidão em delírio e o silêncio pesado antes de um duelo.",
    grantedItems: ["Armadura de Couro", "Espada Curta", "50 TO"],
    benefitOptions: [
      {
        id: "gladiador-luta",
        name: "Luta",
        type: "skill",
        description: "Treinamento em Luta — combate corpo a corpo, agarrões e manobras de guerra.",
      },
      {
        id: "gladiador-atletismo",
        name: "Atletismo",
        type: "skill",
        description: "Treinamento em Atletismo — força bruta, resistência e movimentos explosivos.",
      },
      {
        id: "gladiador-intimidacao",
        name: "Intimidação",
        type: "skill",
        description: "Treinamento em Intimidação — impor medo e dominar confrontos sem golpes.",
      },
      {
        id: "gladiador-estilo",
        name: "Estilo de Combate",
        type: "power",
        description:
          "Poder Geral: escolha uma arma. Você recebe +2 em rolagens de dano com ela e não sofre penalidade por usá-la sem treinamento.",
      },
    ],
    grants: [
      {
        type: "choice",
        choiceId: "gladiador:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Luta" },
          { type: "skill", skill: "Atletismo" },
          { type: "skill", skill: "Intimidação" },
          { type: "ability", abilityId: "gladiador-estilo" },
        ],
      },
    ],
  },
  {
    id: "criminoso",
    name: "Criminoso",
    description:
      "Você viveu às margens da lei, seja como ladrão, contrabandista, espia ou informante de uma guilda sombria. Sobreviveu aprendendo que confiar é luxo e que toda porta tem uma saída alternativa.",
    grantedItems: ["Roupas Escuras", "Ferramentas de Ladrão", "50 TO"],
    benefitOptions: [
      {
        id: "crim-furtividade",
        name: "Furtividade",
        type: "skill",
        description: "Treinamento em Furtividade — mover-se sem ser visto ou ouvido.",
      },
      {
        id: "crim-ladinagem",
        name: "Ladinagem",
        type: "skill",
        description: "Treinamento em Ladinagem — arrombamento, furto e manuseio de armadilhas.",
      },
      {
        id: "crim-enganacao",
        name: "Enganação",
        type: "skill",
        description: "Treinamento em Enganação — blefe, identidades falsas e manipulação.",
      },
      {
        id: "crim-fuga",
        name: "Fuga",
        type: "power",
        description:
          "Poder Geral: uma vez por cena, use ação bônus para se mover até sua velocidade sem provocar ataques de oportunidade.",
      },
    ],
    grants: [
      {
        type: "choice",
        choiceId: "criminoso:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Furtividade" },
          { type: "skill", skill: "Ladinagem" },
          { type: "skill", skill: "Enganação" },
          { type: "ability", abilityId: "crim-fuga" },
        ],
      },
    ],
  },
  {
    id: "eremita",
    name: "Eremita",
    description:
      "Você passou longa temporada em reclusão — num mosteiro isolado, numa caverna sagrada ou perdido em florestas remotas. Esse isolamento lhe trouxe revelações profundas sobre o mundo, o sagrado e sobre si mesmo.",
    grantedItems: ["Cajado", "Símbolo Sagrado", "10 TO"],
    benefitOptions: [
      {
        id: "eremita-misticismo",
        name: "Misticismo",
        type: "skill",
        description: "Treinamento em Misticismo — teoria arcana, símbolos e forças ocultas.",
      },
      {
        id: "eremita-religiao",
        name: "Religião",
        type: "skill",
        description: "Treinamento em Religião — doutrina, rituais e história das divindades.",
      },
      {
        id: "eremita-vontade",
        name: "Vontade",
        type: "skill",
        description: "Treinamento em Vontade — resistência mental, foco e disciplina interior.",
      },
      {
        id: "eremita-revelacao",
        name: "Revelação",
        type: "power",
        description:
          "Poder Geral: uma vez por cena, medite por 1 minuto em silêncio para recuperar 1d6 PM.",
      },
    ],
    grants: [
      {
        type: "choice",
        choiceId: "eremita:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Misticismo" },
          { type: "skill", skill: "Religião" },
          { type: "skill", skill: "Vontade" },
          { type: "ability", abilityId: "eremita-revelacao" },
        ],
      },
    ],
  },
  {
    id: "heroi-povo",
    name: "Herói do Povo",
    description:
      "Você veio de origem humilde mas realizou um ato de bravura que marcou sua comunidade — enfrentou um monstro, salvou aldeões de bandidos, ou simplesmente se recusou a ceder quando todos cederam.",
    grantedItems: ["Mochila", "Escudo Leve", "50 TO"],
    benefitOptions: [
      {
        id: "heroi-sobrevivencia",
        name: "Sobrevivência",
        type: "skill",
        description: "Treinamento em Sobrevivência — viver na natureza e orientar-se fora das cidades.",
      },
      {
        id: "heroi-fortitude",
        name: "Fortitude",
        type: "skill",
        description: "Treinamento em Fortitude — resistência física a venenos, doenças e privações.",
      },
      {
        id: "heroi-percepcao",
        name: "Percepção",
        type: "skill",
        description: "Treinamento em Percepção — atenção ao ambiente e detecção de ameaças.",
      },
      {
        id: "heroi-bravura",
        name: "Bravura",
        type: "power",
        description:
          "Poder Geral: você é imune a efeitos de Medo. Aliados a até 9m de você recebem +2 em testes contra Medo.",
      },
    ],
    grants: [
      {
        type: "choice",
        choiceId: "heroi-povo:beneficios",
        pick: 2,
        options: [
          { type: "skill", skill: "Sobrevivência" },
          { type: "skill", skill: "Fortitude" },
          { type: "skill", skill: "Percepção" },
          { type: "ability", abilityId: "heroi-bravura" },
        ],
      },
    ],
  },
];

export const ORIGIN_BY_ID: Record<string, OriginDef> = Object.fromEntries(
  ORIGINS.map((o) => [o.id, o])
);
