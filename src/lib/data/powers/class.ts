// ============================================================
// PODERES DE CLASSE — "Poder de X" (2º nível+, um a cada nível)
// ============================================================
// Cada classe tem sua própria lista de poderes no livro. Poderes com nome E
// texto idênticos entre classes (ex.: Aumento de Atributo, Ímpeto) viram uma
// única entrada com sourceClasses cobrindo todas — evita duplicar ~250 vezes.
// A maioria só tem mecânica de "gasta X PM para Y" sem Grant correspondente
// ainda (ação condicional, escala por PM investido, etc.) — fica como
// ability-flag (grants:[]) com // ponytail: explicando o teto, mesmo padrão
// usado em abilities.ts para poderes gerais/raciais.

import type { Power } from "../../../types/powers";
import { WEAPON_FAMILIES } from "../../constants/weaponFamilies";
import { ALL_SKILLS, DEITY_WEAPON } from "../../../types/grants";
import type { AttrKey } from "../../../types/grants";
import { SKILLS } from "../../constants/skills";

// "espadas longas e bastardas, escudos leves e pesados, lanças montadas e de
// justa, maças e alabardas" (Armas da Cavalaria). Escudos e lanças de justa não
// são armas do catálogo — sobram as que existem.
const ARMAS_DA_CAVALARIA = ["Espada Longa", "Espada Bastarda", "Lança", "Maça", "Alabarda"];

// "duas perícias a sua escolha" do Gênio Inovador: cada opção troca o
// atributo-chave da perícia para Inteligência.
const GENIO_INOVADOR_PERICIAS = [
  "Acrobacia", "Atletismo", "Atuação", "Cavalgar", "Cura", "Diplomacia", "Enganação",
  "Fortitude", "Furtividade", "Iniciativa", "Intimidação", "Intuição", "Ladinagem",
  "Luta", "Percepção", "Pilotagem", "Pontaria", "Reflexos", "Sobrevivência", "Vontade",
].map((skill) => ({
  type: "attributeSwap" as const,
  scope: { kind: "skill" as const, skill },
  // O atributo que sai é o da própria perícia (Atletismo é Força, Fortitude é
  // Constituição...). Estava "cha" em todas — hoje o motor só lê `to`, mas um
  // `from` mentiroso é uma armadilha para quem for usá-lo depois.
  from: (SKILLS.find((sk) => sk.name === skill)!.attr as AttrKey),
  to: "int" as const,
}));

const ALL_CLASSES = [
  "arcanista", "barbaro", "bardo", "bucaneiro", "cacador", "cavaleiro",
  "clerigo", "druida", "guerreiro", "inventor", "ladino", "lutador",
  "nobre", "paladino",
];

// Compartilhado por todas as 14 classes — texto idêntico em cada livro.
const AUMENTO_DE_ATRIBUTO: Power = {
  id: "classe-aumento-de-atributo",
  name: "Aumento de Atributo",
  category: "class",
  description:
    "Você recebe +1 em um atributo. Você pode escolher este poder várias vezes, mas apenas duas vezes para um mesmo atributo.",
  prerequisites: [],
  // ponytail: choice de atributo com repetição livre; engine não limita "2x por atributo" (idem raças/Osteon).
  grants: [
    {
      type: "choice",
      choiceId: "classe-aumento-atributo",
      pick: 1,
      options: (["str", "dex", "con", "int", "wis", "cha"] as const).map((attr) => ({
        type: "attribute" as const,
        attr,
        value: 1,
      })),
    },
  ],
  sourceClasses: ALL_CLASSES,
};

const IMPETO: Power = {
  id: "classe-impeto",
  name: "Ímpeto",
  category: "class",
  description: "Você pode gastar 1 PM para aumentar seu deslocamento em +6m por uma rodada.",
  prerequisites: [],
  grants: [], // ponytail: bônus de deslocamento condicionado a gasto de PM/rodada — sem Grant de efeito temporário-por-ação ainda.
  sourceClasses: ["barbaro", "cacador", "guerreiro"],
};

const AMBIDESTRIA: Power = {
  id: "classe-ambidestria",
  name: "Ambidestria",
  category: "class",
  description:
    "Se estiver empunhando duas armas (e pelo menos uma delas for leve) e fizer a ação agredir, você pode fazer dois ataques, um com cada arma. Se fizer isso, sofre –2 em todos os testes de ataque até o seu próximo turno.",
  prerequisites: [{ type: "attribute", attr: "dex", min: 2 }],
  grants: [], // ponytail: ataque extra condicional a duas armas — sem resolvedor de múltiplos ataques ainda.
  sourceClasses: ["cacador", "guerreiro"],
};

const ARQUEIRO: Power = {
  id: "classe-arqueiro",
  name: "Arqueiro",
  category: "class",
  description: "Se estiver usando uma arma de ataque à distância, você soma sua Sabedoria nas rolagens de dano (limitado pelo seu nível).",
  prerequisites: [{ type: "attribute", attr: "wis", min: 1 }],
  grants: [{ type: "damageBonus", source: { attr: "wis" }, weaponGroup: "ranged" }],
  sourceClasses: ["cacador", "guerreiro"],
};

const ESGRIMISTA: Power = {
  id: "classe-esgrimista",
  name: "Esgrimista",
  category: "class",
  description:
    "Quando usa uma arma corpo a corpo leve ou ágil, você soma sua Inteligência nas rolagens de dano (limitado pelo seu nível).",
  prerequisites: [{ type: "attribute", attr: "int", min: 1 }],
  grants: [{ type: "damageBonus", source: { attr: "int" }, weaponGroup: "light-melee" }],
  sourceClasses: ["bucaneiro", "guerreiro"],
};

const DESTRUIDOR: Power = {
  id: "classe-destruidor",
  name: "Destruidor",
  category: "class",
  description:
    "Quando causa dano com uma arma corpo a corpo de duas mãos, você pode rolar novamente qualquer resultado 1 ou 2 das rolagens de dano da arma.",
  prerequisites: [{ type: "attribute", attr: "str", min: 1 }],
  grants: [], // ponytail: rerolagem de dado de dano — sem Grant de reroll condicional.
  sourceClasses: ["barbaro", "guerreiro"],
};

const SOLIDEZ: Power = {
  id: "classe-solidez",
  name: "Solidez",
  category: "class",
  description: "Se estiver usando um escudo, você soma o bônus na Defesa recebido pelo escudo em testes de resistência.",
  prerequisites: [],
  grants: [], // ponytail: bônus condicional a empunhar escudo, sem Grant de "espelhar bônus de item em outro cálculo".
  sourceClasses: ["cavaleiro", "guerreiro"],
};

const ESPECIALISTA: Power = {
  id: "classe-especialista",
  name: "Especialista",
  category: "class",
  description:
    "Escolha um número de perícias treinadas igual a sua Inteligência, exceto bônus temporários (mínimo 1). Ao fazer um teste de uma dessas perícias, você pode gastar 1 PM para dobrar seu bônus de treinamento. Você não pode usar esta habilidade em testes de ataque.",
  prerequisites: [],
  grants: [], // ponytail: dobra de bônus de treinamento por PM — sem Grant de multiplicador condicional.
  sourceClasses: ["ladino", "nobre"],
};

const VALENTAO: Power = {
  id: "classe-valentao",
  name: "Valentão",
  category: "class",
  description:
    "Você recebe +2 em testes de ataque e rolagens de dano contra oponentes caídos, desprevenidos, flanqueados ou indefesos.",
  prerequisites: [],
  // Situacional: o estado do alvo é transiente em combate → vira bônus
  // situacional na ficha ("vs. alvo vulnerável: +2 ataque, +2 dano").
  grants: [
    {
      type: "conditional",
      when: "alvo-vulneravel",
      grants: [
        { type: "attackBonus", source: { flat: 2 } },
        { type: "damageBonus", source: { flat: 2 } },
      ],
    },
  ],
  sourceClasses: ["guerreiro", "lutador"],
};

const EMBOSCAR: Power = {
  id: "classe-emboscar",
  name: "Emboscar",
  category: "class",
  description: "Na primeira rodada de cada combate, você pode gastar 2 PM para executar uma ação padrão adicional em seu turno.",
  prerequisites: [], // ponytail: prérequisito "treinado em Furtividade" varia por classe-fonte no livro (Caçador exige, Ladino não é claro) — omitido, checagem de treino não modelada ainda.
  grants: [],
  sourceClasses: ["cacador", "ladino"],
};

const SHARED = [
  AUMENTO_DE_ATRIBUTO, IMPETO, AMBIDESTRIA, ARQUEIRO, ESGRIMISTA,
  DESTRUIDOR, SOLIDEZ, ESPECIALISTA, VALENTAO, EMBOSCAR,
];

// ── Arcanista ──────────────────────────────────────────────
const ARCANISTA_POWERS: Power[] = [
  {
    id: "arcanista-arcano-de-batalha", name: "Arcano de Batalha", category: "class",
    description: "Quando lança uma magia ou usa Raio Arcano (caso o possua), você soma seu atributo-chave na rolagem de dano.",
    prerequisites: [], grants: [], sourceClasses: ["arcanista"], // ponytail: bônus de dano em magia — sem Grant de dano de magia (só armas via damageBonus).
  },
  {
    id: "arcanista-caldeirao-do-bruxo", name: "Caldeirão do Bruxo", category: "class",
    description: "Você pode criar poções, como se tivesse o poder geral Preparar Poção. Se tiver ambos, pode criar poções de até 5º círculo.",
    // O caminho agora é um marcador em resolved.abilities (ver engine/arcanePath),
    // então o "Bruxo apenas" do livro deixou de ser inexprimível.
    prerequisites: [
      { type: "power", powerId: "arcanista-caminho:bruxo" },
      { type: "skill", skillId: "Ofício (alquimista)" },
    ],
    grants: [], sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-conhecimento-magico", name: "Conhecimento Mágico", category: "class",
    description: "Você aprende duas magias de qualquer círculo que possa lançar. Você pode escolher este poder quantas vezes quiser.",
    prerequisites: [],
    grants: [
      {
        type: "choice",
        choiceId: "arcanista-conhecimento-magico:magias",
        pick: 2,
        label: "Duas magias arcanas",
        options: [],
        query: { entity: "spell", upToMaxCircle: true, tradition: "arcana" },
      },
    ],
    sourceClasses: ["arcanista"], // ponytail: aprender magias específicas via choice/query de spell — não modelado como grant automático aqui.
  },
  {
    id: "arcanista-contramagica-aprimorada", name: "Contramágica Aprimorada", category: "class",
    description: "Uma vez por rodada, você pode fazer uma contramágica como reação.",
    // Dissipar Magia é MAGIA, não poder: como `power` o pré-requisito nunca era
    // cumprido e o poder ficava para sempre travado (e, com ele, Contramágica
    // Superior, que o exige).
    prerequisites: [{ type: "spellKnown", spellId: "dissipar-magia" }],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-envolto-em-misterio", name: "Envolto em Mistério", category: "class",
    description: "Sua aparência e postura assombrosas permitem manipular e assustar. +5 em Enganação e Intimidação contra pessoas não treinadas em Conhecimento ou Misticismo.",
    prerequisites: [],
    grants: [
      { type: "conditional", when: "alvo-leigo-em-magia", grants: [
        { type: "skillBonus", skill: "Enganação", value: 5 },
        { type: "skillBonus", skill: "Intimidação", value: 5 },
      ] },
    ],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-escriba-arcano", name: "Escriba Arcano", category: "class",
    description: "Você pode aprender magias copiando pergaminhos e grimórios de outros magos (1 dia de trabalho + T$250 por PM necessário para lançar a magia).",
    prerequisites: [
      { type: "power", powerId: "arcanista-caminho:mago" },
      { type: "skill", skillId: "Conhecimento" },
    ],
    grants: [], sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-especialista-em-escola", name: "Especialista em Escola", category: "class",
    description: "Escolha uma escola de magia. A CD para resistir a suas magias dessa escola aumenta em +2.",
    prerequisites: [
      { type: "powerAnyOf", powerIds: ["arcanista-caminho:bruxo", "arcanista-caminho:mago"] },
    ],
    grants: [], sourceClasses: ["arcanista"], // ponytail: CD por escola escolhida — sem Grant de CD-de-magia-por-escola.
  },
  {
    id: "arcanista-familiar", name: "Familiar", category: "class",
    description: "Você possui um animal de estimação mágico (veja Familiares Arcanos).",
    prerequisites: [], grants: [], sourceClasses: ["arcanista"], // ponytail: parceiro/companheiro — sistema de parceiros não modelado no engine ainda.
  },
  {
    id: "arcanista-fluxo-de-mana", name: "Fluxo de Mana", category: "class",
    description: "Você pode manter dois efeitos sustentados ativos simultaneamente com apenas uma ação livre, pagando o custo de cada um.",
    prerequisites: [{ type: "level", min: 10 }], grants: [], sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-foco-vital", name: "Foco Vital", category: "class",
    description: "Se estiver segurando seu foco e sofrer dano que o levaria a 0 PV ou menos, fica com 1 PV e o foco perde PV igual ao excedente, até ser destruído.",
    prerequisites: [{ type: "power", powerId: "arcanista-caminho:bruxo" }],
    grants: [], sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-fortalecimento-arcano", name: "Fortalecimento Arcano", category: "class",
    description: "A CD para resistir a suas magias aumenta em +1 (ou +2 se puder lançar magias de 4º círculo).",
    prerequisites: [{ type: "level", min: 5 }], grants: [], sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-heranca-aprimorada", name: "Herança Aprimorada", category: "class",
    description: "Você recebe a herança aprimorada de sua linhagem sobrenatural.",
    // Feiticeiro apenas. Os efeitos NÃO ficam aqui: um poder só não sabe qual
    // linhagem o personagem tem — quem sabe é a escolha do caminho, então a
    // linhagem emite a herança atrás de um conditional que checa este poder
    // (ver engine/arcanePath.ts).
    prerequisites: [
      { type: "power", powerId: "arcanista-caminho:feiticeiro" },
      { type: "level", min: 6 },
    ],
    grants: [], sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-heranca-superior", name: "Herança Superior", category: "class",
    description: "Você recebe a herança superior de sua linhagem sobrenatural.",
    // Como a Aprimorada: o efeito vem da linhagem, atrás de um conditional que
    // checa este poder (engine/arcanePath.ts).
    prerequisites: [{ type: "power", powerId: "arcanista-heranca-aprimorada" }, { type: "level", min: 11 }],
    grants: [], sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-magia-pungente", name: "Magia Pungente", category: "class",
    description: "Quando lança uma magia, você pode pagar 1 PM para aumentar em +2 a CD para resistir a ela.",
    prerequisites: [], grants: [], sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-mestre-em-escola", name: "Mestre em Escola", category: "class",
    description: "Escolha uma escola de magia (já especializada). O custo para lançar magias dessa escola diminui em –1 PM.",
    prerequisites: [{ type: "power", powerId: "arcanista-especialista-em-escola" }, { type: "level", min: 8 }],
    grants: [], sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-poder-magico", name: "Poder Mágico", category: "class",
    description: "Você recebe +1 PM por nível de arcanista. Pode escolher este poder uma segunda vez, para +2 PM por nível.",
    prerequisites: [], grants: [{ type: "pm", perLevel: 1 }], sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-raio-arcano", name: "Raio Arcano", category: "class",
    description: "Ação padrão: dispara um raio em alcance curto causando 1d6 (escala +1d6 a cada círculo acima do 1º) de dano de essência. Reflexos (CD atributo-chave) reduz à metade.",
    prerequisites: [],
    // Cadastrada em constants/spells.ts como "raio-arcano" só para entrar no
    // mesmo grantedSpells que Orar/Truque Mágico já usam — sem isso o poder
    // era escolhido e não aparecia em lugar nenhum da ficha (nem magia
    // conhecida, nem qualquer outro efeito).
    grants: [{ type: "spell", spellId: "raio-arcano" }],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-raio-elemental", name: "Raio Elemental", category: "class",
    description: "Quando usa Raio Arcano, pode pagar 1 PM para causar dano de ácido/eletricidade/fogo/frio/trevas, aplicando uma condição extra em falha no Reflexos.",
    prerequisites: [{ type: "power", powerId: "arcanista-raio-arcano" }], grants: [], sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-raio-poderoso", name: "Raio Poderoso", category: "class",
    description: "Os dados de dano do seu Raio Arcano aumentam para d8 e o alcance dele aumenta para médio.",
    prerequisites: [{ type: "power", powerId: "arcanista-raio-arcano" }], grants: [], sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-tinta-do-mago", name: "Tinta do Mago", category: "class",
    description: "Você pode criar pergaminhos, como se tivesse o poder Escrever Pergaminho. Se tiver ambos, o custo para criar pergaminhos é reduzido à metade.",
    prerequisites: [{ type: "skill", skillId: "Ofício (escriba)" }], grants: [], sourceClasses: ["arcanista"],
  },
  // ── Heróis de Arton ──────────────────────────────────────
  {
    id: "arcanista-agrilhoar-os-caidos", name: "Agrilhoar os Caídos", category: "class",
    description: "Quando uma de suas magias de necromancia reduz os PV de um inimigo vivo a 0 ou menos, você aprisiona parte do espírito dele. Para cada espírito, você recebe +2 na Defesa e em testes de resistência; pode libertar um para causar +2d6 de dano de trevas.",
    prerequisites: [{ type: "level", min: 3 }],
    grants: [],
    sourceClasses: ["arcanista"],
    // ponytail: o bônus escala com espíritos ACUMULADOS em jogo — recurso de
    // cena que a ficha não rastreia.
  },
  {
    id: "arcanista-alquimia-arcana", name: "Alquimia Arcana", category: "class",
    description: "A CD para resistir aos preparados alquímicos e poções que você usa aumenta em +1 para cada círculo de magia a que você tiver acesso.",
    prerequisites: [{ type: "skill", skillId: "Ofício" }],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-apoteose-celestial", name: "Apoteose Celestial", category: "class",
    description: "Você recebe +1 em Sabedoria e aprende uma magia divina de cada círculo a que tenha acesso. Entretanto, sua Constituição diminui em –1.",
    prerequisites: [
      { type: "power", powerId: "arcanista-heranca-superior" },
      { type: "level", min: 17 },
    ],
    grants: [
      { type: "attribute", attr: "wis", value: 1 },
      { type: "attribute", attr: "con", value: -1 },
      {
        type: "choice",
        choiceId: "arcanista-apoteose-celestial:magias",
        pick: 1,
        label: "Uma magia divina por círculo acessível",
        options: [],
        query: { entity: "spell", upToMaxCircle: true, tradition: "divina", divine: true },
      },
    ],
    sourceClasses: ["arcanista"],
    // ponytail: "uma magia de CADA círculo" viraria N escolhas separadas; o
    // choice cobra uma e o resto fica a cargo da mesa.
  },
  {
    id: "arcanista-apoteose-draconica", name: "Apoteose Dracônica", category: "class",
    description: "As magias do seu elemento escolhido causam +1 ponto de dano por dado e, contra criaturas imunes a esse elemento, ainda causam metade do dano. Contudo, você não pode mais lançar magias do tipo oposto.",
    prerequisites: [
      { type: "power", powerId: "arcanista-heranca-superior" },
      { type: "level", min: 17 },
    ],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-apoteose-feerica", name: "Apoteose Feérica", category: "class",
    description: "Sempre que um ou mais inimigos falharem em um teste de Vontade contra uma de suas magias, você recebe 1 PM temporário cumulativo até o fim da cena (2 se a magia for de encantamento ou ilusão). Contudo, não pode mais lançar magias de convocação e necromancia.",
    prerequisites: [
      { type: "power", powerId: "arcanista-heranca-superior" },
      { type: "level", min: 17 },
    ],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-apoteose-rubra", name: "Apoteose Rubra", category: "class",
    description: "Escolha uma magia que cause dano de cada círculo a que tem acesso: o tipo de dano dessas magias muda para psíquico. Quando lança uma magia de dano psíquico, você soma seu total de poderes da Tormenta na rolagem de dano. Conta como poder da Tormenta (exceto para perda de Carisma).",
    prerequisites: [
      { type: "power", powerId: "arcanista-heranca-superior" },
      { type: "level", min: 17 },
    ],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-linha-de-frente", name: "Arcanista de Linha de Frente", category: "class",
    description: "Quando você lança uma magia, criaturas adjacentes sofrem –2 em seus testes de resistência contra ela e, se ela causar dano, causa um dado extra do mesmo tipo.",
    prerequisites: [],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-asas-de-sapo", name: "Asas de Sapo", category: "class",
    description: "Você pode empunhar dois catalisadores diferentes em uma mão ao mesmo tempo e, quando lança uma magia, pode gastar ambos para aplicar seus efeitos.",
    prerequisites: [{ type: "skill", skillId: "Ofício" }],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-contingencia-arcana", name: "Contingência Arcana", category: "class",
    description: "Quando lança Runa de Proteção com o aprimoramento que muda o alvo para \"você\", pode substituir o componente material da magia por uma penalidade em PM igual ao círculo da magia inscrita na runa.",
    prerequisites: [],
    grants: [],
    sourceClasses: ["arcanista"],
    // ponytail: o livro pede a magia Runa de Proteção como pré-requisito; ela
    // não está no catálogo de magias, e um id inexistente travaria o poder.
  },
  {
    id: "arcanista-contramagica-superior", name: "Contramágica Superior", category: "class",
    description: "Quando anula uma magia com uma contramágica, você recebe PM temporários iguais ao círculo da magia anulada (limitado pelos PM que gastou para anular).",
    prerequisites: [
      { type: "power", powerId: "arcanista-contramagica-aprimorada" },
      { type: "level", min: 9 },
    ],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-especialista-em-invocacoes", name: "Especialista em Invocações", category: "class",
    description: "Você soma seu atributo-chave na Defesa de suas criaturas conjuradas por habilidades mágicas (incluindo capangas) e a ação necessária para comandá-las diminui em um passo.",
    prerequisites: [],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-familiar-aprimorado", name: "Familiar Aprimorado", category: "class",
    description: "Seu familiar pode falar e passa a fornecer um segundo benefício, escolhido entre os tipos comuns de familiares.",
    prerequisites: [
      { type: "power", powerId: "arcanista-familiar" },
      { type: "level", min: 5 },
    ],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-ingrediente-especial", name: "Ingrediente Especial", category: "class",
    description: "Quando usa uma poção, você pode usar um catalisador e aplicar seus efeitos a ela.",
    prerequisites: [
      { type: "power", powerId: "arcanista-caldeirao-do-bruxo" },
      { type: "level", min: 5 },
    ],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-magia-performatica", name: "Magia Performática", category: "class",
    description: "Ao lançar uma magia diante de criaturas inteligentes, pode fazer um teste de Atuação (CD 20 + custo em PM da magia). Se passar, a CD da magia aumenta em +1 (mais +1 por 10 pontos acima da CD). Se falhar, a magia não funciona.",
    prerequisites: [
      { type: "attribute", attr: "cha", min: 1 },
      { type: "skill", skillId: "Atuação" },
    ],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-memoria-subita", name: "Memória Súbita", category: "class",
    description: "Escolha uma de suas magias que não esteja memorizada. Você pode gastar uma ação de movimento para memorizá-la até o fim da cena; em troca, uma de suas outras magias memorizadas deixa de estar memorizada.",
    prerequisites: [{ type: "power", powerId: "arcanista-caminho:mago" }],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-o-proprio-sangue", name: "O Próprio Sangue", category: "class",
    description: "Se você aprender novamente como feiticeiro uma magia que já possa lançar por outra habilidade, a CD para resistir a ela aumenta em +2.",
    prerequisites: [{ type: "power", powerId: "arcanista-caminho:feiticeiro" }],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-raio-dividido", name: "Raio Dividido", category: "class",
    description: "Você pode usar Raio Arcano como uma ação completa, em vez de padrão. Se fizer isso, ele afeta um número de alvos igual ao seu atributo-chave.",
    prerequisites: [
      { type: "power", powerId: "arcanista-raio-arcano" },
      { type: "level", min: 5 },
    ],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-sifao-de-mana", name: "Sifão de Mana", category: "class",
    description: "Quando você lança uma magia e pelo menos um inimigo falha no teste de resistência contra ela, você recupera PM iguais ao círculo da magia (limitado pelo total gasto nela).",
    prerequisites: [{ type: "level", min: 17 }],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-trama-celere", name: "Trama Célere", category: "class",
    description: "Uma vez por rodada, quando usa uma ação padrão para lançar uma magia, você pode gastar 2 PM para lançar uma segunda magia de 1º círculo como ação livre, pagando seu custo em PM normalmente.",
    prerequisites: [{ type: "level", min: 9 }],
    grants: [],
    sourceClasses: ["arcanista"],
  },
  {
    id: "arcanista-transliteracao-impossivel", name: "Transliteração Impossível", category: "class",
    description: "Quando usa um pergaminho de uma magia que conheça, você recebe +2 PM para gastar em aprimoramentos e a magia não pode ser anulada por contramágica.",
    prerequisites: [{ type: "power", powerId: "arcanista-escriba-arcano" }],
    grants: [],
    sourceClasses: ["arcanista"],
  },
];

// ── Bárbaro ────────────────────────────────────────────────
const BARBARO_POWERS: Power[] = [
  {
    id: "barbaro-alma-de-bronze", name: "Alma de Bronze", category: "class",
    description: "Quando entra em fúria, você recebe PV temporários iguais a seu nível + Força.",
    prerequisites: [], grants: [], sourceClasses: ["barbaro"], // ponytail: PV temporário condicional a ativar Fúria — sem Grant de PV temporário-por-gatilho.
  },
  {
    id: "barbaro-brado-assustador", name: "Brado Assustador", category: "class",
    description: "Ação de movimento + 1 PM: todos os inimigos em alcance curto ficam vulneráveis até o fim da cena.",
    // ponytail: o livro também exige o poder "Medo", que não existe no
    // catálogo — apontar para um id inexistente deixava Brado Assustador
    // impossível de escolher (o pré-requisito nunca era cumprido).
    prerequisites: [{ type: "skill", skillId: "Intimidação" }],
    grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-critico-brutal", name: "Crítico Brutal", category: "class",
    description: "Seu multiplicador de crítico com armas corpo a corpo e de arremesso aumenta em +1.",
    prerequisites: [{ type: "level", min: 6 }],
    grants: [{ type: "critModifier", multiplierBonus: 1, weaponGroup: "melee-thrown" }], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-espirito-inquebravel", name: "Espírito Inquebrável", category: "class",
    description: "Enquanto em fúria, você não fica inconsciente por estar com 0 PV ou menos.",
    prerequisites: [{ type: "power", powerId: "barbaro-alma-de-bronze" }], grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-esquiva-sobrenatural", name: "Esquiva Sobrenatural", category: "class",
    description: "Você nunca fica surpreendido.", prerequisites: [], grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-forca-indomavel", name: "Força Indomável", category: "class",
    description: "Você pode gastar 1 PM para somar seu nível em um teste de Força ou Atletismo, mesmo após rolar o dado.",
    prerequisites: [], grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-frenesi", name: "Frenesi", category: "class",
    description: "Uma vez por rodada, em fúria e usando agredir corpo a corpo, pode gastar 2 PM para um ataque adicional.",
    prerequisites: [], grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-furia-da-savana", name: "Fúria da Savana", category: "class",
    description: "Deslocamento +3m. O bônus de Fúria também se aplica a armas de arremesso.",
    prerequisites: [], grants: [{ type: "movement", mode: "walk", value: 3, kind: "bonus" }], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-furia-raivosa", name: "Fúria Raivosa", category: "class",
    description: "Se sua Fúria fosse terminar por falta de ataque, pode pagar 1 PM para continuar em fúria nesta rodada.",
    prerequisites: [], grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-golpe-poderoso", name: "Golpe Poderoso", category: "class",
    description: "Ao acertar um ataque corpo a corpo, pode gastar 1 PM para causar um dado extra de dano do mesmo tipo.",
    prerequisites: [], grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-investida-imprudente", name: "Investida Imprudente", category: "class",
    description: "Numa investida, pode aumentar a penalidade na Defesa para –5 para receber +1d12 na rolagem de dano deste ataque.",
    prerequisites: [], sourceClasses: ["barbaro"],
    activation: "active",
    grants: [
      { type: "defense", value: -5 },
      { type: "damageDice", byLevel: [{ min: 1, dice: "1d12" }] },
    ],
  },
  {
    id: "barbaro-pele-de-ferro", name: "Pele de Ferro", category: "class",
    description: "+2 na Defesa, apenas se não estiver usando armadura pesada.",
    prerequisites: [], grants: [{ type: "conditional", when: "sem-armadura-pesada", grants: [{ type: "defense", value: 2 }] }],
    sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-pele-de-aco", name: "Pele de Aço", category: "class",
    description: "O bônus de Pele de Ferro aumenta para +5.",
    prerequisites: [{ type: "power", powerId: "barbaro-pele-de-ferro" }, { type: "level", min: 8 }],
    grants: [], sourceClasses: ["barbaro"], // ponytail: substituir/aumentar bônus de outro poder — engine soma grants, não substitui; modelar como delta exigiria remover o antigo.
  },
  {
    id: "barbaro-sangue-dos-inimigos", name: "Sangue dos Inimigos", category: "class",
    description: "Em fúria, ao fazer crítico ou reduzir inimigo a 0 PV, ganha bônus cumulativo de +1 em ataque/dano (limitado pelo nível) até o fim da cena.",
    prerequisites: [], grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-superstição", name: "Superstição", category: "class",
    description: "Você recebe resistência a magia +2.",
    prerequisites: [],
    // "Resistência a magia +2" = +2 nos testes de resistência CONTRA magia:
    // condicional situacional, some na ficha como linha marcável na rolagem.
    grants: [
      { type: "conditional", when: "vs-magia", grants: [
        { type: "skillBonus", skill: "Fortitude", value: 2 },
        { type: "skillBonus", skill: "Reflexos", value: 2 },
        { type: "skillBonus", skill: "Vontade", value: 2 },
      ] },
    ],
    sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-totem-espiritual", name: "Totem Espiritual", category: "class",
    description: "Soma sua Sabedoria no total de PM. Escolhe um animal totêmico e aprende a magia concedida por ele (atributo-chave Sabedoria), podendo lançá-la mesmo em fúria.",
    prerequisites: [{ type: "attribute", attr: "wis", min: 1 }, { type: "level", min: 4 }],
    grants: [{ type: "pm", value: { attr: "wis" } }], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-vigor-primal", name: "Vigor Primal", category: "class",
    description: "Ação de movimento + 1 PM: recupera 1d12 PV (mais 1d12 a cada 2 PM extras).",
    prerequisites: [], grants: [], sourceClasses: ["barbaro"],
  },
  // ── Heróis de Arton ──────────────────────────────────────
  // Brados: ação de movimento + 1 PM, alcance curto (quadro do livro). Todos
  // são ativos com alvo — ficam como flag, salvo a parte passiva.
  {
    id: "barbaro-alma-inabalavel", name: "Alma Inabalável", category: "class",
    description: "Quando faz um teste de resistência, você pode gastar 1 PM para substituir a perícia normal por Intimidação. Se passar e a fonte for uma criatura, ela fica abalada por 1d4 rodadas.",
    prerequisites: [{ type: "skill", skillId: "Intimidação" }],
    grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-ampliar-brado", name: "Ampliar Brado", category: "class",
    description: "O alcance de seus brados aumenta para médio e a CD para resistir a eles aumenta em +2.",
    prerequisites: [], grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-arremesso-violento", name: "Arremesso Violento", category: "class",
    description: "Enquanto está em fúria, o dano e o alcance de suas armas de arremesso aumentam em um passo e a penalidade por arremessar armas sem alcance diminui para –2.",
    prerequisites: [{ type: "power", powerId: "barbaro-furia-da-savana" }],
    activation: "active",
    grants: [{ type: "damageStep", value: 1, weaponGroup: "arremesso" }],
    sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-beberrao-selvagem", name: "Beberrão Selvagem", category: "class",
    description: "Você pode gastar uma ação de movimento para ingerir um preparado alquímico de dano, armazenando 3 cargas na boca. Até o fim da cena, ao acertar um ataque corpo a corpo pode gastar uma carga para causar o dano do preparado.",
    prerequisites: [{ type: "attribute", attr: "con", min: 3 }],
    grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-brado-assombroso", name: "Brado: Assombroso", category: "class",
    description: "Gaste PM limitado pela sua Constituição: para cada PM, causa 1d6 de dano psíquico em todos os inimigos no alcance do brado (Von CD Con reduz à metade). Medo.",
    prerequisites: [{ type: "power", powerId: "barbaro-brado-assustador" }],
    grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-brado-retardante", name: "Brado: Retardante", category: "class",
    description: "Você dá um berro que faz seus inimigos hesitarem. Criaturas a sua escolha no alcance do brado ficam lentas por 1 rodada. Medo.",
    prerequisites: [], grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-brado-sismico", name: "Brado: Sísmico", category: "class",
    description: "Um brado que faz o chão tremer: criaturas no alcance ficam vulneráveis por 1d4 rodadas e caídas (Fort CD For reduz para vulneráveis por 1 rodada). Quem já estava vulnerável fica desprevenido pelo mesmo tempo.",
    prerequisites: [
      { type: "powerAnyOf", powerIds: ["barbaro-brado-assustador", "barbaro-brado-retardante", "barbaro-brado-assombroso"] },
    ],
    grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-brado-vitorioso", name: "Brado Vitorioso", category: "class",
    description: "Quando faz um acerto crítico ou reduz um inimigo a 0 ou menos PV enquanto está em fúria, você pode usar um dos seus poderes de brado como ação livre.",
    prerequisites: [
      { type: "power", powerId: "barbaro-brado-assustador" },
      { type: "power", powerId: "barbaro-sangue-dos-inimigos" },
    ],
    grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-enigma-do-aco", name: "Enigma do Aço", category: "class",
    description: "Se estiver empunhando uma arma mundana, você recebe +5 em testes de ataque e causa dois dados extras de dano do mesmo tipo.",
    prerequisites: [{ type: "level", min: 17 }],
    grants: [
      {
        type: "conditional",
        when: "empunhando-arma-mundana",
        grants: [{ type: "attackBonus", source: { flat: 5 } }],
      },
    ],
    sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-espiritualista", name: "Espiritualista", category: "class",
    description: "Você recebe +1 PM a cada nível ímpar. Além disso, aprende e pode lançar uma magia adicional definida pelo seu animal totêmico (atributo-chave Sabedoria), podendo lançá-la e sustentá-la mesmo em fúria.",
    prerequisites: [
      { type: "attribute", attr: "wis", min: 2 },
      { type: "power", powerId: "barbaro-totem-espiritual" },
      { type: "level", min: 6 },
    ],
    grants: [
      {
        type: "choice",
        choiceId: "barbaro-espiritualista:magia",
        pick: 1,
        label: "A magia do seu animal totêmico",
        options: [
          "augurio", "voz-divina", "fisico-divino", "localizacao",
          "camuflagem-ilusoria", "vestimenta-da-fe", "soco-de-arsenal",
        ].map((spellId) => ({ type: "spell" as const, spellId, castingAttr: "wis" as const, divine: true })),
      },
    ],
    sourceClasses: ["barbaro"],
    // ponytail: o "+1 PM a cada nível ímpar" não cabe em Scaled (que é linear
    // por nível/patamar) e a magia do Falcão (Mapear) não está no catálogo.
  },
  {
    id: "barbaro-furia-bestial", name: "Fúria Bestial", category: "class",
    description: "Enquanto você está em fúria, o dano das suas armas naturais aumenta em dois passos e o multiplicador de crítico delas aumenta em +1.",
    prerequisites: [],
    activation: "active",
    grants: [
      { type: "damageStep", value: 2, weaponGroup: "natural" },
      { type: "critModifier", multiplierBonus: 1, weaponGroup: "natural" },
    ],
    sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-furia-elemental", name: "Fúria Elemental", category: "class",
    description: "Escolha um elemento entre ácido, eletricidade, fogo ou frio. Enquanto está em fúria e faz um ataque em que aplique seus benefícios, você causa +1d12 pontos de dano do tipo escolhido.",
    prerequisites: [
      { type: "power", powerId: "barbaro-totem-espiritual" },
      { type: "level", min: 11 },
    ],
    activation: "active",
    grants: [{ type: "damageDice", byLevel: [{ min: 1, dice: "1d12" }] }],
    sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-impiedoso", name: "Impiedoso", category: "class",
    description: "Você recebe +2 em testes de ataque, rolagens de dano e na CD de suas habilidades contra criaturas vulneráveis.",
    prerequisites: [],
    grants: [
      {
        type: "conditional",
        when: "alvo-vulneravel",
        grants: [
          { type: "attackBonus", source: { flat: 2 } },
          { type: "damageBonus", source: { flat: 2 } },
        ],
      },
    ],
    sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-invocar-os-ancestrais", name: "Invocar os Ancestrais", category: "class",
    description: "Ação completa + 2 PM: invoca 1d4+1 ancestrais capangas incorpóreos em alcance curto. Cada um fornece +2 cumulativo em rolagens de dano a um personagem adjacente e pode ser gasto para um ataque adicional.",
    prerequisites: [
      { type: "power", powerId: "barbaro-totem-espiritual" },
      { type: "level", min: 11 },
    ],
    grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-manifestar-totem", name: "Manifestar Totem", category: "class",
    description: "Escolha um tipo de parceiro. Você pode gastar 3 PM e uma ação de movimento para invocar uma manifestação espiritual do seu animal totêmico até o fim da cena, como parceiro veterano do tipo escolhido.",
    prerequisites: [
      { type: "power", powerId: "barbaro-totem-espiritual" },
      { type: "level", min: 7 },
    ],
    grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-recuperacao-gutural", name: "Recuperação Gutural", category: "class",
    description: "Quando usa um brado enquanto está em fúria, você recebe PV temporários iguais à metade do seu nível + sua Força.",
    prerequisites: [
      { type: "power", powerId: "barbaro-alma-de-bronze" },
      { type: "powerAnyOf", powerIds: ["barbaro-brado-assustador", "barbaro-brado-retardante", "barbaro-brado-assombroso", "barbaro-brado-sismico"] },
    ],
    grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-regeneracao-sobrenatural", name: "Regeneração Sobrenatural", category: "class",
    description: "Enquanto está em fúria e com menos da metade de seus PV máximos, você tem Cura Acelerada 5.",
    prerequisites: [
      { type: "attribute", attr: "con", min: 5 },
      { type: "power", powerId: "barbaro-vigor-primal" },
      { type: "level", min: 5 },
    ],
    grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-revide", name: "Revide", category: "class",
    description: "Uma vez por rodada, quando sofre dano de um ataque corpo a corpo enquanto está em fúria, você pode gastar 2 PM para fazer um ataque corpo a corpo contra quem o atacou.",
    prerequisites: [
      { type: "power", powerId: "barbaro-frenesi" },
      { type: "level", min: 11 },
    ],
    grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-rigidez-selvagem", name: "Rigidez Selvagem", category: "class",
    description: "Enquanto está em fúria, você soma o bônus da fúria na Defesa, em Fortitude e em redução de dano.",
    prerequisites: [], grants: [], sourceClasses: ["barbaro"],
  },
  {
    id: "barbaro-sede-sanguinaria", name: "Sede Sanguinária", category: "class",
    description: "Enquanto está em fúria, quando faz um acerto crítico ou reduz um inimigo a 0 PV ou menos, você recupera 10 PV e 2 PM.",
    prerequisites: [
      { type: "power", powerId: "barbaro-sangue-dos-inimigos" },
      { type: "level", min: 5 },
    ],
    grants: [], sourceClasses: ["barbaro"],
  },
];

// ── Bardo ──────────────────────────────────────────────────
const BARDO_POWERS: Power[] = [
  {
    id: "bardo-arte-magica", name: "Arte Mágica", category: "class",
    description: "Enquanto sob efeito de Inspiração, a CD para resistir a suas magias de bardo aumenta em +2.",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-aumentar-repertorio", name: "Aumentar Repertório", category: "class",
    description: "Aprende duas magias de qualquer círculo que possa lançar, dentro de suas escolas. Pode escolher quantas vezes quiser.",
    // ponytail: a restrição "dentro das suas escolas" não é aplicada — as
    // escolas do bardo são escolha de criação e o resolvedor de query ainda
    // não recebe esse filtro. O picker oferece o círculo certo; a escola fica
    // por conta do jogador/mestre.
    prerequisites: [],
    grants: [
      {
        type: "choice",
        choiceId: "bardo-aumentar-repertorio:magias",
        pick: 2,
        label: "Duas magias arcanas",
        options: [],
        query: { entity: "spell", upToMaxCircle: true, tradition: "arcana" },
      },
    ],
    sourceClasses: ["bardo"],
  },
  {
    id: "bardo-danca-das-laminas", name: "Dança das Lâminas", category: "class",
    description: "Ao lançar magia com ação padrão, pode gastar 1 PM para fazer um ataque corpo a corpo como ação livre.",
    prerequisites: [{ type: "power", powerId: "bardo-esgrima-magica" }, { type: "level", min: 10 }],
    grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-esgrima-magica", name: "Esgrima Mágica", category: "class",
    description: "Sob efeito de Inspiração, pode substituir testes de Luta por testes de Atuação com armas leves ou de uma mão.",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-estrelato", name: "Estrelato", category: "class",
    description: "Quando usa Atuação para impressionar uma plateia, o bônus em perícias baseadas em Carisma aumenta para +5.",
    prerequisites: [{ type: "level", min: 6 }], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-fascinar-em-massa", name: "Fascinar em Massa", category: "class",
    description: "Música: Balada Fascinante pode gastar +2 PM para afetar todas as criaturas escolhidas no alcance.",
    prerequisites: [{ type: "power", powerId: "bardo-musica-balada-fascinante" }], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-golpe-elemental", name: "Golpe Elemental", category: "class",
    description: "Sob Inspiração, ao acertar ataque corpo a corpo, pode gastar 1 PM para 1d6 de dano extra elemental à escolha.",
    prerequisites: [{ type: "power", powerId: "bardo-golpe-magico" }], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-golpe-magico", name: "Golpe Mágico", category: "class",
    description: "Sob Inspiração, ao acertar ataque corpo a corpo, recebe 2 PM temporários cumulativos (máximo por cena = nível).",
    prerequisites: [{ type: "power", powerId: "bardo-esgrima-magica" }], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-inspiracao-marcial", name: "Inspiração Marcial", category: "class",
    description: "Quando usa Inspiração, você e aliados também aplicam o bônus em rolagens de dano.",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-lendas-e-historias", name: "Lendas e Histórias", category: "class",
    description: "Pode gastar 1 PM para rolar novamente um teste de Conhecimento, Misticismo, Nobreza ou Religião recém realizado.",
    prerequisites: [{ type: "attribute", attr: "int", min: 1 }], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-manipular", name: "Manipular", category: "class",
    description: "Pode gastar 1 PM para tornar uma criatura fascinada em enfeitiçada (Vontade CD Car anula).",
    prerequisites: [{ type: "power", powerId: "bardo-musica-balada-fascinante" }], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-manipular-em-massa", name: "Manipular em Massa", category: "class",
    description: "Manipular pode gastar +2 PM para afetar todas as criaturas escolhidas em alcance curto.",
    prerequisites: [
      { type: "power", powerId: "bardo-fascinar-em-massa" },
      { type: "power", powerId: "bardo-manipular" },
      { type: "level", min: 10 },
    ],
    grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-melodia-restauradora", name: "Melodia Restauradora", category: "class",
    description: "Música: Melodia Curativa pode gastar +2 PM para remover uma condição escolhida (dentre uma lista) das criaturas afetadas.",
    prerequisites: [{ type: "power", powerId: "bardo-musica-melodia-curativa" }], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-mestre-dos-sussurros", name: "Mestre dos Sussurros", category: "class",
    description: "Testes de Investigação (informação) ou Enganação (intriga) rolam dois dados e usam o melhor. Testes sociais custam 1 hora em vez de 1 dia.",
    prerequisites: [
      { type: "attribute", attr: "cha", min: 1 },
      { type: "skillAnyOf", skillIds: ["Enganação", "Investigação"] },
    ],
    grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-musica-balada-fascinante", name: "Música: Balada Fascinante", category: "class",
    description: "Teste de Atuação oposto por Vontade: se passar, a criatura fica fascinada enquanto se concentrar.",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-musica-cancao-assustadora", name: "Música: Canção Assustadora", category: "class",
    description: "Teste de Atuação oposto por Vontade de cada criatura escolhida: falha deixa abalado até o fim da cena.",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-musica-melodia-curativa", name: "Música: Melodia Curativa", category: "class",
    description: "Criaturas escolhidas no alcance recuperam 1d6 PV; +1d6 por PM extra gasto.",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-parodia", name: "Paródia", category: "class",
    description: "Uma vez por rodada, ao ver alguém lançar magia em alcance médio, pode pagar 1 PM e testar Atuação para poder lançar essa magia até o fim do próximo turno.",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-prestidigitacao", name: "Prestidigitação", category: "class",
    description: "Em uma ação padrão, testa Atuação (CD 15 + custo em PM) para lançar uma magia de ação completa ou menor como ação livre, dissimuladamente.",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  // ── Heróis de Arton ──────────────────────────────────────
  // "Triunfo do Amor" não entrou: o documento não traz o texto do poder.
  {
    id: "bardo-acorde-mistico", name: "Acorde Místico", category: "class",
    description: "Empunhando um instrumento musical, gaste uma ação padrão para um teste de Atuação oposto à Vontade de uma criatura em alcance curto. Vencendo, ela sofre 1d6 de dano de essência (+1d6 por círculo acima do 1º) e fica vulnerável por 1 rodada.",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-acorde-poderoso", name: "Acorde Poderoso", category: "class",
    description: "Os dados de dano do seu Acorde Místico aumentam para d10, o alcance aumenta para médio e, vencendo o teste oposto, a vítima fica desprevenida em vez de vulnerável.",
    prerequisites: [{ type: "power", powerId: "bardo-acorde-mistico" }],
    grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-adereco-musical", name: "Adereço Musical", category: "class",
    description: "Gaste 10 minutos para acoplar (ou desacoplar) um item esotérico a um instrumento musical. Isso permite empunhar o esotérico com a mesma mão do instrumento e usar seu efeito em Acorde Místico.",
    prerequisites: [{ type: "power", powerId: "bardo-acorde-mistico" }],
    grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-apresentacao-impactante", name: "Apresentação Impactante", category: "class",
    description: "Quando usa Inspiração, você impacta também os inimigos no alcance: na próxima vez que um deles fizer um teste de ataque ou resistência na cena, rola dois dados e usa o pior (uma vez por cena).",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-balada-do-atirador", name: "Balada do Atirador", category: "class",
    description: "Você pode usar Esgrima Mágica, e qualquer poder de bardo que a tenha como pré-requisito, com armas à distância leves ou de uma mão. Quando faz isso, pode substituir testes de Pontaria por Atuação.",
    prerequisites: [{ type: "power", powerId: "bardo-esgrima-magica" }],
    grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-celebridade-artoniana", name: "Celebridade Artoniana", category: "class",
    description: "No início de cada cena, gaste 3 PM para um teste de Atuação oposto à Vontade de uma criatura inteligente. Vencendo, ela se revela sua fã: você recebe +5 em testes de perícia contra ela e ela sofre –5 contra você até o fim da aventura.",
    prerequisites: [
      { type: "power", powerId: "bardo-estrelato" },
      { type: "level", min: 17 },
    ],
    grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-danca-acrobatica", name: "Dança Acrobática", category: "class",
    description: "Você pode substituir testes de Acrobacia por Atuação. Quando faz isso para passar por um inimigo, ele só pode usar Acrobacia ou Iniciativa no teste oposto.",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-espada-encantada", name: "Espada Encantada", category: "class",
    description: "Quando você causa dano com seu Golpe Elemental, o alvo sofre uma condição conforme o tipo de dano: ácido (vulnerável), eletricidade (ofuscado), fogo (em chamas) ou frio (lento).",
    prerequisites: [{ type: "power", powerId: "bardo-golpe-elemental" }],
    grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-historia-de-acampamento", name: "História de Acampamento", category: "class",
    description: "Gaste 1 hora para entreter um número de pessoas igual ao seu nível. A recuperação de PM por descanso dessas pessoas aumenta em +1 por nível nesse dia.",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-inspiracao-espirituosa", name: "Inspiração Espirituosa", category: "class",
    description: "Na primeira vez que você usa Inspiração em cada combate, você e seus aliados recebem PM temporários iguais ao bônus fornecido por essa habilidade.",
    prerequisites: [{ type: "level", min: 11 }],
    grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-inspiracao-resoluta", name: "Inspiração Resoluta", category: "class",
    description: "Quando você usa Inspiração, você e seus aliados aplicam o bônus recebido na Defesa (além de testes de perícia).",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-inspiracao-revigorante", name: "Inspiração Revigorante", category: "class",
    description: "Quando você usa Inspiração, você e seus aliados recebem PV temporários iguais a 5 vezes o bônus fornecido.",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-magia-performatica", name: "Magia Performática", category: "class",
    description: "Ao lançar uma magia diante de criaturas inteligentes, pode fazer um teste de Atuação (CD 20 + custo em PM da magia). Se passar, a CD da magia aumenta em +1 (mais +1 por 10 pontos acima da CD). Se falhar, a magia não funciona.",
    prerequisites: [
      { type: "attribute", attr: "cha", min: 1 },
      { type: "skill", skillId: "Atuação" },
    ],
    grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-mago-vermelho", name: "Mago Vermelho", category: "class",
    description: "Empunhando uma arma leve ou ágil, você soma o círculo máximo de magias que pode lançar nos testes de ataque e nas rolagens de dano com ela. Além disso, a mão da arma é considerada livre para lançar magias.",
    prerequisites: [{ type: "skill", skillId: "Misticismo" }],
    grants: [], sourceClasses: ["bardo"],
    // ponytail: escala pelo CÍRCULO máximo de magia, que Scaled não expressa.
  },
  {
    id: "bardo-musica-marcha-vitoriosa", name: "Música: Marcha Vitoriosa", category: "class",
    description: "Faça um teste de Atuação. Para cada 10 pontos no resultado, seus aliados dentro do alcance recebem +1 em rolagens de dano por 1 rodada.",
    prerequisites: [
      { type: "power", powerId: "bardo-inspiracao-marcial" },
      { type: "level", min: 5 },
    ],
    grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-musica-requiem-sombrio", name: "Música: Réquiem Sombrio", category: "class",
    description: "Um cadáver de criatura Média ou menor no alcance se ergue como morto-vivo sob seu comando, como parceiro iniciante que não conta no seu limite. Você pode animar um máximo simultâneo igual ao seu Carisma.",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-musica-sonata-da-distracao", name: "Música: Sonata da Distração", category: "class",
    description: "Faça um teste de Atuação oposto pela Vontade de cada criatura a sua escolha no alcance. Alvos que falharem ficam desprevenidos por 1 rodada; os que passarem ficam imunes por 1 dia. Mental.",
    prerequisites: [], grants: [], sourceClasses: ["bardo"],
  },
  {
    id: "bardo-portas-da-fama", name: "Portas da Fama", category: "class",
    description: "Você recebe +10 em testes de Diplomacia, Enganação e Furtividade para entrar em lugares proibidos — as pessoas simplesmente presumem que você tem acesso a tudo.",
    prerequisites: [{ type: "power", powerId: "bardo-estrelato" }],
    grants: [
      {
        type: "conditional",
        when: "entrando-em-lugar-proibido",
        grants: [
          { type: "skillBonus", skill: "Diplomacia", value: 10 },
          { type: "skillBonus", skill: "Enganação", value: 10 },
          { type: "skillBonus", skill: "Furtividade", value: 10 },
        ],
      },
    ],
    sourceClasses: ["bardo"],
  },
  {
    id: "bardo-ressoar", name: "Ressoar", category: "class",
    description: "Quando lança uma magia que tenha apenas você como alvo, pode gastar 2 PM e fazer um teste de Atuação (CD 15 + custo em PM). Se passar, um aliado sob sua Inspiração em alcance curto é afetado pelo efeito básico da magia.",
    prerequisites: [{ type: "level", min: 17 }],
    grants: [], sourceClasses: ["bardo"],
  },
];

// ── Bucaneiro ──────────────────────────────────────────────
const BUCANEIRO_POWERS: Power[] = [
  {
    id: "bucaneiro-abusar-dos-fracos", name: "Abusar dos Fracos", category: "class",
    description: "Quando ataca uma criatura sob condição de medo, seu dano aumenta em um passo.",
    prerequisites: [{ type: "power", powerId: "bucaneiro-flagelo-dos-mares" }], grants: [], sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-amigos-no-porto", name: "Amigos no Porto", category: "class",
    description: "Em comunidade portuária, gasta 2 PM e testa Carisma (CD 10) para encontrar um amigo/parceiro por uma cena.",
    prerequisites: [{ type: "attribute", attr: "cha", min: 1 }, { type: "level", min: 6 }], grants: [], sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-aparar", name: "Aparar", category: "class",
    description: "Ao ser atingido por ataque corpo a corpo, gasta 1 PM para testar ataque com bônus igual ao nível; se superar, evita o ataque (arma leve/ágil).",
    prerequisites: [{ type: "power", powerId: "classe-esgrimista" }], grants: [], sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-apostador", name: "Apostador", category: "class",
    description: "Gasta um dia para jogar num jogo de azar, apostando T$100 a T$2.500 num teste de Jogatina (CD escalona com o valor).",
    prerequisites: [{ type: "skill", skillId: "Jogatina" }], grants: [], sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-ataque-acrobatico", name: "Ataque Acrobático", category: "class",
    description: "Ao se aproximar com Acrobacia/Atletismo e atacar no mesmo turno, +2 no teste de ataque e na rolagem de dano.",
    prerequisites: [], grants: [], sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-aventureiro-avido", name: "Aventureiro Ávido", category: "class",
    description: "Uma vez por rodada, gasta 5 PM (–2 PM com Surto Heroico) para uma ação padrão ou de movimento adicional.",
    prerequisites: [], grants: [], sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-bravata-audaz", name: "Bravata Audaz", category: "class",
    description: "Jura cumprir uma façanha específica; ao cumprir, seu limite máximo de PM aumenta em +2d6 até o fim da aventura.",
    prerequisites: [], grants: [], sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-bravata-imprudente", name: "Bravata Imprudente", category: "class",
    description: "Na 1ª rodada de combate, jura derrotar inimigos com uma restrição; ao vencer, +2 em ataque e margem de ameaça até o fim da aventura.",
    prerequisites: [], grants: [], sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-en-garde", name: "En Garde", category: "class",
    description: "Ação de movimento + 1 PM: até o fim da cena, +2 na margem de ameaça e +2 na Defesa com armas leves/ágeis.",
    activation: "active",
    prerequisites: [{ type: "power", powerId: "classe-esgrimista" }],
    grants: [
      { type: "critModifier", rangeBonus: 2, weaponGroup: "light-melee" },
      { type: "defense", value: 2 },
    ],
    sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-flagelo-dos-mares", name: "Flagelo dos Mares", category: "class",
    description: "Aprende e pode lançar Amedrontar (atributo-chave Carisma), não é uma habilidade mágica.",
    prerequisites: [{ type: "skill", skillId: "Intimidação" }],
    // Sem `divine`: a magia é arcana no catálogo e o poder diz explicitamente
    // que NÃO é habilidade mágica — o que muda aqui é só a chave de conjuração.
    grants: [{ type: "spell", spellId: "amedrontar", castingAttr: "cha" }],
    sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-foliao", name: "Folião", category: "class",
    description: "Em festas, a atitude de todas as pessoas em relação a você melhora em uma categoria.",
    prerequisites: [{ type: "attribute", attr: "cha", min: 1 }], grants: [], sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-grudar-o-cano", name: "Grudar o Cano", category: "class",
    description: "Ataque com arma de fogo contra oponente adjacente: não sofre –5 e aumenta o dano em um passo.",
    prerequisites: [{ type: "skill", skillId: "Luta" }, { type: "power", powerId: "inventor-balistica" }],
    grants: [], sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-pernas-do-mar", name: "Pernas do Mar", category: "class",
    description: "+2 em Acrobacia e Atletismo; avança deslocamento normal e não fica desprevenido equilibrando/escalando.",
    prerequisites: [], grants: [
      { type: "skillBonus", skill: "Acrobacia", value: 2 },
      { type: "skillBonus", skill: "Atletismo", value: 2 },
    ], sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-pistoleiro", name: "Pistoleiro", category: "class",
    description: "Proficiência com armas de fogo e +2 nas rolagens de dano com essas armas.",
    prerequisites: [], grants: [
      { type: "proficiency", proficiencyId: "firearms" },
      { type: "damageBonus", source: { flat: 2 }, weaponGroup: "firearms" },
    ], sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-presenca-paralisante", name: "Presença Paralisante", category: "class",
    description: "Soma Carisma em Iniciativa; se for o primeiro na iniciativa, ganha ação padrão extra na 1ª rodada.",
    prerequisites: [{ type: "attribute", attr: "cha", min: 1 }, { type: "level", min: 4 }],
    grants: [{ type: "skillBonus", skill: "Iniciativa", value: { attr: "cha" } }], sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-ripostar", name: "Ripostar", category: "class",
    description: "Ao usar Aparar e evitar o ataque, gasta 1 PM para um ataque corpo a corpo imediato contra o atacante.",
    prerequisites: [{ type: "power", powerId: "bucaneiro-aparar" }, { type: "level", min: 12 }],
    grants: [], sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-touche", name: "Touché", category: "class",
    description: "Ao se aproximar e atacar com arma leve/ágil no mesmo turno, gasta 2 PM para +1 passo de dano e +5 na margem de ameaça.",
    activation: "active",
    prerequisites: [{ type: "power", powerId: "classe-esgrimista" }, { type: "level", min: 10 }],
    grants: [
      { type: "damageStep", value: 1, weaponGroup: "light-melee" },
      { type: "critModifier", rangeBonus: 5, weaponGroup: "light-melee" },
    ],
    sourceClasses: ["bucaneiro"],
  },
  // ── Heróis de Arton ──────────────────────────────────────
  // En Garde já existe no catálogo (versão do livro básico) — o suplemento
  // repete o poder com outro texto, então não entra de novo.
  {
    id: "bucaneiro-contar-vantagem", name: "Contar Vantagem", category: "class",
    description: "Depois de concluir uma aventura, você pode gastar uma hora recontando-a de forma criativa a um NPC e fazer um teste de Enganação (CD 15, +5 por uso na mesma aventura). Se passar, pode usar um poder qualquer cujos pré-requisitos cumpra até o fim do dia.",
    prerequisites: [{ type: "skill", skillId: "Enganação" }, { type: "level", min: 11 }],
    grants: [],
    sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-pirouette", name: "Pirouette", category: "class",
    description: "Enquanto está sob efeito de En Garde, você pode gastar uma ação de movimento para receber +5 na Defesa por 1 rodada.",
    prerequisites: [{ type: "power", powerId: "bucaneiro-en-garde" }],
    grants: [],
    sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-remise", name: "Remise", category: "class",
    description: "Enquanto está sob efeito de En Garde, uma vez por rodada, quando usa a ação agredir, você pode gastar 2 PM para realizar um ataque adicional.",
    prerequisites: [
      { type: "power", powerId: "bucaneiro-en-garde" },
      { type: "level", min: 7 },
    ],
    grants: [],
    sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-sucesso-atrai-sucesso", name: "Sucesso Atrai Sucesso", category: "class",
    description: "Você pode gastar 2 PM para invocar uma onda de boa sorte: sempre que fizer um acerto crítico em um inimigo, recebe um bônus cumulativo de +2 nas rolagens de dano (limitado pelo seu Carisma) até o fim da cena.",
    prerequisites: [],
    grants: [],
    sourceClasses: ["bucaneiro"],
  },
  {
    id: "bucaneiro-pernas-do-mar-aprimoradas", name: "Pernas do Mar Aprimoradas", category: "class",
    description: "Você aprende e pode lançar a magia Passo das Águas (atributo-chave Carisma). A CD para resistir a ela aumenta em +2 se o alvo estiver submerso ou navegando, e você não sofre as penalidades normais por lutar submerso ou em um navio.",
    prerequisites: [{ type: "power", powerId: "bucaneiro-pernas-do-mar" }],
    // ponytail: Passo das Águas ainda não está no catálogo de magias — sem a
    // entrada, o grant apontaria para um id inexistente (o teste de índice de
    // magias pega isso). Volta a ser um `spell` real quando a magia existir.
    grants: [],
    sourceClasses: ["bucaneiro"],
  },
];

// ── Caçador ────────────────────────────────────────────────
const CACADOR_POWERS: Power[] = [
  {
    id: "cacador-armadilha-arataca", name: "Armadilha: Arataca", category: "class",
    description: "A vítima sofre 2d6 de perfuração e fica agarrada (escapa com Força/Acrobacia CD Sab).",
    prerequisites: [], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-armadilha-espinhos", name: "Armadilha: Espinhos", category: "class",
    description: "A vítima sofre 6d6 de perfuração; Reflexos (CD Sab) reduz à metade.",
    prerequisites: [], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-armadilha-laco", name: "Armadilha: Laço", category: "class",
    description: "Reflexos (CD Sab): se passar fica caída, se falhar fica agarrada.",
    prerequisites: [], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-armadilha-rede", name: "Armadilha: Rede", category: "class",
    description: "Todas as criaturas na área escolhida testam Reflexos (CD Sab) ou ficam enredadas; área vira terreno difícil.",
    prerequisites: [], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-bote", name: "Bote", category: "class",
    description: "Empunhando duas armas e fazendo investida, gasta 1 PM para ataque adicional com a arma secundária.",
    prerequisites: [{ type: "power", powerId: "classe-ambidestria" }, { type: "level", min: 6 }],
    grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-camuflagem", name: "Camuflagem", category: "class",
    description: "Gasta 2 PM para se esconder mesmo sem camuflagem ou cobertura disponível.",
    prerequisites: [{ type: "level", min: 6 }], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-chuva-de-laminas", name: "Chuva de Lâminas", category: "class",
    description: "Ao usar Ambidestria, gasta 2 PM para um ataque adicional com a arma primária, uma vez por rodada.",
    prerequisites: [
      { type: "attribute", attr: "dex", min: 19 },
      { type: "power", powerId: "classe-ambidestria" },
      { type: "level", min: 12 },
    ],
    grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-companheiro-animal", name: "Companheiro Animal", category: "class",
    description: "Recebe um companheiro animal (parceiro iniciante).",
    prerequisites: [{ type: "skill", skillId: "Adestramento" }], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-elo-com-a-natureza", name: "Elo com a Natureza", category: "class",
    description: "Soma Sabedoria no total de PM; aprende e pode lançar Caminhos da Natureza (atributo-chave Sabedoria).",
    prerequisites: [{ type: "attribute", attr: "wis", min: 1 }, { type: "level", min: 3 }],
    // A magia estava só na descrição: o PM entrava, a magia não. Mesma forma
    // que Elo Com a Natureza Maior (o poder que tem este como pré-requisito)
    // já usava pras magias dele.
    grants: [
      { type: "pm", value: { attr: "wis" } },
      { type: "spell", spellId: "caminhos-da-natureza", castingAttr: "wis", divine: true },
    ],
    sourceClasses: ["cacador"],
  },
  {
    id: "cacador-empatia-selvagem", name: "Empatia Selvagem", category: "class",
    description: "Comunica-se com animais por linguagem corporal; pode usar Adestramento para mudar atitude e pedir favores.",
    prerequisites: [], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-escaramuca", name: "Escaramuça", category: "class",
    description: "Ao se mover 6m+, +2 na Defesa e Reflexos e +1d8 em dano corpo a corpo/curto até o próximo turno; não sem armadura pesada.",
    prerequisites: [{ type: "attribute", attr: "dex", min: 2 }, { type: "level", min: 6 }],
    // ponytail: o +1d8 de dano depende do mesmo gatilho e ainda não tem como
    // ser representado numa linha situacional (ela soma um número ao teste).
    grants: [
      { type: "conditional", when: "apos-mover-6m", grants: [
        { type: "defense", value: 2 },
        { type: "skillBonus", skill: "Reflexos", value: 2 },
      ] },
    ],
    sourceClasses: ["cacador"],
  },
  {
    id: "cacador-escaramuca-superior", name: "Escaramuça Superior", category: "class",
    description: "Escaramuça aumenta para +5 na Defesa/Reflexos e +1d12 em dano.",
    prerequisites: [{ type: "power", powerId: "cacador-escaramuca" }, { type: "level", min: 12 }],
    grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-espreitar", name: "Espreitar", category: "class",
    description: "Marca da Presa dá +1 em perícias contra a criatura marcada por PM adicional gasto; dobra com Inimigo.",
    prerequisites: [], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-ervas-curativas", name: "Ervas Curativas", category: "class",
    description: "Ação completa + PM (limitado por Sabedoria): cura 2d6 PV ou remove envenenado por PM gasto, em si ou aliado adjacente.",
    prerequisites: [], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-inimigo-de", name: "Inimigo de (Criatura)", category: "class",
    description: "Escolhe um tipo de criatura/duas raças humanoides: Marca da Presa contra ele dobra os dados de bônus no dano. Repetível.",
    prerequisites: [], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-olho-do-falcao", name: "Olho do Falcão", category: "class",
    description: "Pode usar Marca da Presa em criaturas em alcance longo.",
    prerequisites: [], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-ponto-fraco", name: "Ponto Fraco", category: "class",
    description: "Marca da Presa: ataques contra a criatura marcada recebem +2 na margem de ameaça (dobra com Inimigo).",
    prerequisites: [], grants: [], sourceClasses: ["cacador"],
  },
  // ── Heróis de Arton ──────────────────────────────────────
  {
    id: "cacador-armadilha-alquimica", name: "Armadilha Alquímica", category: "class",
    description: "Quando prepara uma armadilha, você pode gastar uma dose de um preparado alquímico. As criaturas afetadas pela armadilha também sofrem os efeitos desse preparado automaticamente.",
    prerequisites: [],
    grants: [], sourceClasses: ["cacador"],
    // ponytail: o livro exige o poder Armadilheiro, ausente do catálogo.
  },
  {
    id: "cacador-avanco-do-predador", name: "Avanço do Predador", category: "class",
    description: "Uma vez por rodada, quando uma criatura marcada por sua Marca da Presa se afasta voluntariamente de você, você pode gastar 1 PM para se mover na direção dela.",
    prerequisites: [
      { type: "power", powerId: "classe-impeto" },
      { type: "level", min: 11 },
    ],
    grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-batedor-marcial", name: "Batedor Marcial", category: "class",
    description: "Você pode usar testes de Sobrevivência no lugar de testes de Guerra. Além disso, se passar em um teste para analisar terreno, na próxima vez que usar Marca da Presa nessa cena você recupera 1 PM.",
    prerequisites: [], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-curandeiro-dos-ermos", name: "Curandeiro dos Ermos", category: "class",
    description: "Você pode usar Ervas Curativas como uma ação de movimento e os dados de cura dessa habilidade aumentam para d8.",
    prerequisites: [{ type: "power", powerId: "cacador-ervas-curativas" }],
    grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-elo-com-a-natureza-maior", name: "Elo Com a Natureza Maior", category: "class",
    description: "Escolha duas magias entre Abençoar Alimentos, Acalmar Animal, Alarme, Aviso, Detectar Ameaças, Orientação ou Suporte Ambiental. Você aprende e pode lançá-las (atributo-chave Sabedoria). Repetível para magias diferentes.",
    prerequisites: [{ type: "power", powerId: "cacador-elo-com-a-natureza" }],
    grants: [
      {
        type: "choice",
        choiceId: "cacador-elo-com-a-natureza-maior:magias",
        pick: 2,
        label: "Duas magias do elo com a natureza",
        options: [
          "abencoar-alimentos", "acalmar-animal", "alarme", "aviso",
          "detectar-ameacas", "orientacao", "suporte-ambiental",
        ].map((spellId) => ({ type: "spell" as const, spellId, castingAttr: "wis" as const, divine: true })),
      },
    ],
    sourceClasses: ["cacador"],
    // ponytail: Conjurar Armadilhas, da lista do livro, não está no catálogo.
  },
  {
    id: "cacador-explorador-viajado", name: "Explorador Viajado", category: "class",
    description: "Você pode escolher dois tipos de terrenos extras para sua habilidade Explorador. Repetível para terrenos adicionais.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-flecheiro", name: "Flecheiro", category: "class",
    description: "Você pode usar Sobrevivência no lugar de Ofício para fabricar munições e pode fabricar munições com uma melhoria.",
    prerequisites: [{ type: "level", min: 3 }],
    grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-golpe-do-predador", name: "Golpe do Predador", category: "class",
    description: "Se você causar dano em uma criatura analisada por sua Marca da Presa, ela fica sangrando. Se já estiver sangrando, a perda de vida aumenta em um passo (até d12) e ela falha automaticamente no próximo teste para remover a condição.",
    prerequisites: [], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-heroi-do-povo", name: "Herói do Povo", category: "class",
    description: "Você recebe +2 na Defesa e em testes de resistência. Além disso, ao acertar um ataque em um vilão que ameace pessoas comuns, recebe 2 PM temporários (máximo por cena igual ao seu nível).",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [
      { type: "defense", value: 2 },
      { type: "skillBonus", skill: "Fortitude", value: 2 },
      { type: "skillBonus", skill: "Reflexos", value: 2 },
      { type: "skillBonus", skill: "Vontade", value: 2 },
    ],
    sourceClasses: ["cacador"],
  },
  {
    id: "cacador-identificar-presas", name: "Identificar Presas", category: "class",
    description: "Você pode identificar criaturas como uma ação de movimento. Se passar no teste, para cada informação obtida recebe +1 em rolagens de dano contra criaturas dessa espécie até o fim da cena.",
    prerequisites: [], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-laminas-guardias", name: "Lâminas Guardiãs", category: "class",
    description: "Enquanto estiver empunhando duas armas corpo a corpo, você recebe +2 na Defesa e em testes de resistência contra inimigos em seu alcance natural.",
    prerequisites: [
      { type: "power", powerId: "classe-ambidestria" },
      { type: "level", min: 5 },
    ],
    grants: [
      {
        type: "conditional",
        when: "empunhando-duas-armas",
        grants: [
          { type: "defense", value: 2 },
          { type: "skillBonus", skill: "Fortitude", value: 2 },
          { type: "skillBonus", skill: "Reflexos", value: 2 },
          { type: "skillBonus", skill: "Vontade", value: 2 },
        ],
      },
    ],
    sourceClasses: ["cacador"],
  },
  {
    id: "cacador-lanceiro", name: "Lanceiro", category: "class",
    description: "Você recebe +2 em testes de ataque e rolagens de dano com lanças. Além disso, empunhando uma dessas armas com as duas mãos, seu dano com ela aumenta em um passo e ela é considerada alongada.",
    prerequisites: [],
    grants: [
      { type: "attackBonus", source: { flat: 2 }, weaponNames: ["Lança"] },
      { type: "damageBonus", source: { flat: 2 }, weaponNames: ["Lança"] },
    ],
    sourceClasses: ["cacador"],
  },
  {
    id: "cacador-pega", name: "Pega!", category: "class",
    description: "Ação de movimento + 1 PM: faça a manobra agarrar contra uma criatura em alcance curto usando Adestramento em vez de Luta, com seu companheiro animal. Sob Marca da Presa, soma os dados dessa habilidade no teste.",
    prerequisites: [{ type: "power", powerId: "cacador-companheiro-animal" }],
    grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-primeiro-sangue", name: "Primeiro Sangue", category: "class",
    description: "Na primeira rodada de cada combate, você recebe +2 em testes de ataque e todos os seus dados de dano aumentam em dois passos.",
    prerequisites: [{ type: "power", powerId: "classe-emboscar" }],
    grants: [
      {
        type: "conditional",
        when: "primeira-rodada",
        grants: [
          { type: "attackBonus", source: { flat: 2 } },
          { type: "damageStep", value: 2 },
        ],
      },
    ],
    sourceClasses: ["cacador"],
  },
  {
    id: "cacador-sequencia-diladeradora", name: "Sequência Dilaceradora", category: "class",
    description: "Quando usa Ambidestria, se acertar ambos os ataques, você pode gastar 1 PM para causar +2d8 pontos de dano no segundo ataque.",
    prerequisites: [
      { type: "power", powerId: "classe-ambidestria" },
      { type: "level", min: 11 },
    ],
    grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-sequencia-do-predador", name: "Sequência do Predador", category: "class",
    description: "Quando usa Ambidestria com armas de tipos de dano diferentes, se acertar ambos os ataques, pode gastar 1 PM para fazer uma manobra entre desarmar, derrubar ou quebrar contra o mesmo alvo.",
    prerequisites: [
      { type: "power", powerId: "classe-ambidestria" },
      { type: "level", min: 8 },
    ],
    grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-sombra-dos-ermos", name: "Sombra dos Ermos", category: "class",
    description: "Você pode gastar uma ação de movimento e 1 PM para receber camuflagem leve com duração sustentada.",
    prerequisites: [{ type: "power", powerId: "cacador-camuflagem" }],
    grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-tiro-de-abate", name: "Tiro de Abate", category: "class",
    description: "Quando usa a ação mirar, até o fim do turno você recebe +2 em testes de ataque e na margem de ameaça com ataques à distância, e os dados extras da Marca da Presa também são multiplicados no crítico.",
    prerequisites: [
      { type: "attribute", attr: "wis", min: 1 },
      { type: "power", powerId: "cacador-espreitar" },
    ],
    activation: "active",
    grants: [
      { type: "attackBonus", source: { flat: 2 }, weaponGroup: "ranged" },
      { type: "critModifier", rangeBonus: 2, weaponGroup: "ranged" },
    ],
    sourceClasses: ["cacador"],
  },
  {
    id: "cacador-tiro-trespassante", name: "Tiro Trespassante", category: "class",
    description: "Quando faz um ataque à distância com uma arma de disparo e reduz os PV do alvo a 0 ou menos, pode gastar 1 PM para atacar outra criatura adiante na mesma linha, com a mesma arma e munição.",
    prerequisites: [{ type: "power", powerId: "classe-arqueiro" }],
    grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-tempestade-de-laminas", name: "Tempestade de Lâminas", category: "class",
    description: "Quando usa Chuva de Lâminas, você pode fazer um ataque adicional com sua arma secundária (para um total de quatro ataques na ação).",
    prerequisites: [
      { type: "power", powerId: "cacador-chuva-de-laminas" },
      { type: "level", min: 17 },
    ],
    grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-tocaia-habilidosa", name: "Tocaia Habilidosa", category: "class",
    description: "Sua Marca da Presa também fornece +1 na CD de suas habilidades contra a criatura marcada para cada PM gasto. Esse bônus dobra com a habilidade Inimigo.",
    prerequisites: [], grants: [], sourceClasses: ["cacador"],
  },
  {
    id: "cacador-ultimo-sangue", name: "Último Sangue", category: "class",
    description: "Seus ataques contra criaturas sangrando causam um dado extra de dano do mesmo tipo.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [
      {
        type: "conditional",
        when: "alvo-sangrando",
        grants: [{ type: "damageDice", byLevel: [{ min: 1, dice: "1d6" }] }],
      },
    ],
    sourceClasses: ["cacador"],
    // ponytail: "um dado extra do mesmo tipo" depende da arma; o 1d6 é uma
    // aproximação para a linha situacional aparecer com um número.
  },
];

// ── Cavaleiro ──────────────────────────────────────────────
const CAVALEIRO_POWERS: Power[] = [
  {
    id: "cavaleiro-armadura-da-honra", name: "Armadura da Honra", category: "class",
    description: "No início de cada cena, recebe PV temporários iguais a 5 + Carisma.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-autoridade-feudal", name: "Autoridade Feudal", category: "class",
    description: "1 hora + 2 PM: conclama o povo, ganhando um parceiro iniciante até o fim da aventura (onde sua posição carrega influência).",
    prerequisites: [{ type: "level", min: 6 }], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-desprezar-os-covardes", name: "Desprezar os Covardes", category: "class",
    description: "RD 5 se estiver caído, desprevenido ou flanqueado.",
    // Situacional pelo estado do PRÓPRIO personagem (transiente) → linha
    // situacional na ficha. damageType "geral" = RD contra todo tipo de dano.
    prerequisites: [],
    grants: [
      {
        type: "conditional",
        when: "proprio-vulneravel",
        grants: [{ type: "resistance", damageType: "geral", value: 5 }],
      },
    ],
    sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-escudeiro", name: "Escudeiro", category: "class",
    description: "Recebe um escudeiro: +1 dano com armas, +1 Defesa com armadura; 1 PM para ação de movimento extra.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-especializacao-em-armadura", name: "Especialização em Armadura", category: "class",
    description: "RD 5 (cumulativa com Bastião) se estiver usando armadura pesada.",
    prerequisites: [{ type: "level", min: 12 }], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-estandarte", name: "Estandarte", category: "class",
    description: "No início de cada cena, você e aliados que veem seu estandarte recebem PM temporários iguais ao Carisma (mín. 1).",
    prerequisites: [{ type: "power", powerId: "cavaleiro-titulo" }, { type: "level", min: 14 }],
    grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-etiqueta", name: "Etiqueta", category: "class",
    description: "+2 em Diplomacia ou Nobreza; pode gastar 1 PM para rolar novamente um teste dessas perícias.",
    // A escolha entre as duas perícias vira um `choice` de 1 — o picker cobra
    // do jogador e o +2 escolhido entra na ficha. A rerrolagem por 1 PM segue
    // como mecânica ativa sem grant.
    prerequisites: [],
    grants: [
      {
        type: "choice",
        choiceId: "cavaleiro-etiqueta:pericia",
        pick: 1,
        label: "+2 em Diplomacia ou Nobreza",
        options: [
          { type: "skillBonus", skill: "Diplomacia", value: 2 },
          { type: "skillBonus", skill: "Nobreza", value: 2 },
        ],
      },
    ],
    sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-investida-destruidora", name: "Investida Destruidora", category: "class",
    description: "Numa investida, gasta 2 PM para +2d8 de dano (antes de rolar o ataque).",
    activation: "active",
    prerequisites: [], grants: [{ type: "damageDice", byLevel: [{ min: 1, dice: "2d8" }] }],
    sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-montaria-corajosa", name: "Montaria Corajosa", category: "class",
    description: "Sua montaria concede +1d6 em rolagens de dano corpo a corpo.",
    // ponytail: exige a habilidade Montaria, que ainda não está no catálogo de
    // habilidades do Cavaleiro — como `power` apontando para um id inexistente,
    // o pré-requisito nunca era cumprido e o poder ficava travado para sempre.
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-pajem", name: "Pajem", category: "class",
    description: "Recebe um pajem: +2 em Diplomacia e condição de descanso uma categoria acima.",
    prerequisites: [], grants: [{ type: "skillBonus", skill: "Diplomacia", value: 2 }], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-postura-ariete-implacavel", name: "Postura de Combate: Aríete Implacável", category: "class",
    description: "Aumenta o bônus de ataque em investidas em +2 (mais por PM extra); investida contra objeto causa +2d8. Exige mover-se todo turno.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-postura-castigo-de-ferro", name: "Postura de Combate: Castigo de Ferro", category: "class",
    description: "Quando aliado adjacente sofre ataque corpo a corpo, gasta 1 PM para atacar quem o atacou.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-postura-foco-de-batalha", name: "Postura de Combate: Foco de Batalha", category: "class",
    description: "Quando um inimigo o ataca, recebe 1 PM temporário cumulativo (máximo por cena = nível).",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-postura-muralha-intransponivel", name: "Postura de Combate: Muralha Intransponível", category: "class",
    description: "Exige escudo: +1 Defesa/Reflexos; sem dano se passar em Reflexos-reduz-à-metade; deslocamento reduzido a 3m enquanto ativa.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-postura-provocacao-petulante", name: "Postura de Combate: Provocação Petulante", category: "class",
    description: "Inimigos que iniciam turno em alcance curto testam Vontade (CD Car) ou devem atacá-lo.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-postura-torre-inabalavel", name: "Postura de Combate: Torre Inabalável", category: "class",
    description: "Imune a deslocamento forçado; soma Constituição na Defesa; substitui Reflexos/Vontade por Fortitude; não pode se deslocar.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-solidez-alt", name: "Solidez", category: "class",
    description: "Se estiver usando escudo, soma o bônus na Defesa do escudo em testes de resistência.",
    prerequisites: [], grants: [], sourceClasses: [], // dedup: idêntico a classe-solidez (Cavaleiro/Guerreiro), mantido fora do catálogo ativo.
  },
  {
    id: "cavaleiro-titulo", name: "Título", category: "class",
    description: "Adquire título de nobreza: 10 TO por nível de cavaleiro no início de cada aventura, ou ajuda de um parceiro veterano.",
    prerequisites: [
      { type: "power", powerId: "cavaleiro-autoridade-feudal" },
      { type: "level", min: 10 },
    ],
    grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-torre-armada", name: "Torre Armada", category: "class",
    description: "Quando um inimigo erra um ataque contra você, gasta 1 PM para +5 em rolagens de dano contra ele até o próximo turno.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  // ── Heróis de Arton ──────────────────────────────────────
  // Paixões e Posturas são famílias novas: Paixão custa um teste de Carisma
  // por aventura (sem grant), Postura é ativa e sustentada.
  {
    id: "cavaleiro-armas-da-cavalaria", name: "Armas da Cavalaria", category: "class",
    description: "Você recebe +2 em testes de ataque e rolagens de dano com espadas longas e bastardas, escudos leves e pesados, lanças montadas e de justa, maças e alabardas.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [
      { type: "attackBonus", source: { flat: 2 }, weaponNames: ARMAS_DA_CAVALARIA },
      { type: "damageBonus", source: { flat: 2 }, weaponNames: ARMAS_DA_CAVALARIA },
    ],
    sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-das-paixoes", name: "Cavaleiro das Paixões", category: "class",
    description: "Você recebe +5 em testes de atributo para usar suas Paixões.",
    prerequisites: [
      { type: "powerAnyOf", powerIds: ["cavaleiro-paixao-amor", "cavaleiro-paixao-honra", "cavaleiro-paixao-hospitalidade", "cavaleiro-paixao-lealdade"] },
    ],
    grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-bandido", name: "Cavaleiro Bandido", category: "class",
    description: "Você abandonou sua honra em favor de vitórias fáceis. Perde as habilidades Código de Honra e Duelo, mas recebe Ataque Furtivo como se fosse um ladino do seu nível de cavaleiro.",
    prerequisites: [{ type: "power", powerId: "codigo-de-honra" }],
    grants: [], sourceClasses: ["cavaleiro"],
    // ponytail: PERDER habilidades não tem grant (o contrato só soma).
  },
  {
    id: "cavaleiro-sagrado", name: "Cavaleiro Sagrado", category: "class",
    description: "Você recebe um poder de paladino cujos pré-requisitos cumpra, usando seu nível de cavaleiro como nível de paladino.",
    prerequisites: [{ type: "skill", skillId: "Religião" }, { type: "devotion" }],
    grants: [
      {
        type: "choice",
        choiceId: "cavaleiro-sagrado:poder",
        pick: 1,
        label: "Um poder de paladino",
        options: [],
        query: { entity: "power", category: ["class"], sourceClasses: ["paladino"] },
      },
    ],
    sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-duelista-escudado", name: "Duelista Escudado", category: "class",
    description: "Enquanto sua habilidade Duelo estiver ativa e você estiver empunhando um escudo, você recebe RD igual ao bônus concedido pela habilidade.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-duelo-irrecusavel", name: "Duelo Irrecusável", category: "class",
    description: "Enquanto sua habilidade Duelo estiver ativa, a criatura escolhida sofre uma penalidade em testes de ataque e rolagens de dano contra seus aliados igual ao bônus concedido pela habilidade.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-grao-mestre", name: "Grão-Mestre", category: "class",
    description: "Você é um cavaleiro lendário. Recebe +5 em testes de Diplomacia e Nobreza e, ao atacar um inimigo sob efeito de Duelo ou ao fazer uma investida, causa dois dados de dano extras do mesmo tipo.",
    prerequisites: [{ type: "level", min: 17 }],
    grants: [
      { type: "skillBonus", skill: "Diplomacia", value: 5 },
      { type: "skillBonus", skill: "Nobreza", value: 5 },
    ],
    sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-honra-compartilhada", name: "Honra Compartilhada", category: "class",
    description: "Quando usa o poder Armadura da Honra, você pode fornecer seu benefício a todos os aliados em alcance curto.",
    prerequisites: [{ type: "power", powerId: "cavaleiro-armadura-da-honra" }],
    grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-inercia-do-aco", name: "Inércia do Aço", category: "class",
    description: "Quando acerta um ataque com uma arma de duas mãos em uma criatura, você pode gastar 3 PM para causar metade do dano desse ataque a cada inimigo adjacente a ela.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-investida-defensiva", name: "Investida Defensiva", category: "class",
    description: "Quando faz uma investida, você não sofre a penalidade de –2 na Defesa e seu deslocamento não ativa reações de inimigos.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-mestre-das-posturas", name: "Mestre das Posturas", category: "class",
    description: "O custo para assumir uma postura de combate diminui em –1 PM e você pode assumir e manter duas posturas ao mesmo tempo.",
    prerequisites: [
      { type: "powerAnyOf", powerIds: ["cavaleiro-postura-armamento-pesado", "cavaleiro-postura-quebra-magia", "cavaleiro-postura-sequencia-blindada"] },
      { type: "level", min: 11 },
    ],
    grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-paixao-amor", name: "Paixão: Amor", category: "class",
    description: "Escolha a quem esta Paixão se aplica. Evoque-a para extrair forças desse amor: se passar no teste de Carisma, recupera 2d4 PM por ponto de bônus máximo que sua habilidade Duelo pode fornecer.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-paixao-honra", name: "Paixão: Honra", category: "class",
    description: "Evoque esta Paixão para resistir aos mais severos ferimentos: se passar, recupera 2d12 PV por ponto de bônus máximo que sua habilidade Duelo pode fornecer.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-paixao-hospitalidade", name: "Paixão: Hospitalidade", category: "class",
    description: "Evoque esta Paixão para proteger seus aliados: se passar, emana uma aura de 6m em que você e seus aliados recebem bônus na Defesa e em testes de resistência igual ao bônus máximo do seu Duelo.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-paixao-lealdade", name: "Paixão: Lealdade", category: "class",
    description: "Escolha a quem sua lealdade é dedicada. Evoque esta Paixão para buscar forças nesse compromisso: se passar, recebe bônus em testes de ataque e rolagens de dano igual ao bônus máximo do seu Duelo.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-postura-armamento-pesado", name: "Postura de Combate: Armamento Pesado", category: "class",
    description: "Empunhando uma arma corpo a corpo de duas mãos, você recebe +2 em Fortitude e em rolagens de dano com ela (+1 por PM adicional, até +5) e pode empurrar o alvo 1,5m ao acertar. Precisa atacar todo turno para manter.",
    prerequisites: [],
    activation: "active",
    grants: [
      { type: "skillBonus", skill: "Fortitude", value: 2 },
      { type: "damageBonus", source: { flat: 2 }, weaponGroup: "duas-maos" },
    ],
    sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-postura-quebra-magia", name: "Postura de Combate: Quebra-Magia", category: "class",
    description: "Você recebe resistência a magia +2 (+1 por PM adicional). Uma vez por rodada, quando uma criatura em seu alcance usa uma habilidade mágica, pode gastar 1 PM para fazer um ataque corpo a corpo contra ela.",
    prerequisites: [],
    activation: "active",
    grants: [
      {
        type: "conditional",
        when: "vs-magia",
        grants: [
          { type: "skillBonus", skill: "Fortitude", value: 2 },
          { type: "skillBonus", skill: "Reflexos", value: 2 },
          { type: "skillBonus", skill: "Vontade", value: 2 },
        ],
      },
    ],
    sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-postura-sequencia-blindada", name: "Postura de Combate: Sequência Blindada", category: "class",
    description: "Para assumir esta postura você precisa estar vestindo armadura pesada. Quando faz a ação agredir, pode fazer um ataque desarmado além dos demais ataques.",
    // Sem `activation`: o efeito é um ataque extra, que não tem grant. Marcar
    // como ativa criaria um toggle que não liga nada (o teste de
    // activeAbilities cobre justamente isso).
    prerequisites: [],
    grants: [], sourceClasses: ["cavaleiro"],
  },
  {
    id: "cavaleiro-presenca-de-muralha", name: "Presença de Muralha", category: "class",
    description: "Gaste 1 PM para gerar uma aura de 9m com duração sustentada. Inimigos que começarem o turno na área testam Vontade (CD Car) ou têm o deslocamento reduzido à metade. Medo.",
    prerequisites: [], grants: [], sourceClasses: ["cavaleiro"],
  },
];
// Solidez do Cavaleiro é idêntica à de Guerreiro — já coberta por SOLIDEZ (compartilhada).
const CAVALEIRO_POWERS_FILTERED = CAVALEIRO_POWERS.filter((p) => p.id !== "cavaleiro-solidez-alt");

// ── Clérigo ────────────────────────────────────────────────
const CLERIGO_POWERS: Power[] = [
  {
    id: "clerigo-abencoar-arma", name: "Abençoar Arma", category: "class",
    description: "Proficiente na arma preferida da divindade; ação de movimento + 3 PM para torná-la mágica até o fim da cena, dano +1 passo, usa Sabedoria em ataque/dano.",
    prerequisites: [{ type: "devotion" }],
    // A bênção custa 3 PM e uma ação, então é ATIVA: os números só valem com o
    // toggle ligado. A proficiência com a arma, essa, é permanente — mas
    // `proficiency` é por id de proficiência, não por arma nomeada, então
    // continua sem grant (ponytail). "É mágica" também fica de fora.
    activation: "active",
    grants: [
      { type: "damageStep", value: 1, weaponNames: [DEITY_WEAPON] },
      { type: "attackBonus", source: { attr: "wis" }, weaponNames: [DEITY_WEAPON] },
      { type: "damageBonus", source: { attr: "wis" }, weaponNames: [DEITY_WEAPON] },
    ],
    sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-autoridade-eclesiastica", name: "Autoridade Eclesiástica", category: "class",
    description: "+5 em Diplomacia ou Intimidação com devotos da mesma divindade; paga metade do preço em templos dela.",
    prerequisites: [{ type: "level", min: 5 }, { type: "devotion" }],
    // O +5 é uma perícia OU a outra conforme a abordagem — as duas entram como
    // linha situacional; o meio-preço em templos segue sem grant.
    grants: [
      { type: "conditional", when: "alvo-devoto-da-mesma-divindade", grants: [
        { type: "skillBonus", skill: "Diplomacia", value: 5 },
        { type: "skillBonus", skill: "Intimidação", value: 5 },
      ] },
    ],
    sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-canalizar-amplo", name: "Canalizar Amplo", category: "class",
    description: "Canalizar Energia pode gastar +2 PM para alcance médio.",
    prerequisites: [{ type: "power", powerId: "clerigo-canalizar-energia" }], grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-canalizar-energia", name: "Canalizar Energia Positiva/Negativa", category: "class",
    description: "Ação padrão + PM: por PM, cura 1d6 PV em vivos (ou dano em mortos-vivos), ou o inverso conforme a divindade.",
    prerequisites: [], grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-comunhao-vital", name: "Comunhão Vital", category: "class",
    description: "Ao lançar magia divina que cura, +2 PM para outra criatura em alcance curto recuperar metade da cura original.",
    prerequisites: [], grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-conhecimento-magico", name: "Conhecimento Mágico", category: "class",
    description: "Aprende duas magias divinas de qualquer círculo que possa lançar. Repetível.",
    prerequisites: [],
    grants: [
      {
        type: "choice",
        choiceId: "clerigo-conhecimento-magico:magias",
        pick: 2,
        label: "Duas magias divinas",
        options: [],
        query: { entity: "spell", upToMaxCircle: true, tradition: "divina", divine: true },
      },
    ],
    sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-expulsar-comandar-mortos-vivos", name: "Expulsar/Comandar Mortos-Vivos", category: "class",
    description: "Ação padrão + 3 PM: expulsa (energia positiva) ou comanda (energia negativa) mortos-vivos em alcance curto (Vontade CD Sab).",
    prerequisites: [{ type: "power", powerId: "clerigo-canalizar-energia" }], grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-liturgia-magica", name: "Liturgia Mágica", category: "class",
    description: "Ação de movimento: a CD da próxima magia divina lançada até o fim do próximo turno aumenta em +2.",
    prerequisites: [], grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-magia-sagrada-profana", name: "Magia Sagrada/Profana", category: "class",
    description: "Ao lançar magia divina de dano, +1 PM para mudar o tipo de dano para luz (positiva) ou trevas (negativa).",
    prerequisites: [], grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-mestre-celebrante", name: "Mestre Celebrante", category: "class",
    description: "O número de pessoas afetadas por uma Missa aumenta em 10x e os benefícios dobram.",
    prerequisites: [{ type: "level", min: 12 }], grants: [], sourceClasses: ["clerigo"], // ponytail: pré-requisito real é "qualquer poder de Missa" — não modelado (powerAnyOf entre todas as Missas seria repetitivo); só nível checado.
  },
  {
    id: "clerigo-missa-bencao-da-vida", name: "Missa: Bênção da Vida", category: "class",
    description: "Participantes recebem PV temporários iguais a nível + Sabedoria.",
    prerequisites: [], grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-missa-chamado-as-armas", name: "Missa: Chamado às Armas", category: "class",
    description: "Participantes recebem +1 em testes de ataque e rolagens de dano.",
    prerequisites: [], grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-missa-elevacao-do-espirito", name: "Missa: Elevação do Espírito", category: "class",
    description: "Participantes recebem PM temporários iguais à Sabedoria.",
    prerequisites: [], grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-missa-escudo-divino", name: "Missa: Escudo Divino", category: "class",
    description: "Participantes recebem +1 na Defesa e testes de resistência.",
    prerequisites: [], grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-missa-superar-as-limitacoes", name: "Missa: Superar as Limitações", category: "class",
    description: "Cada participante recebe +1d6 num único teste à escolha, mesmo após rolar o dado.",
    prerequisites: [], grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-prece-de-combate", name: "Prece de Combate", category: "class",
    description: "Ao lançar magia divina de ação padrão em si mesmo, +2 PM para lançá-la como ação de movimento.",
    prerequisites: [], grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-simbolo-sagrado-abencoado", name: "Símbolo Sagrado Abençoado", category: "class",
    description: "Ação de movimento + 1 PM: energiza o símbolo sagrado até o fim da cena, reduzindo o custo de magias divinas em 1 PM.",
    prerequisites: [], grants: [], sourceClasses: ["clerigo"],
  },
  // ── Heróis de Arton ──────────────────────────────────────
  {
    id: "clerigo-acolito-escudeiro", name: "Acólito Escudeiro", category: "class",
    description: "Você recebe os serviços de um acólito escudeiro, que não conta em seu limite de parceiros. Recebe +2 em Religião e o custo de uma de suas magias de 1º círculo diminui em –1 PM. Pode gastar 1 PM para receber os efeitos de um esotérico ou catalisador do inventário sem empunhá-lo.",
    prerequisites: [{ type: "power", powerId: "clerigo-autoridade-eclesiastica" }],
    grants: [{ type: "skillBonus", skill: "Religião", value: 2 }],
    sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-arma-divina", name: "Arma Divina", category: "class",
    description: "Quando você usa Abençoar Arma, além dos efeitos normais, a arma adquire os efeitos do encanto sagrado (energia positiva) ou profano (energia negativa).",
    prerequisites: [
      { type: "power", powerId: "clerigo-abencoar-arma" },
      { type: "level", min: 7 },
    ],
    grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-bencao-de-batalha", name: "Bênção de Batalha", category: "class",
    description: "Bênção passa a afetar também você (em vez de apenas seus aliados). Além disso, na primeira rodada de combate, você pode lançar essa magia como ação de movimento.",
    prerequisites: [{ type: "spellKnown", spellId: "bencao" }],
    grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-canalizar-abencoado", name: "Canalizar Abençoado", category: "class",
    description: "Quando usa Canalizar Energia Positiva, pode gastar 1 PM para que as criaturas afetadas também recebam 10 PV temporários.",
    prerequisites: [{ type: "level", min: 11 }],
    grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-canalizar-concentrado", name: "Canalizar Concentrado", category: "class",
    description: "Quando usa Canalizar Energia, pode afetar apenas uma criatura no alcance. Se fizer isso, a cura ou o dano aumenta em +1 por dado e a CD aumenta em +2.",
    prerequisites: [{ type: "level", min: 11 }],
    grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-canalizar-profanado", name: "Canalizar Profanado", category: "class",
    description: "Quando usa Canalizar Energia Negativa, pode gastar 1 PM para que criaturas que falhem na resistência não possam recuperar PV por 1 rodada.",
    prerequisites: [{ type: "level", min: 11 }],
    grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-canalizar-poderoso", name: "Canalizar Poderoso", category: "class",
    description: "Os dados de seu Canalizar Energia mudam para d10.",
    prerequisites: [
      { type: "power", powerId: "clerigo-canalizar-amplo" },
      { type: "level", min: 9 },
    ],
    grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-conversao-de-fe", name: "Conversão de Fé", category: "class",
    description: "Uma vez por cena, ação completa + 3 PM para pregar sua fé a um lacaio inteligente em alcance curto: teste de Religião oposto à Vontade dele. Vencendo, ele fica prestativo e atua como parceiro iniciante até o fim da cena.",
    prerequisites: [{ type: "power", powerId: "clerigo-autoridade-eclesiastica" }],
    grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-dizimar-infieis", name: "Dizimar Infiéis", category: "class",
    description: "Usando uma arma afetada por Abençoar Arma, gaste uma ação padrão e 2 PM: faça um ataque corpo a corpo e compare com a Defesa de cada criatura em alcance curto, aplicando uma única rolagem de dano em todas as atingidas.",
    prerequisites: [
      { type: "power", powerId: "clerigo-abencoar-arma" },
      { type: "level", min: 5 },
    ],
    grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-egide-da-fe", name: "Égide da Fé", category: "class",
    description: "Quando você lança Escudo da Fé, a magia também fornece 5 PV temporários para cada +1 na Defesa, até o fim da cena.",
    prerequisites: [{ type: "spellKnown", spellId: "escudo-da-fe" }],
    grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-forca-da-devocao", name: "Força da Devoção", category: "class",
    description: "Quando você lança uma magia de clérigo, sua CD aumenta em +1 para cada dois poderes concedidos de sua divindade que você possui.",
    prerequisites: [{ type: "level", min: 6 }],
    grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-liturgia-marcial", name: "Liturgia Marcial", category: "class",
    description: "Você pode gastar uma ação de movimento para executar uma breve liturgia: recebe +2 no teste de ataque e na rolagem de dano do seu próximo ataque corpo a corpo nesse turno.",
    prerequisites: [],
    activation: "active",
    grants: [
      { type: "attackBonus", source: { flat: 2 }, weaponGroup: "melee" },
      { type: "damageBonus", source: { flat: 2 }, weaponGroup: "melee" },
    ],
    sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-missa-compartilhar-milagre", name: "Missa: Compartilhar Milagre", category: "class",
    description: "Escolha um dos seus poderes concedidos. Até o fim do dia, cada participante desta Missa pode usar esse poder durante 1 rodada, como se fosse devoto da sua divindade.",
    prerequisites: [{ type: "level", min: 17 }],
    grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-missa-imposicao-da-vontade", name: "Missa: Imposição da Vontade", category: "class",
    description: "A CD para resistir às habilidades dos participantes aumenta em +1.",
    prerequisites: [], grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-missa-mente-abencoada", name: "Missa: Mente Abençoada", category: "class",
    description: "Os participantes recebem +2 em testes de perícias baseadas em Sabedoria.",
    prerequisites: [], grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-presente-dos-deuses", name: "Presente dos Deuses", category: "class",
    description: "Você recebe uma arma superior e mágica, com duas melhorias e um encanto a sua escolha — normalmente a arma preferida de seu deus. A cada quatro níveis ela ganha mais uma melhoria e um encanto.",
    prerequisites: [{ type: "level", min: 9 }],
    grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-punicao-divina", name: "Punição Divina", category: "class",
    description: "Uma vez por rodada, quando lança uma magia divina de execução de ação de movimento em si mesmo, você pode gastar +2 PM para fazer um ataque como ação livre.",
    prerequisites: [{ type: "power", powerId: "clerigo-prece-de-combate" }],
    grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-representante-divino", name: "Representante Divino", category: "class",
    description: "Escolha uma magia divina que possa lançar com execução de ação padrão ou completa. Você pode lançá-la como ação de movimento, sem gesticular nem se concentrar.",
    prerequisites: [{ type: "level", min: 17 }],
    grants: [], sourceClasses: ["clerigo"],
  },
  {
    id: "clerigo-solo-profanado", name: "Solo Profanado", category: "class",
    description: "Quando você lança uma magia de dano de trevas dentro de uma área de Profanar, criaturas que falhem no teste de resistência não podem curar PV por rodadas iguais ao círculo da magia.",
    prerequisites: [],
    grants: [], sourceClasses: ["clerigo"],
    // ponytail: o livro exige o poder Profanar, ausente do catálogo.
  },
  {
    id: "clerigo-solo-sagrado", name: "Solo Sagrado", category: "class",
    description: "Quando você lança uma magia de luz dentro de uma área de Consagrar, criaturas a sua escolha na área recebem RD igual ao dobro do círculo da magia contra o próximo dano que sofrerem.",
    prerequisites: [],
    grants: [], sourceClasses: ["clerigo"],
    // ponytail: o livro exige o poder Consagrar, ausente do catálogo.
  },
];

// ── Druida ─────────────────────────────────────────────────
const DRUIDA_POWERS: Power[] = [
  {
    id: "druida-aspecto-do-inverno", name: "Aspecto do Inverno", category: "class",
    description: "Aprende magia de convocação/evocação; recebe redução de frio 5 e +1 dano por dado em magias de frio.",
    prerequisites: [],
    grants: [
      { type: "resistance", damageType: "frio", value: 5 },
      {
        type: "choice",
        choiceId: "druida-aspecto-do-inverno:magia",
        pick: 1,
        label: "Uma magia de convocação/evocação",
        options: [],
        query: { entity: "spell", upToMaxCircle: true, school: ["Convocação", "Evocação"], divine: true },
      },
    ],
    sourceClasses: ["druida"],
  },
  {
    id: "druida-aspecto-do-outono", name: "Aspecto do Outono", category: "class",
    description: "Aprende magia de necromancia; 1 PM para –2 nos testes de resistência de inimigos em alcance curto até o próximo turno.",
    prerequisites: [],
    grants: [
      {
        type: "choice",
        choiceId: "druida-aspecto-do-outono:magia",
        pick: 1,
        label: "Uma magia de necromancia",
        options: [],
        query: { entity: "spell", upToMaxCircle: true, school: ["Necromancia"], divine: true },
      },
    ],
    sourceClasses: ["druida"],
  },
  {
    id: "druida-aspecto-da-primavera", name: "Aspecto da Primavera", category: "class",
    description: "Aprende magia de encantamento/ilusão; escolhe magias iguais ao Carisma com custo –1 PM.",
    prerequisites: [],
    grants: [
      {
        type: "choice",
        choiceId: "druida-aspecto-da-primavera:magia",
        pick: 1,
        label: "Uma magia de encantamento/ilusão",
        options: [],
        query: { entity: "spell", upToMaxCircle: true, school: ["Encantamento", "Ilusão"], divine: true },
      },
    ],
    sourceClasses: ["druida"],
  },
  {
    id: "druida-aspecto-do-verao", name: "Aspecto do Verão", category: "class",
    description: "Aprende magia de transmutação; 1 PM para cobrir arma de chamas (+1d6 fogo, PM temporário por acerto) até o fim da cena.",
    prerequisites: [],
    grants: [
      {
        type: "choice",
        choiceId: "druida-aspecto-do-verao:magia",
        pick: 1,
        label: "Uma magia de transmutação",
        options: [],
        query: { entity: "spell", upToMaxCircle: true, school: ["Transmutação"], divine: true },
      },
    ],
    sourceClasses: ["druida"],
  },
  {
    id: "druida-companheiro-animal", name: "Companheiro Animal", category: "class",
    description: "Recebe um companheiro animal (parceiro iniciante). Repetível com companheiros diferentes.",
    prerequisites: [{ type: "attribute", attr: "cha", min: 1 }, { type: "skill", skillId: "Adestramento" }],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-companheiro-animal-aprimorado", name: "Companheiro Animal Aprimorado", category: "class",
    description: "Um companheiro animal recebe um segundo tipo, ganhando os bônus de seu nível.",
    prerequisites: [{ type: "power", powerId: "druida-companheiro-animal" }, { type: "level", min: 6 }],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-companheiro-animal-magico", name: "Companheiro Animal Mágico", category: "class",
    description: "Um companheiro animal recebe um segundo tipo entre adepto, destruidor, magivocador ou médico.",
    prerequisites: [{ type: "power", powerId: "druida-companheiro-animal" }, { type: "level", min: 8 }],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-companheiro-animal-lendario", name: "Companheiro Animal Lendário", category: "class",
    description: "Um companheiro animal dobra os bônus concedidos de seu tipo original.",
    prerequisites: [{ type: "power", powerId: "druida-companheiro-animal" }, { type: "level", min: 18 }],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-coracao-da-selva", name: "Coração da Selva", category: "class",
    description: "A CD para resistir a seus efeitos de veneno aumenta em +2; causam +1 de perda de vida por dado.",
    prerequisites: [], grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-espirito-dos-equinocios", name: "Espírito dos Equinócios", category: "class",
    description: "Gasta 4 PM: até o fim da cena, pode rolar novamente qualquer resultado 1.",
    prerequisites: [
      { type: "power", powerId: "druida-aspecto-da-primavera" },
      { type: "power", powerId: "druida-aspecto-do-outono" },
      { type: "level", min: 10 },
    ],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-espirito-dos-solsticios", name: "Espírito dos Solstícios", category: "class",
    description: "Ao lançar magia, +4 PM para maximizar os efeitos numéricos variáveis dela.",
    prerequisites: [
      { type: "power", powerId: "druida-aspecto-do-inverno" },
      { type: "power", powerId: "druida-aspecto-do-verao" },
      { type: "level", min: 10 },
    ],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-forca-dos-penhascos", name: "Força dos Penhascos", category: "class",
    description: "+2 em Fortitude; em contato com solo/pedra, gasta PM (limitado por Sabedoria) para reduzir dano sofrido em 10 por PM.",
    prerequisites: [{ type: "level", min: 4 }], grants: [{ type: "skillBonus", skill: "Fortitude", value: 2 }],
    sourceClasses: ["druida"],
  },
  {
    id: "druida-forma-primal", name: "Forma Primal", category: "class",
    description: "Forma Selvagem pode se transformar em fera primal, com benefícios de dois tipos de animais.",
    prerequisites: [{ type: "level", min: 18 }], grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-forma-selvagem", name: "Forma Selvagem", category: "class",
    description: "Pode se transformar em animais (Ágil/Feroz/Resistente/Sorrateira/Veloz).",
    prerequisites: [],
    // Uma entrada por forma para a rolagem ter alvo; a forma em si é escolhida
    // em jogo, ao gastar os PM. Só as armas — atributo/Defesa/RD/tamanho de
    // cada forma pedem um sistema de transformação que ainda não existe.
    grants: [
      { type: "naturalWeapon", name: "Forma Ágil (garras)", damage: "1d6", critMargin: 19 },
      { type: "naturalWeapon", name: "Forma Feroz", damage: "1d8" },
      { type: "naturalWeapon", name: "Forma Resistente", damage: "1d6" },
      { type: "naturalWeapon", name: "Forma Sorrateira", damage: "1d4" },
      { type: "naturalWeapon", name: "Forma Veloz", damage: "1d6" },
    ],
    sourceClasses: ["druida"],
  },
  {
    id: "druida-forma-selvagem-aprimorada", name: "Forma Selvagem Aprimorada", category: "class",
    description: "Forma Selvagem pode gastar 6 PM ao todo para assumir uma forma aprimorada.",
    prerequisites: [{ type: "power", powerId: "druida-forma-selvagem" }, { type: "level", min: 6 }],
    // Sorrateira e Veloz nao trocam de arma na forma aprimorada — o livro so
    // muda atributo/tamanho nelas, e o que nao e mencionado nao muda.
    grants: [
      { type: "naturalWeapon", name: "Forma Ágil aprimorada (garras)", damage: "1d8", critMargin: 19 },
      { type: "naturalWeapon", name: "Forma Feroz aprimorada", damage: "2d6" },
      { type: "naturalWeapon", name: "Forma Resistente aprimorada", damage: "1d8" },
    ],
    sourceClasses: ["druida"],
  },
  {
    id: "druida-forma-selvagem-superior", name: "Forma Selvagem Superior", category: "class",
    description: "Forma Selvagem pode gastar 10 PM ao todo para assumir uma forma superior.",
    prerequisites: [{ type: "power", powerId: "druida-forma-selvagem" }, { type: "level", min: 10 }],
    grants: [
      { type: "naturalWeapon", name: "Forma Ágil superior (garras)", damage: "1d10", critMargin: 19 },
      { type: "naturalWeapon", name: "Forma Feroz superior", damage: "4d6" },
      { type: "naturalWeapon", name: "Forma Resistente superior", damage: "2d6" },
    ],
    sourceClasses: ["druida"],
  },
  {
    id: "druida-liberdade-da-pradaria", name: "Liberdade da Pradaria", category: "class",
    description: "+2 em Reflexos; ao ar livre, 1 PM para aumentar o alcance de uma magia em um passo.",
    prerequisites: [], grants: [{ type: "skillBonus", skill: "Reflexos", value: 2 }], sourceClasses: ["druida"],
  },
  {
    id: "druida-magia-natural", name: "Magia Natural", category: "class",
    description: "Em forma selvagem, pode lançar magias e empunhar catalisadores e esotéricos.",
    prerequisites: [{ type: "power", powerId: "druida-forma-selvagem" }, { type: "level", min: 6 }],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-presas-afiadas", name: "Presas Afiadas", category: "class",
    description: "A margem de ameaça de suas armas naturais aumenta em +2.",
    prerequisites: [], grants: [{ type: "critModifier", rangeBonus: 2, weaponGroup: "natural" }], sourceClasses: ["druida"],
  },
  {
    id: "druida-segredos-da-natureza", name: "Segredos da Natureza", category: "class",
    description: "Aprende duas magias, arcanas ou divinas, das escolas conhecidas. Repetível.",
    // ponytail: mesma ressalva do Aumentar Repertório — "das escolas
    // conhecidas" não é filtrado.
    prerequisites: [],
    grants: [
      {
        type: "choice",
        choiceId: "druida-segredos-da-natureza:magias",
        pick: 2,
        label: "Duas magias divinas",
        options: [],
        query: { entity: "spell", upToMaxCircle: true, tradition: "divina", divine: true },
      },
    ],
    sourceClasses: ["druida"],
  },
  {
    id: "druida-tranquilidade-dos-lagos", name: "Tranquilidade dos Lagos", category: "class",
    description: "+2 em Vontade; carregando recipiente com água, pode pagar 1 PM para refazer teste de resistência.",
    prerequisites: [], grants: [{ type: "skillBonus", skill: "Vontade", value: 2 }], sourceClasses: ["druida"],
  },
  // ── Heróis de Arton ──────────────────────────────────────
  // As Formas (Selvagem/Elemental/Aberrante/...) são ativas e custam PM sobre a
  // Forma Selvagem — ficam como flag. "Druida de X" é devoção: vira o
  // Prerequisite `devotion` com o deus na lista.
  {
    id: "druida-arma-tradicional", name: "Arma Tradicional", category: "class",
    description: "Quando faz um ataque com uma foice, você pode gastar 2 PM para lançar uma magia de ácido, eletricidade, fogo ou frio como ação livre. A mão da arma é considerada livre para lançar essa magia.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [], sourceClasses: ["druida"],
    // ponytail: "druida de Arton" não é devoção a um deus do catálogo.
  },
  {
    id: "druida-auspicio-do-crepusculo", name: "Auspício do Crepúsculo", category: "class",
    description: "Gaste 1 PM para cobrir uma de suas armas com sombras até o fim da cena: ela causa +1d6 de dano de trevas. Sob efeito de escuridão, cada acerto em combate rende 5 PV temporários cumulativos.",
    prerequisites: [{ type: "devotion", deities: ["tenebra"] }],
    activation: "active",
    grants: [{ type: "damageDice", byLevel: [{ min: 1, dice: "1d6" }] }],
    sourceClasses: ["druida"],
  },
  {
    id: "druida-auspicio-da-madrugada", name: "Auspício da Madrugada", category: "class",
    description: "Gaste 1 PM para impor –1 em testes de perícia e na CD de habilidades de criaturas a sua escolha em alcance curto por 1 rodada. Sob efeito de escuridão, a penalidade se torna –2.",
    prerequisites: [{ type: "devotion", deities: ["tenebra"] }],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-auspicio-da-meia-noite", name: "Auspício da Meia-Noite", category: "class",
    description: "Ação de movimento + 2 PM para aumentar a CD das suas habilidades de druida em +1 até o fim da cena (+2 se usado sob efeito de escuridão).",
    prerequisites: [{ type: "devotion", deities: ["tenebra"] }],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-banquete-selvagem", name: "Banquete Selvagem", category: "class",
    description: "Em forma selvagem, gaste uma ação padrão para devorar parte de uma criatura inconsciente: recebe +2 em Força, +5 em Intimidação e 2 PV temporários por nível até o fim da cena. Lacaios morrem.",
    prerequisites: [
      { type: "devotion", deities: ["megalokk"] },
      { type: "power", powerId: "druida-forma-selvagem" },
    ],
    activation: "active",
    grants: [
      { type: "attribute", attr: "str", value: 2 },
      { type: "skillBonus", skill: "Intimidação", value: 5 },
    ],
    sourceClasses: ["druida"],
  },
  {
    id: "druida-ciclo-da-vida", name: "Ciclo da Vida", category: "class",
    description: "Uma vez por cena, ação padrão para fazer um cadáver em alcance curto se decompor instantaneamente: você recebe +2 pontos de mana por ND que a criatura tinha em vida, até o fim do dia.",
    prerequisites: [], grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-companheiro-aberrante", name: "Companheiro Aberrante", category: "class",
    description: "Escolha um de seus companheiros animais: ele recebe o tipo aberrante. Você pode gastar PM para disparar pulsos mentais que causam dano psíquico ou drenam PM de uma criatura em alcance curto.",
    prerequisites: [
      { type: "devotion", deities: ["aharadak"] },
      { type: "power", powerId: "cacador-companheiro-animal" },
      { type: "level", min: 6 },
    ],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-companheiro-elemental", name: "Companheiro Elemental", category: "class",
    description: "Escolha um de seus companheiros animais: ele recebe o tipo destruidor, ganhando os bônus do seu nível.",
    prerequisites: [{ type: "power", powerId: "cacador-companheiro-animal" }],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-erupcao-elemental", name: "Erupção Elemental", category: "class",
    description: "Em forma elemental, gaste uma ação de movimento e 2 PM: seu próximo ataque com arma natural na cena afeta todas as criaturas num cone de 6m e causa dois dados de dano extras.",
    prerequisites: [{ type: "power", powerId: "druida-forma-elemental" }],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-forca-da-natureza", name: "Força da Natureza", category: "class",
    description: "Em forma selvagem, gaste 4 PM para se cobrir de terra e raízes até o fim da cena. Nesse estado, você recebe +4 em um atributo a sua escolha.",
    prerequisites: [
      { type: "power", powerId: "druida-forma-selvagem-superior" },
      { type: "level", min: 17 },
    ],
    activation: "active",
    grants: [
      {
        type: "attributeChoice",
        choiceId: "druida-forca-da-natureza:atributo",
        value: 4,
        count: 1,
      },
    ],
    sourceClasses: ["druida"],
  },
  {
    id: "druida-forma-aberrante", name: "Forma Aberrante", category: "class",
    description: "Quando usa Forma Selvagem, pode gastar +2 PM para assumir uma forma aberrante. Nessa forma, conta como se tivesse dois poderes da Tormenta adicionais (exceto para perda de Carisma).",
    prerequisites: [
      { type: "devotion", deities: ["aharadak"] },
      { type: "power", powerId: "druida-forma-selvagem" },
    ],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-forma-de-cardume", name: "Forma de Cardume", category: "class",
    description: "Quando usa Forma Selvagem, pode gastar +1 PM para virar um cardume de criaturas anfíbias: imunidade a manobras, metade do dano de armas, pode entrar no espaço de inimigos.",
    prerequisites: [
      { type: "devotion", deities: ["oceano"] },
      { type: "power", powerId: "druida-forma-selvagem" },
    ],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-forma-elemental", name: "Forma Elemental", category: "class",
    description: "Quando usa Forma Selvagem, pode gastar +2 PM para assumir uma forma elemental de ácido, eletricidade, fogo ou frio: imunidade ao tipo escolhido, vulnerabilidade ao oposto, e suas armas naturais causam esse dano com +1,5m de alcance.",
    prerequisites: [{ type: "power", powerId: "druida-forma-selvagem" }],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-forma-esqueletica", name: "Forma Esquelética", category: "class",
    description: "Quando usa Forma Selvagem, pode gastar +2 PM para assumir forma esquelética: seu tipo vira morto-vivo e você recebe redução de corte, frio e perfuração 5, além de imunidade a cansaço, metabólicos e veneno.",
    prerequisites: [
      { type: "devotion", deities: ["tenebra"] },
      { type: "power", powerId: "druida-forma-selvagem" },
    ],
    activation: "active",
    grants: [
      { type: "resistance", damageType: "corte", value: 5 },
      { type: "resistance", damageType: "frio", value: 5 },
      { type: "resistance", damageType: "perfuração", value: 5 },
    ],
    sourceClasses: ["druida"],
  },
  {
    id: "druida-forma-vegetal", name: "Forma Vegetal", category: "class",
    description: "Quando usa Forma Selvagem, pode gastar +2 PM para assumir forma vegetal: RD 5 contra corte ou fogo e Natureza Vegetal (imune a atordoamento e metamorfose).",
    prerequisites: [
      { type: "devotion", deities: ["allihanna"] },
      { type: "power", powerId: "druida-forma-selvagem" },
    ],
    activation: "active",
    grants: [{ type: "resistance", damageType: "corte", value: 5 }],
    sourceClasses: ["druida"],
  },
  {
    id: "druida-instinto-venenoso", name: "Instinto Venenoso", category: "class",
    description: "Você pode usar Sabedoria como atributo-chave de venenos (em vez de Inteligência). Além disso, em Forma Selvagem, pode aplicar venenos de contato em suas armas naturais como ação livre.",
    prerequisites: [{ type: "power", powerId: "druida-coracao-da-selva" }],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-metamorfose-instantanea", name: "Metamorfose Instantânea", category: "class",
    description: "Uma vez por rodada, quando usa Forma Selvagem, você pode gastar +2 PM para usar essa habilidade como ação livre.",
    prerequisites: [
      { type: "power", powerId: "druida-forma-selvagem" },
      { type: "level", min: 11 },
    ],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-oraculo-da-natureza", name: "Oráculo da Natureza", category: "class",
    description: "Ação de movimento para se conectar às energias naturais. Enquanto permanecer no mesmo lugar, a CD para resistir a suas magias aumenta em +2 e cada magia lançada rende 2 PM para aprimoramentos.",
    prerequisites: [
      { type: "power", powerId: "druida-xama-mistico" },
      { type: "level", min: 11 },
    ],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-orador-dos-elementos", name: "Orador dos Elementos", category: "class",
    description: "Você aprende e pode lançar uma magia de dano de ácido, eletricidade, fogo ou frio, arcana ou divina, de qualquer círculo que possa lançar. Além disso, pode aprender magias arcanas desses elementos como se fossem divinas.",
    prerequisites: [],
    grants: [
      {
        type: "choice",
        choiceId: "druida-orador-dos-elementos:magia",
        pick: 1,
        label: "Uma magia elemental (evocação)",
        options: [],
        query: { entity: "spell", upToMaxCircle: true, school: ["Evocação"], divine: true },
      },
    ],
    sourceClasses: ["druida"],
    // ponytail: o filtro é por ESCOLA (evocação, onde moram as magias de dano
    // elemental) porque o catálogo não classifica magia por tipo de dano.
  },
  {
    id: "druida-protecao-fungica", name: "Proteção Fúngica", category: "class",
    description: "Gaste 1 PM para cobrir seu corpo de esporos com duração sustentada: sempre que sofrer um ataque corpo a corpo de uma criatura adjacente, ela perde 1d8 PV. Veneno.",
    prerequisites: [{ type: "power", powerId: "druida-coracao-da-selva" }],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-transformacao-repugnante", name: "Transformação Repugnante", category: "class",
    description: "Quando usa Forma Selvagem, pode gastar +2 PM: inimigos em alcance curto sofrem 1d6 de dano psíquico por poder da Tormenta que você possui e ficam alquebrados e frustrados (Vontade CD Sab reduz).",
    prerequisites: [{ type: "power", powerId: "druida-forma-aberrante" }],
    grants: [], sourceClasses: ["druida"],
  },
  {
    id: "druida-xama-mistico", name: "Xamã Místico", category: "class",
    description: "Você recebe +1 PM por nível de druida, pode aprender e lançar magias de uma escola adicional e a CD para resistir a suas magias aumenta em +1.",
    prerequisites: [],
    grants: [{ type: "pm", value: { porNivel: 1 } }],
    sourceClasses: ["druida"],
    // ponytail: "não possuir Forma Selvagem" é um pré-requisito NEGATIVO, que o
    // vocabulário de Prerequisite não expressa.
  },
];

// ── Guerreiro ──────────────────────────────────────────────
const GUERREIRO_POWERS: Power[] = [
  {
    id: "guerreiro-ataque-reflexo", name: "Ataque Reflexo", category: "class",
    description: "Se um alvo adjacente ficar desprevenido ou se mover para fora do alcance, gasta 1 PM para um ataque corpo a corpo (uma vez por alvo por rodada).",
    prerequisites: [{ type: "attribute", attr: "dex", min: 1 }], grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-bater-e-correr", name: "Bater e Correr", category: "class",
    description: "Numa investida, continua se movendo após o ataque; 2 PM permite investida em terreno difícil sem penalidade de Defesa.",
    prerequisites: [], grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-especializacao-em-arma", name: "Especialização em Arma", category: "class",
    description: "Escolhe uma arma: +2 em rolagens de dano com ela. Repetível para armas diferentes.",
    prerequisites: [],
    grants: [
      {
        type: "choice",
        choiceId: "especializacao-em-arma:alvo",
        pick: 1,
        label: "Arma da especialização",
        options: Object.keys(WEAPON_FAMILIES).map((slug) => ({
          type: "ability" as const,
          abilityId: `especializacao-em-arma:${slug}`,
        })),
      },
    ],
    sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-especializacao-em-armadura", name: "Especialização em Armadura", category: "class",
    description: "Redução de dano 5 se estiver usando armadura pesada.",
    prerequisites: [{ type: "level", min: 12 }],
    // Condição INTRÍNSECA: o motor sabe qual armadura está equipada, então a
    // RD 5 aparece/some sozinha conforme o paper-doll.
    grants: [
      { type: "conditional", when: "armadura-pesada", grants: [{ type: "resistance", damageType: "geral", value: 5 }] },
    ],
    sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-golpe-de-raspao", name: "Golpe de Raspão", category: "class",
    description: "Uma vez por rodada, ao errar um ataque, gasta 2 PM para causar metade do dano que o ataque causaria.",
    prerequisites: [], grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-golpe-demolidor", name: "Golpe Demolidor", category: "class",
    description: "Ao usar quebrar ou atacar um objeto, gasta 2 PM para ignorar a RD dele.",
    prerequisites: [], grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-golpe-pessoal", name: "Golpe Pessoal", category: "class",
    description: "Constrói uma técnica de ataque única combinando efeitos (À Distância, Amplo, Atordoante, Brutal, etc.) com arma específica. Repetível para golpes diferentes. Heróis de Arton acrescenta os efeitos Avanço (+1 PM), Brando (+0 PM), Carregado (+1 PM), Sequencial (+2 PM), Sifão (+2 PM), Golpe de Abertura (–2 PM) e Truque Secreto (–2 PM).",
    prerequisites: [{ type: "level", min: 5 }], grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-mestre-em-arma", name: "Mestre em Arma", category: "class",
    description: "Escolhe uma arma já especializada: dano aumenta em um passo; 2 PM para rolar novamente um teste de ataque.",
    prerequisites: [{ type: "power", powerId: "guerreiro-especializacao-em-arma" }, { type: "level", min: 12 }],
    grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-planejamento-marcial", name: "Planejamento Marcial", category: "class",
    description: "Uma vez por dia, 1 hora + 3 PM: escolhe um poder de guerreiro/combate cujos pré-requisitos cumpra e ganha seus benefícios até o próximo dia.",
    prerequisites: [{ type: "skill", skillId: "Guerra" }, { type: "level", min: 10 }], grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-romper-resistencias", name: "Romper Resistências", category: "class",
    description: "Ao usar Ataque Especial, gasta 3 PM adicionais para ignorar qualquer redução de dano de um alvo.",
    prerequisites: [], grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-tornado-de-dor", name: "Tornado de Dor", category: "class",
    description: "Ação padrão + 2 PM: ataque corpo a corpo contra todos os inimigos adjacentes com dano cumulativo +2 por acerto.",
    prerequisites: [{ type: "level", min: 6 }], grants: [], sourceClasses: ["guerreiro"],
  },
  // ── Heróis de Arton ──────────────────────────────────────
  {
    id: "guerreiro-analise-tatica", name: "Análise Tática", category: "class",
    description: "Você recebe +2 em Guerra e pode fazer testes dessa perícia para identificar criatura contra humanoides.",
    prerequisites: [{ type: "skill", skillId: "Guerra" }],
    grants: [{ type: "skillBonus", skill: "Guerra", value: 2 }],
    sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-arremesso-de-investida", name: "Arremesso de Investida", category: "class",
    description: "Quando faz uma investida, você pode gastar 1 PM para realizar um ataque à distância adicional com uma arma de arremesso contra o alvo da investida.",
    prerequisites: [], grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-bloqueio-brutal", name: "Bloqueio Brutal", category: "class",
    description: "Uma vez por rodada, quando é atingido por um ataque, você pode gastar 2 PM para fazer uma rolagem de dano corpo a corpo e subtrair o resultado do dano causado pelo ataque.",
    prerequisites: [{ type: "attribute", attr: "str", min: 5 }],
    grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-corte-agil", name: "Corte Ágil", category: "class",
    description: "Uma vez por rodada, quando faz um ataque com uma arma ágil ou leve, pode gastar 1 PM para se mover até metade do seu deslocamento antes ou depois do ataque, sem ativar reações.",
    prerequisites: [{ type: "attribute", attr: "dex", min: 1 }],
    grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-criar-oportunidade", name: "Criar Oportunidade", category: "class",
    description: "Quando você ou um aliado em alcance curto atacar uma criatura sob efeito do seu Xadrez de Batalha, pode gastar 1 PM para que esse ataque cause +1d10 pontos de dano.",
    prerequisites: [{ type: "power", powerId: "guerreiro-xadrez-de-batalha" }],
    grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-defesa-estrategica", name: "Defesa Estratégica", category: "class",
    description: "Você soma sua Inteligência na Defesa, limitada pelo seu nível.",
    prerequisites: [{ type: "attribute", attr: "int", min: 1 }],
    grants: [{ type: "defense", value: { attrCappedByLevel: "int" } }],
    sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-determinacao-inabalavel", name: "Determinação Inabalável", category: "class",
    description: "Enquanto estiver com metade dos seus pontos de vida ou menos, você recebe +2 em testes de resistência e o custo da sua habilidade Durão diminui em –1 PM.",
    prerequisites: [{ type: "level", min: 11 }],
    grants: [
      {
        type: "conditional",
        when: "ferido",
        grants: [
          { type: "skillBonus", skill: "Fortitude", value: 2 },
          { type: "skillBonus", skill: "Reflexos", value: 2 },
          { type: "skillBonus", skill: "Vontade", value: 2 },
        ],
      },
    ],
    sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-estrategista-inspirador", name: "Estrategista Inspirador", category: "class",
    description: "No seu primeiro turno de combate, gaste uma ação padrão e faça um teste de Guerra: para cada 10 pontos no resultado, você e seus aliados em alcance curto recebem 1 PM temporário.",
    prerequisites: [{ type: "skill", skillId: "Guerra" }],
    grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-executor", name: "Executor", category: "class",
    description: "Você recebe +1d6 nas rolagens de dano contra criaturas que estejam com menos da metade dos pontos de vida. A cada quatro níveis além do 1º, esse dano extra aumenta em um passo.",
    prerequisites: [],
    grants: [
      {
        type: "conditional",
        when: "alvo-ferido",
        grants: [
          {
            type: "damageDice",
            byLevel: [
              { min: 1, dice: "1d6" },
              { min: 5, dice: "1d8" },
              { min: 9, dice: "1d10" },
              { min: 13, dice: "1d12" },
              // "a cada quatro níveis além do 1º" também alcança o 17º; o
              // degrau depois de 1d12 é 3d6 (ver damageSteps.ts).
              { min: 17, dice: "3d6" },
            ],
          },
        ],
      },
    ],
    sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-fender-defesas", name: "Fender Defesas", category: "class",
    description: "Quando você acerta um ataque usando Ataque Especial, a criatura sofre uma penalidade na Defesa igual ao total de PM gastos nessa habilidade por 1 rodada.",
    prerequisites: [], grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-inercia-do-aco", name: "Inércia do Aço", category: "class",
    description: "Quando acerta um ataque com uma arma de duas mãos, você pode gastar 3 PM para causar metade do dano desse ataque a cada inimigo adjacente ao alvo.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-investida-ricochete", name: "Investida Ricochete", category: "class",
    description: "Uma vez por rodada, quando faz uma investida e acerta o ataque, você pode gastar 2 PM para atacar outra criatura que consiga alcançar como parte dessa investida.",
    prerequisites: [
      { type: "power", powerId: "guerreiro-bater-e-correr" },
      { type: "level", min: 5 },
    ],
    grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-manobra-dupla", name: "Manobra Dupla", category: "class",
    description: "Uma vez por rodada, quando faz uma manobra de combate usando uma arma versátil, você pode pagar 1 PM para executar uma manobra diferente extra.",
    prerequisites: [], grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-mente-disciplinada", name: "Mente Disciplinada", category: "class",
    description: "Sempre que você é afetado por uma habilidade de um aliado que forneça bônus numérico em testes de perícia, rolagens de dano ou na Defesa, para você esse bônus aumenta em +1.",
    prerequisites: [{ type: "level", min: 6 }],
    grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-operacoes-combinadas", name: "Operações Combinadas", category: "class",
    description: "Quando usa Ordens de Engajamento, pode gastar +3 PM para atacar junto do aliado, compartilhando os bônus de habilidades com custo em PM que se apliquem ao ataque.",
    prerequisites: [
      { type: "power", powerId: "guerreiro-ordens-de-engajamento" },
      { type: "level", min: 14 },
    ],
    grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-ordens-de-engajamento", name: "Ordens de Engajamento", category: "class",
    description: "Uma vez por rodada, quando acerta um ataque em uma criatura sob efeito do seu Xadrez de Batalha, pode gastar 2 PM para que um aliado em alcance curto faça um ataque contra ela.",
    prerequisites: [
      { type: "power", powerId: "guerreiro-criar-oportunidade" },
      { type: "level", min: 11 },
    ],
    grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-recuperar-folego", name: "Recuperar Fôlego", category: "class",
    description: "Uma vez por cena, se estiver com 0 PM, você pode gastar uma ação de movimento para recuperar 1d8 PM.",
    prerequisites: [], grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-resiliencia-marcial", name: "Resiliência Marcial", category: "class",
    description: "Sempre que sofrer dano letal, você recebe redução de dano 1 cumulativa (limitada pelo seu nível), até o fim da cena ou até recuperar pontos de vida.",
    prerequisites: [{ type: "level", min: 4 }],
    grants: [], sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-soldado-de-infantaria", name: "Soldado de Infantaria", category: "class",
    description: "Você recebe +3m em seu deslocamento e seu limite de carga aumenta em 6 espaços.",
    prerequisites: [],
    grants: [
      { type: "movement", mode: "walk", value: 3, kind: "bonus" },
      { type: "carryCapacity", value: 6 },
    ],
    sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-velho-de-guerra", name: "Velho de Guerra", category: "class",
    description: "Você recebe +5 em Intimidação e imunidade a medo. Uma vez por cena pode gastar 5 PM para evitar completamente um efeito usado contra você por outra criatura.",
    prerequisites: [{ type: "level", min: 17 }],
    grants: [{ type: "skillBonus", skill: "Intimidação", value: 5 }],
    sourceClasses: ["guerreiro"],
  },
  {
    id: "guerreiro-xadrez-de-batalha", name: "Xadrez de Batalha", category: "class",
    description: "Ação de movimento + 1 PM para analisar um oponente em alcance curto: você recebe +2 na Defesa e em testes de Reflexos contra essa criatura até o fim da cena (+1 por outro poder que tenha este como pré-requisito).",
    prerequisites: [{ type: "skill", skillId: "Guerra" }],
    activation: "active",
    grants: [
      { type: "defense", value: 2 },
      { type: "skillBonus", skill: "Reflexos", value: 2 },
    ],
    sourceClasses: ["guerreiro"],
  },
];

// ── Inventor ───────────────────────────────────────────────
const INVENTOR_POWERS: Power[] = [
  {
    id: "inventor-agite-antes-de-usar", name: "Agite Antes de Usar", category: "class",
    description: "Ao usar preparado alquímico que causa dano, gasta PM (limitado por Inteligência) para dados extras de dano do mesmo tipo.",
    prerequisites: [{ type: "skill", skillId: "Ofício (alquimista)" }], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-ajuste-de-mira", name: "Ajuste de Mira", category: "class",
    description: "Ação padrão + PM (limitado por Inteligência): +1 em rolagens de dano por PM com arma à distância até o fim da cena.",
    prerequisites: [{ type: "power", powerId: "inventor-balistica" }], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-alquimista-de-batalha", name: "Alquimista de Batalha", category: "class",
    description: "Ao usar preparado alquímico ou poção de dano, soma Inteligência na rolagem de dano.",
    prerequisites: [{ type: "power", powerId: "inventor-alquimista-iniciado" }], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-alquimista-iniciado", name: "Alquimista Iniciado", category: "class",
    description: "Recebe um livro de fórmulas; pode fabricar poções de 1º e 2º círculos que conheça.",
    prerequisites: [
      { type: "attribute", attr: "int", min: 1 },
      { type: "attribute", attr: "wis", min: 1 },
      { type: "skill", skillId: "Ofício (alquimista)" },
    ],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-armeiro", name: "Armeiro", category: "class",
    description: "Proficiência com armas marciais corpo a corpo; usa Inteligência em vez de Força em ataque/dano com elas.",
    prerequisites: [{ type: "skill", skillId: "Luta" }, { type: "skill", skillId: "Ofício (armeiro)" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-ativacao-rapida", name: "Ativação Rápida", category: "class",
    description: "Ativar engenhoca com ação padrão pode pagar 2 PM para virar ação de movimento.",
    prerequisites: [{ type: "power", powerId: "inventor-engenhoqueiro" }, { type: "level", min: 7 }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-automato", name: "Autômato", category: "class",
    description: "Fabrica um autômato (parceiro iniciante mecânico) de um tipo à escolha.",
    prerequisites: [], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-automato-prototipado", name: "Autômato Prototipado", category: "class",
    description: "Ação padrão + 2 PM: rola 1d6 para ativar melhoria experimental no autômato (2-6 melhora, 1 enguiça).",
    prerequisites: [{ type: "power", powerId: "inventor-automato" }, { type: "power", powerId: "inventor-engenhoqueiro" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-balistica", name: "Balística", category: "class",
    description: "Proficiência com armas marciais à distância ou de fogo; usa Inteligência em vez de Destreza em ataque com elas.",
    prerequisites: [{ type: "skill", skillId: "Pontaria" }, { type: "skill", skillId: "Ofício (armeiro)" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-blindagem", name: "Blindagem", category: "class",
    description: "Pode usar Inteligência na Defesa com armadura pesada (sem somar Destreza).",
    prerequisites: [{ type: "power", powerId: "inventor-couraceiro" }, { type: "level", min: 8 }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-cano-raiado", name: "Cano Raiado", category: "class",
    description: "Arma de disparo feita por você recebe +1 na margem de ameaça.",
    prerequisites: [{ type: "power", powerId: "inventor-balistica" }, { type: "level", min: 5 }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-catalisador-instavel", name: "Catalisador Instável", category: "class",
    description: "Ação completa + 3 PM: fabrica preparado/poção conhecida instantaneamente por metade do custo, dura até o fim da cena.",
    prerequisites: [{ type: "power", powerId: "inventor-alquimista-iniciado" }], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-chutes-e-palavroes", name: "Chutes e Palavrões", category: "class",
    description: "Gasta 1 PM para repetir um teste de Ofício (engenhoqueiro) recém realizado.",
    prerequisites: [{ type: "power", powerId: "inventor-engenhoqueiro" }], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-conhecimento-de-formulas", name: "Conhecimento de Fórmulas", category: "class",
    description: "Aprende três fórmulas de círculos que possa aprender. Repetível.",
    prerequisites: [{ type: "power", powerId: "inventor-alquimista-iniciado" }], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-couraceiro", name: "Couraceiro", category: "class",
    description: "Proficiência com armaduras pesadas e escudos; usa Inteligência em vez de Destreza na Defesa com armadura.",
    prerequisites: [{ type: "skill", skillId: "Ofício (armeiro)" }], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-engenhoqueiro", name: "Engenhoqueiro", category: "class",
    description: "Pode fabricar engenhocas (itens que simulam magias).",
    prerequisites: [{ type: "attribute", attr: "int", min: 3 }, { type: "skill", skillId: "Ofício (engenhoqueiro)" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-farmaceutico", name: "Farmacêutico", category: "class",
    description: "Ao usar item alquímico curativo, gasta PM (limitado por Inteligência) para dados extras de cura.",
    prerequisites: [{ type: "attribute", attr: "wis", min: 1 }, { type: "skill", skillId: "Ofício (alquimista)" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-ferreiro", name: "Ferreiro", category: "class",
    description: "Arma corpo a corpo feita por você tem dano aumentado em um passo.",
    prerequisites: [{ type: "power", powerId: "inventor-armeiro" }, { type: "level", min: 5 }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-granadeiro", name: "Granadeiro", category: "class",
    description: "Pode arremessar itens alquímicos e poções em alcance médio, usando Inteligência em vez de Destreza para a CD.",
    prerequisites: [{ type: "power", powerId: "inventor-alquimista-de-batalha" }], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-homunculo", name: "Homúnculo", category: "class",
    description: "Possui um homúnculo (parceiro que dá +2 numa perícia à escolha); pode sofrer 1d6 para ele conceder +2 de Defesa até o fim da cena.",
    prerequisites: [{ type: "power", powerId: "inventor-alquimista-iniciado" }], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-invencao-potente", name: "Invenção Potente", category: "class",
    description: "Ao usar item/engenhoca fabricado por você, gasta 1 PM para +2 na CD para resistir a ele.",
    prerequisites: [], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-maestria-em-pericia", name: "Maestria em Perícia", category: "class",
    description: "Escolhe perícias treinadas iguais à Inteligência: gasta 1 PM para escolher 10, exceto em testes de ataque.",
    prerequisites: [], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-manutencao-eficiente", name: "Manutenção Eficiente", category: "class",
    description: "O limite de engenhocas mantidas aumenta em +3; cada uma ocupa meio espaço.",
    prerequisites: [{ type: "power", powerId: "inventor-engenhoqueiro" }, { type: "level", min: 5 }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-mestre-alquimista", name: "Mestre Alquimista", category: "class",
    description: "Pode fabricar poções com fórmulas de qualquer círculo que conheça.",
    prerequisites: [
      { type: "attribute", attr: "int", min: 3 },
      { type: "attribute", attr: "wis", min: 3 },
      { type: "power", powerId: "inventor-alquimista-iniciado" },
      { type: "level", min: 10 },
    ],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-mestre-cuca", name: "Mestre Cuca", category: "class",
    description: "Comidas que você cozinha têm o bônus numérico aumentado em +1.",
    prerequisites: [{ type: "skill", skillId: "Ofício (cozinheiro)" }], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-mistura-fervilhante", name: "Mistura Fervilhante", category: "class",
    description: "Ao usar item alquímico/poção, gasta 2 PM para dobrar a área de efeito dele.",
    prerequisites: [{ type: "power", powerId: "inventor-alquimista-iniciado" }, { type: "level", min: 5 }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-oficina-de-campo", name: "Oficina de Campo", category: "class",
    description: "1 hora + 2 PM: manutenção do grupo — armas +1 em ataque, armaduras/escudos –1 na penalidade, dura um dia.",
    prerequisites: [{ type: "skill", skillId: "Ofício (armeiro)" }], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-pedra-de-amolar", name: "Pedra de Amolar", category: "class",
    description: "Ação de movimento + PM (limitado por Inteligência): +1 em rolagens de dano por PM com arma corpo a corpo até o fim da cena.",
    prerequisites: [{ type: "power", powerId: "inventor-armeiro" }], grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-sintese-rapida", name: "Síntese Rápida", category: "class",
    description: "Não sofre a penalidade de –5 em Ofício para fabricar o dobro de doses de itens alquímicos e poções.",
    prerequisites: [{ type: "power", powerId: "inventor-alquimista-iniciado" }], grants: [], sourceClasses: ["inventor"],
  },
  // ── Heróis de Arton ──────────────────────────────────────
  {
    id: "inventor-alquimista-eximio", name: "Alquimista Exímio", category: "class",
    description: "Quando você usa um preparado alquímico ou uma poção, a CD para resistir a ele aumenta em +2 e, se ele causar dano ou recuperar PV ou PM, esse efeito aumenta em +1 por dado.",
    prerequisites: [{ type: "power", powerId: "inventor-alquimista-iniciado" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-alterar-programacao", name: "Alterar Programação", category: "class",
    description: "Ação completa + 3 PM para alterar a programação de um construto não inteligente adjacente: teste de Ofício oposto à Vontade dele. Vencendo, fica confuso e vulnerável; se for lacaio, fica sob seu controle até o fim da aventura.",
    prerequisites: [{ type: "skill", skillId: "Ofício" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-aparato-personalizado", name: "Aparato Personalizado", category: "class",
    description: "O primeiro aparato de cada uma de suas engenhocas não aumenta a CD para ativá-la.",
    prerequisites: [{ type: "power", powerId: "inventor-engenhoqueiro" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-armadura-avancada", name: "Armadura Avançada", category: "class",
    description: "Quando ativa uma engenhoca acoplada, você recebe um bônus no teste de ativação igual ao número de melhorias da armadura. Além disso, pode gastar 4 PM para ativá-la como ação livre.",
    prerequisites: [
      { type: "power", powerId: "inventor-armadura-mecanizada" },
      { type: "level", min: 7 },
    ],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-armadura-mecanizada", name: "Armadura Mecanizada", category: "class",
    description: "Gaste T$ 100 e 1 dia de trabalho para acoplar uma engenhoca em sua armadura. Armaduras leves comportam uma; pesadas, até três. Engenhoca acoplada não conta no limite de itens vestidos.",
    prerequisites: [{ type: "power", powerId: "inventor-engenhoqueiro" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-artesao-criativo", name: "Artesão Criativo", category: "class",
    description: "Você pode usar Ofício (artesão) no lugar de qualquer outro Ofício para qualquer fim, inclusive pré-requisitos.",
    prerequisites: [{ type: "skill", skillId: "Ofício" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-automato-alquimico", name: "Autômato Alquímico", category: "class",
    description: "Seu autômato pode armazenar itens alquímicos e poções, com capacidade de carga igual à sua Inteligência. Uma vez por rodada, você pode gastar 1 PM para usar um desses itens como ação livre.",
    prerequisites: [{ type: "power", powerId: "inventor-automato" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-automato-engenhocado", name: "Autômato Engenhocado", category: "class",
    description: "Gaste T$ 100 e 1 dia de trabalho para acoplar em seu autômato uma engenhoca que simule uma magia de 1º círculo. Uma vez por rodada, pode gastar +2 PM para ativá-la como ação de movimento, com origem no autômato.",
    prerequisites: [{ type: "power", powerId: "inventor-automato-prototipado" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-catalisador-experimental", name: "Catalisador Experimental", category: "class",
    description: "Quando ativa uma engenhoca, você pode usar um catalisador e aplicar seus efeitos a ela.",
    prerequisites: [
      { type: "power", powerId: "inventor-engenhoqueiro" },
      { type: "level", min: 5 },
    ],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-estilista", name: "Estilista", category: "class",
    description: "Vestindo um item de vestuário feito por você, o bônus em perícias fornecido por ele aumenta em +1 e se aplica também a testes de Diplomacia e Enganação com criaturas inteligentes.",
    prerequisites: [
      { type: "attribute", attr: "cha", min: 1 },
      { type: "skill", skillId: "Ofício" },
    ],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-explicacao-cientifica", name: "Explicação Científica", category: "class",
    description: "Ação de movimento + PM limitado pela sua Inteligência: você recebe resistência a magia igual aos PM gastos até o fim da cena.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-explorar-fraqueza", name: "Explorar Fraqueza", category: "class",
    description: "Quando usa Encontrar Fraqueza em um inimigo, você também ignora 5 pontos da redução de dano dele até o fim da cena.",
    prerequisites: [],
    grants: [], sourceClasses: ["inventor"],
    // ponytail: o livro exige Encontrar Fraqueza, ausente do catálogo.
  },
  {
    id: "inventor-farmacia-magica", name: "Farmácia Mágica", category: "class",
    description: "Você pode usar Farmacêutico em poções de cura.",
    prerequisites: [
      { type: "power", powerId: "inventor-alquimista-iniciado" },
      { type: "power", powerId: "inventor-farmaceutico" },
    ],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-forcar-a-calibragem", name: "Forçar a Calibragem", category: "class",
    description: "Quando faz um teste para ativar uma engenhoca, você pode sofrer –5 nesse teste para aumentar a CD para resistir à engenhoca em +2.",
    prerequisites: [{ type: "power", powerId: "inventor-engenhoqueiro" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-galvanizacao", name: "Galvanização", category: "class",
    description: "Ação padrão para adicionar um material especial a um item adequado, a 5% do preço e sem teste de Ofício — mas só dura até o fim da cena. Não conta no limite de melhorias.",
    prerequisites: [{ type: "skill", skillId: "Ofício" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-genio-inovador", name: "Gênio Inovador", category: "class",
    description: "Você pode usar Inteligência como atributo-chave de até duas perícias a sua escolha. Além disso, itens superiores que fabrica ganham uma melhoria extra gratuita e podem ter dois materiais especiais.",
    prerequisites: [{ type: "level", min: 17 }],
    grants: [
      {
        type: "choice",
        choiceId: "inventor-genio-inovador:pericias",
        pick: 2,
        label: "Duas perícias que passam a usar Inteligência",
        options: GENIO_INOVADOR_PERICIAS,
      },
    ],
    sourceClasses: ["inventor"],
  },
  {
    id: "inventor-golpe-de-genio", name: "Golpe de Gênio", category: "class",
    description: "Uma vez por aventura, você pode usar Engenhosidade duas vezes em um mesmo teste, ou fabricar um item superior ou mágico com uma semana de trabalho em vez de um mês.",
    prerequisites: [{ type: "level", min: 11 }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-infusao-distante", name: "Infusão Distante", category: "class",
    description: "Quando usa um item alquímico ou poção que afetaria apenas um alvo adjacente, pode gastar 1 PM para afetar um alvo em alcance curto (médio, se tiver Granadeiro).",
    prerequisites: [{ type: "power", powerId: "inventor-alquimista-iniciado" }],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-oficina-esoterica", name: "Oficina Esotérica", category: "class",
    description: "Você pode usar Oficina de Campo em itens esotéricos, poções e pergaminhos: esotéricos aumentam o limite de PM em +1, poções rendem duas doses e pergaminhos permitem +1 PM em aprimoramentos.",
    prerequisites: [
      { type: "skill", skillId: "Misticismo" },
      { type: "power", powerId: "inventor-oficina-de-campo" },
    ],
    grants: [], sourceClasses: ["inventor"],
  },
  {
    id: "inventor-saraivada-alquimica", name: "Saraivada Alquímica", category: "class",
    description: "Quando usa um preparado alquímico ou poção de dano, pode gastar 2 PM e uma dose extra do mesmo item para aumentar o dano causado em 50%.",
    prerequisites: [
      { type: "power", powerId: "inventor-granadeiro" },
      { type: "level", min: 7 },
    ],
    grants: [], sourceClasses: ["inventor"],
  },
];

// ── Ladino ─────────────────────────────────────────────────
const LADINO_POWERS: Power[] = [
  {
    id: "ladino-assassinar", name: "Assassinar", category: "class",
    description: "Ação de movimento + 3 PM: analisa uma criatura; até o próximo turno, o próximo Ataque Furtivo contra ela dobra os dados extras.",
    prerequisites: [{ type: "level", min: 5 }], grants: [], sourceClasses: ["ladino"],
  },
  {
    id: "ladino-contatos-no-submundo", name: "Contatos no Submundo", category: "class",
    description: "Em vila+, gasta 2 PM e testa Carisma (CD 10): +5 em Investigação para interrogar, 20% desconto, acesso a itens proibidos.",
    prerequisites: [], grants: [], sourceClasses: ["ladino"],
  },
  {
    id: "ladino-escapista", name: "Escapista", category: "class",
    description: "+5 em Acrobacia para escapar, passar por espaço apertado/inimigo, resistir a efeitos de movimento.",
    prerequisites: [],
    grants: [{ type: "conditional", when: "escapando-ou-fugindo", grants: [{ type: "skillBonus", skill: "Acrobacia", value: 5 }] }],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-fuga-formidavel", name: "Fuga Formidável", category: "class",
    description: "Ação completa + 1 PM: analisa o local; até o fim da cena, +3m deslocamento, +5 Acrobacia/Atletismo, ignora terreno difícil (só ao fugir).",
    prerequisites: [{ type: "attribute", attr: "int", min: 1 }], grants: [], sourceClasses: ["ladino"],
  },
  {
    id: "ladino-gatuno", name: "Gatuno", category: "class",
    description: "+2 em Atletismo; ao escalar, não fica desprevenido e avança deslocamento normal.",
    prerequisites: [], grants: [{ type: "skillBonus", skill: "Atletismo", value: 2 }], sourceClasses: ["ladino"],
  },
  {
    id: "ladino-ladrao-arcano", name: "Ladrão Arcano", category: "class",
    description: "Ataque furtivo em conjurador: rouba magia já vista (1 PM por círculo, até 4º); pode lançá-la até o fim da cena (Int).",
    prerequisites: [{ type: "power", powerId: "ladino-roubo-de-mana" }, { type: "level", min: 13 }],
    grants: [], sourceClasses: ["ladino"],
  },
  {
    id: "ladino-mao-na-boca", name: "Mão na Boca", category: "class",
    description: "+2 em testes de agarrar; ataque furtivo em desprevenido permite agarrar como ação livre, impedindo fala.",
    prerequisites: [{ type: "skill", skillId: "Luta" }],
    grants: [{ type: "maneuverBonus", maneuver: "agarrar", value: 2 }],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-maos-rapidas", name: "Mãos Rápidas", category: "class",
    description: "Uma vez por rodada, teste de Ladinagem (fechaduras/ocultar/punga/sabotar) pode virar ação livre por 1 PM.",
    prerequisites: [{ type: "attribute", attr: "dex", min: 2 }, { type: "skill", skillId: "Ladinagem" }],
    grants: [], sourceClasses: ["ladino"],
  },
  {
    id: "ladino-mente-criminosa", name: "Mente Criminosa", category: "class",
    description: "Soma Inteligência em Ladinagem e Furtividade.",
    prerequisites: [{ type: "attribute", attr: "int", min: 1 }],
    grants: [
      { type: "attributeSwap", scope: { kind: "skill", skill: "Ladinagem" }, from: "dex", to: "int" },
    ],
    sourceClasses: ["ladino"], // ponytail: "soma Int" (adiciona) é modelado como attributeSwap (troca) — aproximação; efeito prático de "+Int em vez de +Des" é equivalente na maioria das builds.
  },
  {
    id: "ladino-oportunismo", name: "Oportunismo", category: "class",
    description: "Uma vez por rodada, quando inimigo adjacente sofre dano de aliado, gasta 2 PM para atacá-lo corpo a corpo.",
    prerequisites: [{ type: "level", min: 6 }], grants: [], sourceClasses: ["ladino"],
  },
  {
    id: "ladino-rolamento-defensivo", name: "Rolamento Defensivo", category: "class",
    description: "Ao sofrer dano, gasta 2 PM para reduzi-lo à metade; fica caído após usar.",
    prerequisites: [{ type: "skill", skillId: "Reflexos" }], grants: [], sourceClasses: ["ladino"],
  },
  {
    id: "ladino-roubo-de-mana", name: "Roubo de Mana", category: "class",
    description: "Dano de ataque furtivo: cada 1d6 dá 1 PM temporário e a criatura perde 1 PM. Uma vez por cena por criatura.",
    prerequisites: [{ type: "power", powerId: "ladino-truque-magico" }, { type: "level", min: 7 }],
    grants: [], sourceClasses: ["ladino"],
  },
  {
    id: "ladino-saqueador-de-tumbas", name: "Saqueador de Tumbas", category: "class",
    description: "+5 em Investigação (armadilhas) e em resistência a elas; desabilita mecanismos em ação padrão em vez de 1d4 rodadas.",
    prerequisites: [],
    grants: [
      { type: "conditional", when: "vs-armadilhas", grants: [
        { type: "skillBonus", skill: "Investigação", value: 5 },
        { type: "skillBonus", skill: "Fortitude", value: 5 },
        { type: "skillBonus", skill: "Reflexos", value: 5 },
        { type: "skillBonus", skill: "Vontade", value: 5 },
      ] },
    ],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-sombra", name: "Sombra", category: "class",
    description: "+2 em Furtividade; sem penalidade ao se mover no deslocamento normal; penalidade por ações chamativas reduzida para –10.",
    prerequisites: [{ type: "skill", skillId: "Furtividade" }],
    grants: [{ type: "skillBonus", skill: "Furtividade", value: 2 }], sourceClasses: ["ladino"],
  },
  {
    id: "ladino-truque-magico", name: "Truque Mágico", category: "class",
    description: "Aprende e pode lançar uma magia arcana de 1º círculo (atributo-chave Inteligência). Repetível.",
    prerequisites: [{ type: "attribute", attr: "int", min: 1 }],
    grants: [
      {
        type: "choice",
        choiceId: "ladino-truque-magico:magia",
        pick: 1,
        label: "Uma magia arcana de 1º círculo",
        options: [],
        query: { entity: "spell", circle: 1, tradition: "arcana", castingAttr: "int" },
      },
    ],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-velocidade-ladina", name: "Velocidade Ladina", category: "class",
    description: "Uma vez por rodada, gasta 2 PM para uma ação de movimento adicional.",
    prerequisites: [{ type: "attribute", attr: "dex", min: 2 }, { type: "skill", skillId: "Iniciativa" }],
    grants: [], sourceClasses: ["ladino"],
  },
  {
    id: "ladino-veneno-persistente", name: "Veneno Persistente", category: "class",
    description: "Veneno aplicado a arma dura três ataques em vez de um.",
    prerequisites: [{ type: "power", powerId: "ladino-veneno-potente" }, { type: "level", min: 8 }],
    grants: [], sourceClasses: ["ladino"],
  },
  {
    id: "ladino-veneno-potente", name: "Veneno Potente", category: "class",
    description: "A CD para resistir aos venenos que você usa aumenta em +5.",
    prerequisites: [{ type: "skill", skillId: "Ofício (alquimista)" }], grants: [], sourceClasses: ["ladino"],
  },
  // ── Heróis de Arton ──────────────────────────────────────
  {
    id: "ladino-ameaca-brutal", name: "Ameaça Brutal", category: "class",
    description: "Se fizer um teste de Intimidação para assustar uma criatura na qual tenha causado dano desde a última rodada, você recebe +5 no teste e ela fica apavorada se você passar por 5 ou mais (em vez de 10 ou mais).",
    prerequisites: [],
    grants: [
      {
        type: "conditional",
        when: "alvo-ferido-por-voce",
        grants: [{ type: "skillBonus", skill: "Intimidação", value: 5 }],
      },
    ],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-assassino-em-serie", name: "Assassino em Série", category: "class",
    description: "Você pode gastar 2 PM para usar Ataque Furtivo uma segunda vez na rodada.",
    prerequisites: [{ type: "level", min: 11 }],
    grants: [],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-ataque-furtivo-letal", name: "Ataque Furtivo Letal", category: "class",
    description: "Quando você faz um ataque furtivo, sempre que rolar o resultado máximo ou um ponto abaixo em um dado da habilidade (por exemplo, um 5 ou 6 ao rolar 1d6), role um dado extra.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-bombardeiro-furtivo", name: "Bombardeiro Furtivo", category: "class",
    description: "Você pode usar Ataque Furtivo ao utilizar preparados alquímicos de dano.",
    prerequisites: [{ type: "skill", skillId: "Ofício" }],
    grants: [],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-chefe-de-gangue", name: "Chefe de Gangue", category: "class",
    description: "Seus capangas podem usar Ataque Furtivo +1d6 e Evasão, e podem fazer testes de Reflexos usando o seu valor nessa perícia.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-conhecimento-anatomico", name: "Conhecimento Anatômico", category: "class",
    description: "Contra humanoides, os dados do seu Ataque Furtivo aumentam em um passo.",
    prerequisites: [{ type: "skill", skillId: "Cura" }],
    grants: [],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-enganar-os-olhos", name: "Enganar os Olhos", category: "class",
    description: "Quando você faz um teste de Acrobacia para passar por inimigo, a criatura o considera invisível por 1 rodada (Reflexos CD Des evita).",
    prerequisites: [],
    grants: [],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-finta-acrobatica", name: "Finta Acrobática", category: "class",
    description: "Você soma sua Destreza em testes de Enganação para fintar.",
    prerequisites: [
      { type: "skill", skillId: "Acrobacia" },
      { type: "skill", skillId: "Enganação" },
    ],
    grants: [
      {
        type: "conditional",
        when: "fintando",
        grants: [{ type: "skillBonus", skill: "Enganação", value: { attr: "dex" } }],
      },
    ],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-improvisacao-arcana", name: "Improvisação Arcana", category: "class",
    description: "Quando passa em um teste de Misticismo para lançar uma magia arcana que não conhece de um pergaminho, para cada 2 pontos acima da CD você pode gastar 1 PM em aprimoramentos da magia.",
    prerequisites: [{ type: "skill", skillId: "Misticismo" }],
    grants: [],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-investida-rasteira", name: "Investida Rasteira", category: "class",
    description: "Se você acertar um ataque corpo a corpo contra uma criatura que sofreu uma investida desde a última rodada, ela fica desprevenida por 1 rodada e caída (Reflexos CD Des evita).",
    prerequisites: [],
    grants: [],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-mestre-assassino", name: "Mestre Assassino", category: "class",
    description: "Quando usa Assassinar, pode gastar +2 PM por efeito: usar como ação livre, rolar dois dados no ataque e usar o melhor, ou ignorar a imunidade a acertos críticos do alvo. Pode combinar quantos quiser.",
    prerequisites: [
      { type: "skill", skillId: "Cura" },
      { type: "skill", skillId: "Percepção" },
      { type: "power", powerId: "ladino-assassinar" },
      { type: "power", powerId: "ladino-ataque-furtivo-letal" },
      { type: "level", min: 11 },
    ],
    grants: [],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-mestre-envenenador", name: "Mestre Envenenador", category: "class",
    description: "Quando afeta uma criatura com um veneno, pode gastar +2 PM por efeito: aumentar os efeitos do veneno em mais um dado, aumentar a CD em +5, ou ignorar a imunidade a venenos da criatura.",
    prerequisites: [
      { type: "skill", skillId: "Cura" },
      { type: "power", powerId: "ladino-veneno-persistente" },
      { type: "level", min: 11 },
    ],
    grants: [],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-papo-furado", name: "Papo Furado", category: "class",
    description: "Quando você passa em um teste de Diplomacia contra uma criatura, se passar também em um teste de Enganação contra ela até o fim do seu próximo turno, a atitude dela em relação a você melhora em uma categoria.",
    prerequisites: [
      { type: "skill", skillId: "Diplomacia" },
      { type: "skill", skillId: "Enganação" },
    ],
    grants: [],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-precisao-furtiva", name: "Precisão Furtiva", category: "class",
    description: "O alcance do seu Ataque Furtivo aumenta em uma categoria. Além disso, quando você ataca uma criatura desprevenida ou que esteja flanqueando, sua margem de ameaça aumenta em +2.",
    prerequisites: [{ type: "skill", skillId: "Pontaria" }],
    grants: [
      {
        type: "conditional",
        when: "alvo-vulneravel",
        grants: [{ type: "critModifier", rangeBonus: 2 }],
      },
    ],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-rei-do-crime", name: "Rei do Crime", category: "class",
    description: "Uma vez por cena, você pode gastar 6 PM para invocar 2d4+2 assassinos capangas em alcance curto (deslocamento 9m, Defesa 17, dano 1d6+5 de corte, Ataque Furtivo +4d6). Uma vez por rodada pode sacrificar um capanga adjacente para ignorar um efeito.",
    prerequisites: [
      { type: "power", powerId: "ladino-chefe-de-gangue" },
      { type: "power", powerId: "ladino-contatos-no-submundo" },
      { type: "power", powerId: "ladino-mente-criminosa" },
      { type: "level", min: 17 },
    ],
    grants: [],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-sabotagem-corrosiva", name: "Sabotagem Corrosiva", category: "class",
    description: "Ao testar Ladinagem para abrir fechaduras ou sabotar, você pode gastar um ácido para receber +5 no teste. Também pode gastar uma ação de movimento e um ácido para um teste de Ladinagem oposto a Reflexos: vencendo, o alvo fica desprevenido e sofre –5 em ataques por 1 rodada.",
    prerequisites: [],
    grants: [],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-senhor-do-submundo", name: "Senhor do Submundo", category: "class",
    description: "Você recebe +5 em Intimidação e imunidade a medo. Quando fica adjacente a outra criatura, pode deixá-la apavorada e desprevenida por 1 rodada (uma vez por criatura em cada cena).",
    prerequisites: [
      { type: "skill", skillId: "Intimidação" },
      { type: "level", min: 17 },
    ],
    grants: [{ type: "skillBonus", skill: "Intimidação", value: 5 }],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-truque-de-palco", name: "Truque de Palco", category: "class",
    description: "Escolha três magias arcanas de 1º círculo que possuam o aprimoramento truque. Você aprende e pode lançá-las (atributo-chave Inteligência), mas apenas com esse aprimoramento. Não é uma habilidade mágica.",
    prerequisites: [{ type: "skill", skillId: "Atuação" }],
    grants: [
      {
        type: "choice",
        choiceId: "ladino-truque-de-palco:magias",
        pick: 3,
        label: "Três magias arcanas de 1º círculo (só o truque)",
        options: [],
        query: { entity: "spell", circle: 1, tradition: "arcana", castingAttr: "int" },
      },
    ],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-truque-do-chapeu", name: "Truque do Chapéu", category: "class",
    description: "Uma vez por rodada, você pode gastar uma ação de movimento para tirar e arremessar um item que esteja vestindo em uma criatura em alcance curto, podendo fazer junto um ataque com arma de arremesso ou arremessar um preparado alquímico.",
    prerequisites: [{ type: "skill", skillId: "Enganação" }],
    grants: [],
    sourceClasses: ["ladino"],
  },
  {
    id: "ladino-vestido-para-a-ocasiao", name: "Vestido Para a Ocasião", category: "class",
    description: "Usando um traje da corte ou de viajante, você pode gastar uma ação completa e 1 PM para transformá-lo em outro item de vestuário mundano até o fim da cena. Isso fornece +5 em testes de Enganação para disfarce.",
    prerequisites: [{ type: "skill", skillId: "Enganação" }],
    grants: [],
    sourceClasses: ["ladino"],
  },
];

// ── Lutador ────────────────────────────────────────────────
const LUTADOR_POWERS: Power[] = [
  {
    id: "lutador-arma-improvisada", name: "Arma Improvisada", category: "class",
    description: "Ataques com armas improvisadas contam como desarmados, com dano aumentado em um passo; podem quebrar em erro ímpar.",
    prerequisites: [], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-ate-acertar", name: "Até Acertar", category: "class",
    description: "Ao errar ataque desarmado, bônus cumulativo +2 em ataque/dano desarmado contra o mesmo oponente, até acertar ou fim da cena.",
    prerequisites: [], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-bracos-calejados", name: "Braços Calejados", category: "class",
    description: "Sem armadura, soma Força na Defesa, limitado pelo nível.",
    prerequisites: [],
    // Sem armadura: +Força na Defesa, min(For, nível).
    grants: [{ type: "conditional", when: "sem-armadura", grants: [
      { type: "defense", value: { attrCappedByLevel: "str" } },
    ]}],
    sourceClasses: ["lutador"],
  },
  {
    id: "lutador-cabecada", name: "Cabeçada", category: "class",
    description: "Ataque desarmado + 2 PM: oponente fica desprevenido contra este ataque. Uma vez por cena por criatura.",
    prerequisites: [], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-chave", name: "Chave", category: "class",
    description: "Agarrando uma criatura e causando dano por manobra, o dano desarmado aumenta em um passo.",
    prerequisites: [
      { type: "attribute", attr: "int", min: 1 },
      { type: "power", powerId: "lutador-lutador-de-chao" },
      { type: "level", min: 4 },
    ],
    // Ativo na pratica: so vale enquanto se esta agarrando. O toggle e a
    // declaracao de que a condicao vale agora.
    activation: "active",
    grants: [{ type: "damageStep", value: 1, weaponGroup: "unarmed" }],
    sourceClasses: ["lutador"],
  },
  {
    id: "lutador-confianca-dos-ringues", name: "Confiança dos Ringues", category: "class",
    description: "Quando oponente erra ataque corpo a corpo contra você, recebe 1 PM temporário.",
    prerequisites: [{ type: "level", min: 10 }], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-convencido", name: "Convencido", category: "class",
    description: "Resistência a encantamentos +5.",
    prerequisites: [],
    grants: [
      { type: "conditional", when: "vs-encantamento", grants: [
        { type: "skillBonus", skill: "Fortitude", value: 5 },
        { type: "skillBonus", skill: "Reflexos", value: 5 },
        { type: "skillBonus", skill: "Vontade", value: 5 },
      ] },
    ],
    sourceClasses: ["lutador"],
  },
  {
    id: "lutador-golpe-baixo", name: "Golpe Baixo", category: "class",
    description: "Ataque desarmado + 2 PM: se acertar, oponente testa Fortitude (CD For) ou fica atordoado 1 rodada. Uma vez por cena por criatura.",
    prerequisites: [], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-golpe-imprudente", name: "Golpe Imprudente", category: "class",
    description: "Ao usar Golpe Relâmpago, ataques desarmados recebem um dado extra de dano, mas sofre –5 na Defesa até o próximo turno.",
    prerequisites: [], sourceClasses: ["lutador"],
    activation: "active",
    grants: [
      { type: "defense", value: -5 },
      // ponytail: "um dado extra do mesmo tipo" depende do dado base do ataque
      // desarmado (varia por nível/Golpe Relâmpago) — sem grant paramétrico
      // para isso ainda; a penalidade de Defesa é real.
      { type: "ability", abilityId: "lutador-golpe-imprudente" },
    ],
  },
  {
    id: "lutador-imobilizacao", name: "Imobilização", category: "class",
    description: "Agarrando uma criatura, ação completa + teste de manobra para imobilizá-la (indefesa).",
    prerequisites: [{ type: "power", powerId: "lutador-chave" }, { type: "level", min: 8 }],
    grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-lingua-dos-becos", name: "Língua dos Becos", category: "class",
    description: "1 PM: usa Força no lugar de Carisma em teste de perícia baseada em Carisma.",
    prerequisites: [{ type: "attribute", attr: "str", min: 1 }, { type: "skill", skillId: "Intimidação" }],
    grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-lutador-de-chao", name: "Lutador de Chão", category: "class",
    description: "+2 em testes de ataque para agarrar e derrubar; ao agarrar, 1 PM para derrubar como ação livre.",
    // Passivo. `agarrar` não está no enum de manobra (só derrubar/desarmar/
    // quebrar), então só a metade modelável entra.
    prerequisites: [], grants: [{ type: "maneuverBonus", maneuver: "derrubar", value: 2 }],
    sourceClasses: ["lutador"],
  },
  {
    id: "lutador-nome-na-arena", name: "Nome na Arena", category: "class",
    description: "Uma vez por cena, ação de movimento + teste de perícia (CD 10): +1 (escala) em perícias baseadas em Carisma ou no próximo ataque até o fim da cena.",
    prerequisites: [{ type: "level", min: 12 }], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-punhos-de-adamante", name: "Punhos de Adamante", category: "class",
    description: "Ataques desarmados ignoram 10 pontos de redução de dano do alvo.",
    prerequisites: [{ type: "level", min: 8 }], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-rasteira", name: "Rasteira", category: "class",
    description: "Ataque desarmado + 2 PM: se acertar, oponente fica caído.",
    prerequisites: [], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-sarado", name: "Sarado", category: "class",
    description: "Soma Força no total de PV e em Fortitude; pode usar Força em vez de Carisma em Diplomacia (contexto físico).",
    prerequisites: [{ type: "attribute", attr: "str", min: 3 }], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-sequencia-destruidora", name: "Sequência Destruidora", category: "class",
    description: "No início do turno, gasta 2 PM e escolhe um número (mín. 2); se acertar essa quantidade de ataques, o último tem dano aumentado em passos igual à quantidade.",
    prerequisites: [{ type: "power", powerId: "lutador-trocacao" }, { type: "level", min: 12 }],
    grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-trincado", name: "Trincado", category: "class",
    description: "Soma Constituição nas rolagens de dano desarmado.",
    prerequisites: [
      { type: "attribute", attr: "con", min: 3 },
      { type: "power", powerId: "lutador-sarado" },
      { type: "level", min: 10 },
    ],
    grants: [{ type: "damageBonus", source: { attr: "con" }, weaponGroup: "unarmed" }], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-trocacao", name: "Trocação", category: "class",
    description: "Ao acertar ataque desarmado, faz outro contra o mesmo alvo pagando PM igual à quantidade de ataques já feitos no turno.",
    prerequisites: [{ type: "level", min: 6 }], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-trocacao-tumultuosa", name: "Trocação Tumultuosa", category: "class",
    description: "Ao usar agredir desarmado, gasta 2 PM para atingir todas as criaturas adjacentes, incluindo aliados.",
    prerequisites: [{ type: "power", powerId: "lutador-trocacao" }, { type: "level", min: 8 }],
    grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-voadora", name: "Voadora", category: "class",
    description: "Numa investida desarmada, gasta 2 PM para +1d6 de dano por cada 3m percorridos, limitado pelo nível.",
    prerequisites: [], grants: [], sourceClasses: ["lutador"],
  },
  // ── Heróis de Arton ──────────────────────────────────────
  // Combinações desarmadas: todas custam PM no ataque e escalam por uma
  // "contagem" que só existe durante a cena — flags por construção.
  {
    id: "lutador-aquecimento", name: "Aquecimento", category: "class",
    description: "No primeiro turno de combate, gaste uma ação completa para aquecer os músculos: soma sua Constituição nos testes de ataque desarmado (limitada pelo nível) e recebe PV temporários iguais a Constituição + nível, até o fim da cena.",
    prerequisites: [],
    activation: "active",
    grants: [
      { type: "attackBonus", source: { attr: "con" }, weaponGroup: "unarmed" },
    ],
    sourceClasses: ["lutador"],
  },
  {
    id: "lutador-caminhar-pelas-paredes", name: "Caminhar pelas Paredes", category: "class",
    description: "Você recebe +10 em testes de Atletismo para saltar e pode se deslocar por paredes e tetos. Se terminar o movimento numa parede, você cai.",
    prerequisites: [{ type: "skill", skillId: "Atletismo" }],
    grants: [
      {
        type: "conditional",
        when: "saltando",
        grants: [{ type: "skillBonus", skill: "Atletismo", value: 10 }],
      },
    ],
    sourceClasses: ["lutador"],
  },
  {
    id: "lutador-caminho-suave", name: "Caminho Suave", category: "class",
    description: "Quando faz um teste de manobra com um ataque desarmado, você pode gastar PM (limitado pela sua Sabedoria): para cada PM gasto, recebe +2 no teste.",
    prerequisites: [{ type: "attribute", attr: "wis", min: 1 }],
    grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-combinacao-boca-do-estomago", name: "Combinação: Boca do Estômago", category: "class",
    description: "Gaste 1 PM para um golpe debilitante: se acertar, recebe bônus na rolagem de dano igual à sua contagem de combinações e o oponente fica enjoado até o fim do seu próximo turno.",
    prerequisites: [], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-combinacao-chute-circular", name: "Combinação: Chute Circular", category: "class",
    description: "Gaste 2 PM para um golpe giratório: se acertar, causa +1d6 por ponto da sua contagem de combinações e pode fazer uma manobra empurrar como ação livre.",
    prerequisites: [
      { type: "powerAnyOf", powerIds: ["lutador-combinacao-boca-do-estomago", "lutador-combinacao-chute-no-joelho", "lutador-combinacao-quebra-guarda", "lutador-combinacao-um-dois"] },
    ],
    grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-combinacao-chute-no-joelho", name: "Combinação: Chute no Joelho", category: "class",
    description: "Gaste 1 PM para um chute baixo cruel: se acertar, até o fim do seu próximo turno o oponente fica lento e sofre penalidade em ataques e dano igual à sua contagem de combinações.",
    prerequisites: [], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-combinacao-esquiva-tecnica", name: "Combinação: Esquiva Técnica", category: "class",
    description: "Uma vez por rodada, ao sofrer um ataque corpo a corpo, gaste 2 PM para um teste de Reflexos oposto à Percepção do atacante, com bônus igual à contagem de combinações. Vencendo, evita o ataque e recebe +5 no próximo ataque desarmado contra ele.",
    prerequisites: [
      { type: "powerAnyOf", powerIds: ["lutador-combinacao-boca-do-estomago", "lutador-combinacao-chute-no-joelho", "lutador-combinacao-quebra-guarda", "lutador-combinacao-um-dois"] },
    ],
    grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-combinacao-quebra-guarda", name: "Combinação: Quebra-guarda", category: "class",
    description: "Gaste 1 PM para um golpe que supera defesas: recebe bônus no ataque igual à contagem de combinações e, se acertar, o oponente não pode reduzir o dano e fica vulnerável.",
    prerequisites: [], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-combinacao-rilhar-os-dentes", name: "Combinação: Rilhar os Dentes", category: "class",
    description: "Quando sofre dano de um ataque corpo a corpo, você pode gastar 1 PM para receber RD igual a 5 + sua Constituição contra esse dano.",
    prerequisites: [], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-combinacao-um-dois", name: "Combinação: Um-Dois", category: "class",
    description: "Gaste 1 PM para atacar de vários lados: você flanqueia sozinho e, se acertar, recebe bônus na Defesa igual à sua contagem de combinações até o fim do seu próximo turno.",
    prerequisites: [{ type: "power", powerId: "lutador-jogo-de-pernas" }],
    grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-corpo-fechado", name: "Corpo Fechado", category: "class",
    description: "Quando faz um teste de resistência, você pode gastar 1 PM para somar sua Constituição no teste.",
    prerequisites: [], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-danca-marcial", name: "Dança Marcial", category: "class",
    description: "Ação de movimento + 2 PM para receber +2 na Defesa, em Acrobacia e em testes de Enganação para fintar. A partir do 6º nível pode gastar +1 PM para aumentar esses bônus em +1.",
    prerequisites: [
      { type: "skill", skillId: "Acrobacia" },
      { type: "skill", skillId: "Atuação" },
    ],
    activation: "active",
    grants: [
      { type: "defense", value: 2 },
      { type: "skillBonus", skill: "Acrobacia", value: 2 },
    ],
    sourceClasses: ["lutador"],
  },
  {
    id: "lutador-gingado-elusivo", name: "Gingado Elusivo", category: "class",
    description: "Sob efeito da Dança Marcial, uma vez por rodada, ao sofrer um efeito hostil, você pode gastar 2 PM para receber +5 na Defesa e em Reflexos contra ele e depois saltar para um espaço adjacente.",
    prerequisites: [
      { type: "power", powerId: "lutador-danca-marcial" },
      { type: "level", min: 7 },
    ],
    grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-invencivel", name: "Invencível", category: "class",
    description: "Quando faz um teste de perícia baseada em Carisma, você pode gastar 2 PM para somar a sua Força no teste. Além disso, ao ser reduzido a 0 ou menos PV, pode gastar 5 PM para recuperar metade dos seus PV máximos.",
    prerequisites: [
      { type: "power", powerId: "lutador-nome-na-arena" },
      { type: "level", min: 17 },
    ],
    grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-jogo-de-pernas", name: "Jogo de Pernas", category: "class",
    description: "Uma vez por rodada, quando faz um ataque corpo a corpo, você pode se mover 1,5m em qualquer direção, antes ou depois do ataque, sem ativar reações.",
    prerequisites: [{ type: "attribute", attr: "dex", min: 1 }],
    grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-mestre-das-combinacoes", name: "Mestre das Combinações", category: "class",
    description: "Sua contagem de combinações aumenta em +2 (em vez de +1) para cada ataque de Combinação diferente com o qual você acertar o oponente.",
    prerequisites: [
      { type: "powerAnyOf", powerIds: ["lutador-combinacao-boca-do-estomago", "lutador-combinacao-chute-no-joelho", "lutador-combinacao-quebra-guarda", "lutador-combinacao-um-dois", "lutador-combinacao-chute-circular"] },
    ],
    grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-rolamento-escapatorio", name: "Rolamento Escapatório", category: "class",
    description: "Quando falha em um teste para evitar uma condição de movimento, você pode gastar 2 PM para rolá-lo novamente usando Acrobacia.",
    prerequisites: [{ type: "skill", skillId: "Acrobacia" }],
    grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-ruas-furiosas", name: "Ruas Furiosas", category: "class",
    description: "Quando destrói um objeto empunhado por um inimigo com a manobra quebrar, você recebe PV temporários iguais a 1d6 × sua Constituição.",
    prerequisites: [], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-sequencia-defensiva", name: "Sequência Defensiva", category: "class",
    description: "Quando acerta um ataque desarmado em uma criatura, você recebe um bônus cumulativo de +2 na Defesa contra essa criatura até o início do seu próximo turno.",
    prerequisites: [], grants: [], sourceClasses: ["lutador"],
  },
  {
    id: "lutador-tecnica-de-sacrificio", name: "Técnica de Sacrifício", category: "class",
    description: "Gaste 1 PM para um movimento de projeção: faça uma manobra agarrar com bônus igual à contagem de combinações. Vencendo, ambos ficam caídos e o oponente sofre dano como se você tivesse acertado um ataque desarmado.",
    prerequisites: [], grants: [], sourceClasses: ["lutador"],
  },
];

// ── Nobre ──────────────────────────────────────────────────
const NOBRE_POWERS: Power[] = [
  {
    id: "nobre-acompanhante", name: "Acompanhante", category: "class",
    description: "Tem um parceiro iniciante à escolha, fora do limite de parceiros; vira veterano no 10º nível, mestre no 18º.",
    prerequisites: [], grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-acostumado-a-perigos", name: "Acostumado a Perigos", category: "class",
    description: "+1 na Defesa e em testes de resistência.",
    prerequisites: [], grants: [
      { type: "defense", value: 1 },
      { type: "skillBonus", skill: "Fortitude", value: 1 },
      { type: "skillBonus", skill: "Reflexos", value: 1 },
      { type: "skillBonus", skill: "Vontade", value: 1 },
    ], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-aliados-leais", name: "Aliados Leais", category: "class",
    description: "Adquire dois parceiros iniciantes humanos de 1º nível, de classes diferentes; escalam com o nível de nobre.",
    prerequisites: [
      { type: "level", min: 8 },
      { type: "power", powerId: "nobre-diletante" },
      { type: "power", powerId: "nobre-lideranca-natural" },
    ],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-comandar", name: "Comandar", category: "class",
    description: "Uma vez por rodada, gasta 2 PM para um aliado em alcance curto fazer uma ação de movimento como ação livre.",
    prerequisites: [{ type: "skill", skillId: "Guerra" }], grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-controle-de-grupo", name: "Controle de Grupo", category: "class",
    description: "Ao usar habilidade de nobre que afete aliados, gasta +2 PM para aumentar alcance em um passo e alvos em +2.",
    prerequisites: [{ type: "attribute", attr: "cha", min: 2 }], grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-digno-de-confianca", name: "Digno de Confiança", category: "class",
    description: "Aliados que puderem vê-lo recebem +2 em testes de resistência contra efeitos mentais.",
    prerequisites: [{ type: "attribute", attr: "cha", min: 1 }], grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-diletante", name: "Diletante", category: "class",
    description: "Adiciona um uso adicional de Riqueza por aventura. Repetível até 3x.",
    prerequisites: [], grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-imponente", name: "Imponente", category: "class",
    description: "Pode usar Carisma em vez de Força para manobra de derrubar e Intimidação.",
    prerequisites: [{ type: "skill", skillId: "Intimidação" }],
    grants: [{ type: "maneuverBonus", maneuver: "derrubar", value: 0 }], sourceClasses: ["nobre"],
    // ponytail: maneuverBonus aqui só marca a manobra; a troca For→Car em si não tem Grant (attributeSwap só cobre skill/pv).
  },
  {
    id: "nobre-inspiracao-nobre", name: "Inspiração", category: "class",
    description: "Uma vez por cena, ação completa + 3 PM: discurso inspirador cura 2d6 PV de todos os aliados em alcance curto.",
    prerequisites: [{ type: "attribute", attr: "cha", min: 1 }, { type: "level", min: 8 }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-lider-de-tropas", name: "Líder de Tropas", category: "class",
    description: "Uma vez por rodada, quando aliado em alcance curto testa ataque, gasta 2 PM para dar bônus igual ao Carisma (antes de rolar).",
    prerequisites: [{ type: "attribute", attr: "cha", min: 2 }], grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-lideranca-inspiradora", name: "Liderança Inspiradora", category: "class",
    description: "+2 no limite de parceiros que pode ter.",
    prerequisites: [{ type: "attribute", attr: "cha", min: 3 }], grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-lideranca-natural", name: "Liderança Natural", category: "class",
    description: "Quando aliado em alcance curto testa perícia, gasta 2 PM para ele rolar novamente (antes de rolar o dado).",
    prerequisites: [{ type: "level", min: 6 }], grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-melhor-ataque", name: "Melhor Ataque", category: "class",
    description: "No início do turno, escolhe um aliado em alcance curto: até o próximo turno, recebe bônus em dano igual ao Carisma.",
    prerequisites: [{ type: "power", powerId: "nobre-melhor-defesa" }, { type: "level", min: 10 }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-melhor-defesa", name: "Melhor Defesa", category: "class",
    description: "No início do turno, escolhe um aliado em alcance curto: até o próximo turno, recebe bônus na Defesa igual ao Carisma.",
    prerequisites: [{ type: "level", min: 6 }], grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-perito-em-magias", name: "Perito em Magias", category: "class",
    description: "Ao usar item mágico de magia, gasta 2 PM para +2 na CD da magia ou +2d6 no limite de dano.",
    prerequisites: [{ type: "attribute", attr: "int", min: 1 }], grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-persistente", name: "Persistente", category: "class",
    description: "Ao testar perícia, gasta 2 PM para rolar novamente, ficando com o melhor resultado.",
    prerequisites: [{ type: "level", min: 8 }], grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-sangue-azul", name: "Sangue Azul", category: "class",
    description: "Influência política: audiência facilitada com pessoas importantes, leniência da guarda.",
    prerequisites: [], grants: [], sourceClasses: ["nobre"],
  },

  // ── Heróis de Arton, cap. 02 ─────────────────────────────
  // O app ainda não tem as habilidades de nobre Título, Estratégista, Jogo da
  // Corte, Gritar Ordens e Palavras Afiadas (a classe só declara as de 1º
  // nível). Os pré-requisitos que apontariam para elas ficam de fora, com o
  // ponytail no poder: um requisito impossível deixaria o poder inescolhível
  // para sempre — pior do que um requisito a menos. O requisito de NÍVEL, que
  // é o que de fato limita o acesso, continua valendo.
  {
    id: "nobre-agente-de-elite", name: "Agente de Elite", category: "class",
    description: "Recebe um agente especial: um parceiro veterano a sua escolha ou um poder de outra classe cujos pré-requisitos cumpra (nível de nobre −4 para essa classe). Pode trocar o agente no início de cada aventura.",
    // ponytail: pré-requisito Título ausente do catálogo (ver nota acima);
    // e o benefício é parceiro/poder trocável por aventura — sem grant.
    prerequisites: [{ type: "level", min: 11 }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-comandante-de-campo", name: "Comandante de Campo", category: "class",
    description: "Seus capangas recebem +2 nas rolagens de dano e um bônus na Defesa igual ao seu Carisma. Além disso, quando contrata ou recebe capangas, recebe um capanga adicional do mesmo tipo.",
    // ponytail: os bônus são dos CAPANGAS, não do nobre — a ficha não modela
    // as fichas deles.
    prerequisites: [{ type: "level", min: 5 }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-comitiva", name: "Comitiva", category: "class",
    description: "Seu limite de parceiros aumenta em +1. A partir do 11º nível, esse limite aumenta em +1 adicional.",
    // ponytail: limite de parceiros não é um número que a ficha calcule.
    prerequisites: [{ type: "level", min: 5 }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-discurso-de-batalha", name: "Discurso de Batalha", category: "class",
    description: "Em seu primeiro turno de combate, gasta uma ação completa e testa Diplomacia ou Intimidação: para cada 10 pontos do resultado, você e aliados em alcance curto recebem 2 PM temporários até o fim da cena.",
    prerequisites: [], grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-fofocas-da-corte", name: "Fofocas da Corte", category: "class",
    description: "Ao chegar em um ambiente social, gasta 1 hora para se inteirar das novidades: recebe uma informação útil e 4d6 dados de auxílio, gastáveis um a um como bônus em testes de perícia de Carisma nesse ambiente.",
    prerequisites: [
      { type: "skill", skillId: "Intuição" },
      { type: "skill", skillId: "Investigação" },
    ],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-guarda-pessoal", name: "Guarda Pessoal", category: "class",
    description: "Recebe um pelotão de infantaria veterano como guarda-costas; no 11º nível ele se torna um parceiro mestre. Se o perder, pode arregimentar outro após uma semana.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-hedonismo-aristocratico", name: "Hedonismo Aristocrático", category: "class",
    description: "Uma vez por dia, gasta 1 hora e T$ 100, T$ 500 ou T$ 2.000 em luxos para receber 4, 5 ou 6 PM temporários por patamar, que duram até o fim do dia.",
    prerequisites: [], grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-instigar-violencia", name: "Instigar Violência", category: "class",
    description: "Uma vez por rodada por aliado, quando um aliado em alcance curto acerta um crítico, gasta 3 PM para que ele faça mais um ataque contra o mesmo inimigo.",
    prerequisites: [
      { type: "skill", skillId: "Guerra" },
      { type: "level", min: 11 },
    ],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-insuflar-investida", name: "Insuflar Investida", category: "class",
    description: "Quando faz uma investida, gasta 1 PM por aliado a sua escolha em alcance curto: a próxima investida de cada um deles até o início do seu próximo turno causa +2d8 pontos de dano.",
    // ponytail: pré-requisito Estratégista ausente do catálogo (ver nota acima).
    prerequisites: [], grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-legado-magico", name: "Legado Mágico", category: "class",
    description: "Recebe um item mágico menor a sua escolha, trocável no início de cada aventura. A partir do 14º nível pode escolher um item mágico médio e, do 17º, um maior.",
    // ponytail: item mágico trocável por aventura — o inventário é do jogador,
    // e um `itemChoice` fixaria a escolha para sempre.
    prerequisites: [{ type: "level", min: 11 }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-lider-energico", name: "Líder Enérgico", category: "class",
    description: "Você soma seu Carisma em Iniciativa. Além disso, se for o primeiro na iniciativa, em seu primeiro turno pode usar uma habilidade de nobre de execução movimento ou padrão como ação livre.",
    prerequisites: [{ type: "skill", skillId: "Iniciativa" }],
    grants: [
      { type: "skillBonus", skill: "Iniciativa", value: { attr: "cha" } },
      // ponytail: a economia de ação no primeiro turno não tem grant type.
    ],
    sourceClasses: ["nobre"],
  },
  {
    id: "nobre-lider-impiedoso", name: "Líder Impiedoso", category: "class",
    description: "Sempre que um aliado sob efeito da sua habilidade Gritar Ordens acerta um crítico ou reduz um inimigo a 0 PV ou menos, você recupera 1 PM.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-linhagem-distinta", name: "Linhagem Distinta", category: "class",
    description: "Quando usa Orgulho, o custo diminui em –1 PM. Além disso, uma vez por cena, pode gastar +5 PM ao usá-lo: o bônus dobra e você rola dois dados no teste de perícia afetado, usando o melhor.",
    prerequisites: [{ type: "level", min: 17 }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-ordens-agressivas", name: "Ordens Agressivas", category: "class",
    description: "Quando usa Gritar Ordens, a habilidade também soma seu bônus na primeira rolagem de dano dos aliados até o início do seu próximo turno.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-ordens-encorajadoras", name: "Ordens Encorajadoras", category: "class",
    description: "Quando usa Gritar Ordens, a habilidade também fornece 10 PV temporários cumulativos, que desaparecem no fim da cena.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-palavras-de-efeito", name: "Palavras de Efeito", category: "class",
    description: "Você soma seu Carisma no dano da habilidade Palavras Afiadas e a ação necessária para usá-la diminui em um passo (de completa para padrão, de padrão para movimento).",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-palavras-ressonantes", name: "Palavras Ressonantes", category: "class",
    description: "Quando usa Palavras Afiadas, sempre que rolar o resultado máximo ou um ponto abaixo do máximo em um dado da habilidade, role um dado extra.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-protocolo-impecavel", name: "Protocolo Impecável", category: "class",
    description: "Ao chegar em um ambiente social, gasta 2 PM e testa Nobreza (CD 20): se passar, melhora em uma categoria a atitude de todas as criaturas em relação a você; passando por 10 ou mais, ganha possibilidades de interação que normalmente não teria.",
    // ponytail: pré-requisito Jogo da Corte ausente do catálogo (ver nota acima).
    prerequisites: [{ type: "skill", skillId: "Nobreza" }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-senescal", name: "Senescal", category: "class",
    description: "Recebe +1 por patamar em testes de perícia para resolver ações de base, domínio ou negócio e, uma vez por turno dessas estruturas, pode executar uma ação de estrutura adicional.",
    // ponytail: o bônus vale só em testes das REGRAS DE ESTRUTURA (base,
    // domínio, negócio), que não são perícias da ficha — não há perícia nem
    // condição situacional para escopar. Flag.
    prerequisites: [{ type: "level", min: 5 }],
    grants: [], sourceClasses: ["nobre"],
  },
  {
    id: "nobre-voz-limpida", name: "Voz Límpida", category: "class",
    description: "Quando usa uma habilidade de nobre que afete um ou mais aliados, o custo dessa habilidade diminui em –1 PM (isso não reduz efeitos baseados no custo em PM pago).",
    prerequisites: [], grants: [], sourceClasses: ["nobre"],
  },
];

// ── Paladino ───────────────────────────────────────────────
const PALADINO_POWERS: Power[] = [
  {
    id: "paladino-arma-sagrada", name: "Arma Sagrada", category: "class",
    description: "Ao usar Golpe Divino com a arma preferida da divindade, o dado de dano de Golpe Divino aumenta para d12.",
    // ponytail: o pré-requisito real exclui Lena e Marah — Prerequisite.devotion
    // só suporta lista positiva. Na prática o EFEITO já é inofensivo para elas:
    // nenhuma tem arma preferida, então DEITY_WEAPON resolve para lista vazia e
    // o upgrade nunca casa com arma nenhuma.
    prerequisites: [{ type: "devotion" }],
    grants: [
      { type: "damageDiceUpgrade", abilityId: "golpe-divino", die: "d12", weaponNames: [DEITY_WEAPON] },
    ],
    sourceClasses: ["paladino"],
  },
  {
    id: "paladino-aura-antimagia", name: "Aura Antimagia", category: "class",
    description: "Com a aura ativa, você e aliados dentro dela podem rolar novamente teste de resistência contra magia recém realizado.",
    prerequisites: [{ type: "level", min: 14 }], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-aura-ardente", name: "Aura Ardente", category: "class",
    description: "Com a aura ativa, no início de cada turno, espíritos/mortos-vivos escolhidos sofrem dano de luz igual a 5 + Carisma.",
    prerequisites: [{ type: "level", min: 10 }], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-aura-de-cura", name: "Aura de Cura", category: "class",
    description: "Com a aura ativa, no início do turno, você e aliados escolhidos dentro dela curam 5 + Carisma PV.",
    prerequisites: [{ type: "level", min: 6 }], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-aura-de-invencibilidade", name: "Aura de Invencibilidade", category: "class",
    description: "Com a aura ativa, você e aliados dentro dela ignoram o primeiro dano sofrido na cena.",
    prerequisites: [{ type: "level", min: 18 }], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-aura-poderosa", name: "Aura Poderosa", category: "class",
    description: "O alcance da aura sagrada aumenta para médio.",
    prerequisites: [{ type: "level", min: 6 }], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-fulgor-divino", name: "Fulgor Divino", category: "class",
    description: "Ao usar Golpe Divino, todos os inimigos em alcance curto ficam ofuscados até o próximo turno.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-julgamento-arrependimento", name: "Julgamento Divino: Arrependimento", category: "class",
    description: "2 PM: marca inimigo em alcance curto; se ele acertar você/aliado, testa Vontade (CD Car) ou fica atordoado no próximo turno. Uma vez por cena por alvo.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-julgamento-autoridade", name: "Julgamento Divino: Autoridade", category: "class",
    description: "1 PM: Diplomacia oposta por Vontade para comandar um comando simples em criatura de alcance curto.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-julgamento-coragem", name: "Julgamento Divino: Coragem", category: "class",
    description: "2 PM: criatura em alcance curto (ou você) fica imune a medo e +2 em ataque contra o maior ND da cena.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-julgamento-iluminacao", name: "Julgamento Divino: Iluminação", category: "class",
    description: "Marca inimigo em alcance curto; ao acertar corpo a corpo nele, recebe 2 PM temporários. Uma vez por cena.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-julgamento-justica", name: "Julgamento Divino: Justiça", category: "class",
    description: "2 PM: marca inimigo; se ele causar dano em você/aliado, testa Vontade (CD Car) ou sofre dano de luz igual à metade do dano causado.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-julgamento-libertacao", name: "Julgamento Divino: Libertação", category: "class",
    description: "5 PM: cancela uma condição negativa qualquer afetando criatura em alcance curto.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-julgamento-salvacao", name: "Julgamento Divino: Salvação", category: "class",
    description: "2 PM: marca inimigo; ao acertar corpo a corpo nele até o fim da cena, recupera 5 PV.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-julgamento-vindicacao", name: "Julgamento Divino: Vindicação", category: "class",
    description: "2 PM: marca um inimigo que causou dano; +1 ataque e +1d8 dano contra ele, mas –5 em ataque contra outros alvos.",
    activation: "active",
    // O –5 contra OUTROS alvos não entra: depende de quem é o alvo, e a
    // rolagem não sabe. Ligar o toggle é declarar que se ataca o marcado.
    prerequisites: [],
    grants: [
      { type: "attackBonus", source: { flat: 1 } },
      { type: "damageDice", byLevel: [{ min: 1, dice: "1d8" }] },
    ],
    sourceClasses: ["paladino"],
  },
  {
    id: "paladino-julgamento-zelo", name: "Julgamento Divino: Zelo", category: "class",
    description: "1 PM: marca alvo em alcance longo; ao se mover em direção a ele, move-se com o dobro do deslocamento.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-orar", name: "Orar", category: "class",
    description: "Aprende e pode lançar uma magia divina de 1º círculo à escolha (atributo-chave Sabedoria). Repetível.",
    prerequisites: [],
    grants: [
      {
        type: "choice",
        choiceId: "paladino-orar:magia",
        pick: 1,
        label: "Uma magia divina de 1º círculo",
        options: [],
        query: { entity: "spell", circle: 1, tradition: "divina", castingAttr: "wis", divine: true },
      },
    ],
    sourceClasses: ["paladino"],
  },
  {
    id: "paladino-virtude-caridade", name: "Virtude Paladinesca: Caridade", category: "class",
    description: "O custo de habilidades de paladino com aliado como alvo é reduzido em –1 PM.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-virtude-castidade", name: "Virtude Paladinesca: Castidade", category: "class",
    description: "Torna-se imune a efeitos de encantamento; +5 em Intuição para perceber blefes.",
    prerequisites: [], grants: [{ type: "skillBonus", skill: "Intuição", value: 5 }], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-virtude-compaixao", name: "Virtude Paladinesca: Compaixão", category: "class",
    description: "Cura pelas Mãos passa a alcance curto e cura 2d6+1 por PM (em vez de 1d8+1).",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-virtude-humildade", name: "Virtude Paladinesca: Humildade", category: "class",
    description: "Na 1ª rodada de combate, ação completa para rezar: recebe PM temporários iguais ao Carisma.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-virtude-temperanca", name: "Virtude Paladinesca: Temperança", category: "class",
    description: "Ao ingerir alimento/item alquímico/poção, consome apenas metade, rendendo duas doses.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  // ── Heróis de Arton ──────────────────────────────────────
  {
    id: "paladino-arma-juramentada", name: "Arma Juramentada", category: "class",
    description: "Empunhando a arma preferida de sua divindade, ela é considerada mágica em suas mãos e recebe os benefícios de uma melhoria a sua escolha, que não conta no limite da arma.",
    prerequisites: [{ type: "devotion" }],
    grants: [], sourceClasses: ["paladino"],
    // ponytail: "é mágica e ganha uma melhoria" não tem grant — melhorias de
    // item vivem no inventário, não no contrato de grants.
  },
  {
    id: "paladino-arma-sacramentada", name: "Arma Sacramentada", category: "class",
    description: "Sua arma juramentada também recebe os benefícios de um encanto a sua escolha, que não conta no limite da arma.",
    prerequisites: [
      { type: "power", powerId: "paladino-arma-juramentada" },
      { type: "level", min: 11 },
    ],
    grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-aura-vingadora", name: "Aura Vingadora", category: "class",
    description: "Enquanto sua aura estiver ativa, você e cada aliado dentro dela recebem +1d6 de luz em uma rolagem de dano corpo a corpo uma vez por rodada.",
    prerequisites: [{ type: "level", min: 8 }],
    activation: "active",
    grants: [{ type: "damageDice", byLevel: [{ min: 1, dice: "1d6" }], weaponGroup: "melee" }],
    sourceClasses: ["paladino"],
  },
  {
    id: "paladino-bloqueio-divino", name: "Bloqueio Divino", category: "class",
    description: "Quando sofre um ataque, se estiver empunhando um escudo, você pode gastar 2 PM para receber +5 na Defesa contra esse ataque.",
    prerequisites: [{ type: "proficiency", proficiencyId: "shields" }],
    activation: "active",
    grants: [
      { type: "conditional", when: "empunhando-escudo", grants: [{ type: "defense", value: 5 }] },
    ],
    sourceClasses: ["paladino"],
  },
  {
    id: "paladino-conviccao-heroica", name: "Convicção Heroica", category: "class",
    description: "Uma vez por cena, quando seus pontos de vida forem reduzidos a 0 ou menos, você pode gastar 5 PM para curar 50 PV.",
    prerequisites: [{ type: "level", min: 11 }],
    grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-escudo-fraterno", name: "Escudo Fraterno", category: "class",
    description: "Se você estiver empunhando um escudo, sua Égide Sagrada afeta aliados até 9m (em vez de apenas adjacentes).",
    prerequisites: [],
    grants: [], sourceClasses: ["paladino"],
    // ponytail: o livro exige Égide Sagrada, ausente do catálogo.
  },
  {
    id: "paladino-escudo-sagrado", name: "Escudo Sagrado", category: "class",
    description: "Empunhando um escudo, gaste uma ação de movimento e 1 PM para criar uma barreira sagrada com duração sustentada: você recebe redução de dano igual ao seu Carisma.",
    prerequisites: [
      { type: "power", powerId: "paladino-bloqueio-divino" },
      { type: "level", min: 7 },
    ],
    grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-expurgo-sagrado", name: "Expurgo Sagrado", category: "class",
    description: "Quando você usa Golpe Divino contra um abissal ou um morto-vivo, seu custo diminui em –1 PM e o bônus de dano da habilidade aumenta em mais um dado.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-fulgor-ardente", name: "Fulgor Ardente", category: "class",
    description: "Quando usa Golpe Divino, pode gastar +1 PM: se acertar, todos os inimigos a até 6m do alvo sofrem dano de luz igual ao dano extra causado pela habilidade.",
    prerequisites: [{ type: "power", powerId: "paladino-fulgor-divino" }],
    grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-hoste-celestial", name: "Hoste Celestial", category: "class",
    description: "Ação padrão + 10 PM para convocar guerreiros espirituais incorpóreos com 100 pontos de luz. Eles absorvem dano que você sofreria e, por 2 PM, atacam uma criatura em alcance curto (4d8 + Carisma de dano de luz).",
    prerequisites: [
      { type: "skill", skillId: "Religião" },
      { type: "power", powerId: "paladino-orar" },
      { type: "level", min: 17 },
    ],
    grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-investida-sagrada", name: "Investida Sagrada", category: "class",
    description: "Quando faz uma investida montada, pode pagar 1 PM para receber deslocamento de voo igual ao seu deslocamento base até o fim do turno e causar +1d8 pontos de dano.",
    prerequisites: [{ type: "level", min: 10 }],
    activation: "active",
    grants: [
      { type: "damageDice", byLevel: [{ min: 1, dice: "1d8" }] },
      // ponytail: deslocamento de voo e o livro exige Montaria Sagrada,
      // ausente do catálogo — sem grant type para isso ainda.
      { type: "ability", abilityId: "paladino-investida-sagrada" },
    ],
    sourceClasses: ["paladino"],
  },
  {
    id: "paladino-julgamento-desafio", name: "Julgamento Divino: Desafio", category: "class",
    description: "Gaste 2 PM para marcar um inimigo em alcance curto: sempre que ele atacar um aliado seu, recebe penalidade cumulativa de –1 em testes de ataque (limitada pelo seu Carisma).",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-julgamento-protecao", name: "Julgamento Divino: Proteção", category: "class",
    description: "Você pode gastar 2 PM para conceder 10 PV temporários e +2 na Defesa para uma criatura em alcance curto.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-julgamento-redencao", name: "Julgamento Divino: Redenção", category: "class",
    description: "Você é capaz de criar um vínculo espiritual com um aliado: pode lançar Escudo da Fé, mas apenas com o aprimoramento que divide o dano entre o alvo e você.",
    prerequisites: [],
    grants: [{ type: "spell", spellId: "escudo-da-fe", divine: true, castingAttr: "cha" }],
    sourceClasses: ["paladino"],
  },
  {
    id: "paladino-julgamento-retribuicao", name: "Julgamento Divino: Retribuição", category: "class",
    description: "Marque um inimigo em alcance curto: na próxima vez que ele causar dano em você, pode gastar 2 PM para fazer um ataque corpo a corpo contra ele.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-luz-purificadora", name: "Luz Purificadora", category: "class",
    description: "Quando usa Golpe Divino, você pode gastar +1 PM para converter todo o dano causado para luz e ignorar 10 pontos de redução de dano do alvo.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-manto-de-batalha", name: "Manto de Batalha", category: "class",
    description: "Você aprende e pode lançar Vestimenta da Fé, e pode usar seus aprimoramentos como se tivesse acesso aos mesmos círculos de magia que um clérigo de seu nível.",
    prerequisites: [{ type: "level", min: 5 }],
    grants: [{ type: "spell", spellId: "vestimenta-da-fe", divine: true, castingAttr: "cha" }],
    sourceClasses: ["paladino"],
  },
  {
    id: "paladino-do-reino", name: "Paladino do Reino", category: "class",
    description: "Você recebe um poder de cavaleiro cujos pré-requisitos cumpra, usando seu nível como nível de cavaleiro.",
    prerequisites: [{ type: "skill", skillId: "Nobreza" }],
    grants: [
      {
        type: "choice",
        choiceId: "paladino-do-reino:poder",
        pick: 1,
        label: "Um poder de cavaleiro",
        options: [],
        query: { entity: "power", category: ["class"], sourceClasses: ["cavaleiro"] },
      },
    ],
    sourceClasses: ["paladino"],
  },
  {
    id: "paladino-rajada-divina", name: "Rajada Divina", category: "class",
    description: "Quando faz um Golpe Divino com Luz Purificadora, você pode gastar +1 PM para aumentar o alcance desse ataque para curto (ele ainda conta como ataque corpo a corpo).",
    prerequisites: [{ type: "power", powerId: "paladino-luz-purificadora" }],
    grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-sacrificio", name: "Sacrifício", category: "class",
    description: "Uma vez por rodada, quando faz um ataque corpo a corpo, você pode sacrificar 5 PV por patamar para aumentar o dano desse ataque em +1d10 por patamar.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-sentenca-dobrada", name: "Sentença Dobrada", category: "class",
    description: "Quando profere um julgamento, você pode gastar +1 PM para proferir um segundo julgamento com a mesma ação, pagando o custo de ambos.",
    prerequisites: [], grants: [], sourceClasses: ["paladino"],
  },
  {
    id: "paladino-virtude-paciencia", name: "Virtude Paladinesca: Paciência", category: "class",
    description: "Em combate, você pode ficar uma rodada inteira em meditação, sem fazer ações (exceto reações), para receber +2 em testes de perícia e na Defesa até o fim da cena.",
    prerequisites: [],
    activation: "active",
    grants: [
      { type: "skillBonus", skill: ALL_SKILLS, value: 2 },
      { type: "defense", value: 2 },
    ],
    sourceClasses: ["paladino"],
  },
];

// Poderes que o livro permite escolher mais de uma vez. Centralizado aqui em
// vez de `repeatable: true` espalhado em 14 entradas — normalizado no load.
const REPEATABLE_IDS = new Set<string>([
  "classe-aumento-de-atributo",
  "arcanista-conhecimento-magico",
  "arcanista-poder-magico",
  "bardo-aumentar-repertorio",
  "cacador-inimigo-de",
  "clerigo-conhecimento-magico",
  "druida-companheiro-animal",
  "druida-segredos-da-natureza",
  "guerreiro-especializacao-em-arma",
  "guerreiro-golpe-pessoal",
  "inventor-conhecimento-de-formulas",
  "ladino-truque-magico",
  "nobre-diletante",
  "paladino-orar",
]);

export const CLASS_POWERS: Power[] = [
  ...SHARED,
  ...ARCANISTA_POWERS,
  ...BARBARO_POWERS,
  ...BARDO_POWERS,
  ...BUCANEIRO_POWERS,
  ...CACADOR_POWERS,
  ...CAVALEIRO_POWERS_FILTERED,
  ...CLERIGO_POWERS,
  ...DRUIDA_POWERS,
  ...GUERREIRO_POWERS,
  ...INVENTOR_POWERS,
  ...LADINO_POWERS,
  ...LUTADOR_POWERS,
  ...NOBRE_POWERS,
  ...PALADINO_POWERS,
].map((p) => (REPEATABLE_IDS.has(p.id) ? { ...p, repeatable: true } : p));
