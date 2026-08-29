// ============================================================
// PODERES DE RAÇA — Heróis de Arton, cap. 02
// ============================================================
// "Poderes de raça são um novo grupo de poderes gerais. São caracterizados por
// possuírem como pré-requisito pertencer a uma raça específica. Exceto por
// isso, funcionam como quaisquer outros poderes gerais."
//
// Por isso a categoria própria (`race`): ela entra em GENERAL_POWER_CATEGORIES
// junto de combate/destino/magia/tormenta, mas ganha badge separada no picker.
// O gating é o Prerequisite `race`, que casa por slug — e um slug de raça-mãe
// cobre as sublinhagens ("suraggel" vale para aggelus e sulfure).
//
// Raças citadas pelo livro que o app ainda não tem (Centauro, Gnoll, Harpia,
// Hobgoblin, Kaijin, Kallyanach, Kobold, Moreau, Nagah, Naidora, Ogro, Orc,
// Pteros) ficam listadas assim mesmo: o pré-requisito simplesmente não é
// cumprido por ninguém hoje, e passa a valer sozinho quando a raça existir.
//
// Mesma convenção do resto do catálogo: efeito passivo e numérico vira Grant
// de verdade; mecânica ativa (gasta PM/ação) fica como flag `ability` com um
// comentário `ponytail:` explicando o teto.

import type { Power } from "../../../types/powers";

// Atalho: todo poder daqui é `category: "race"` e tem o pré-requisito de raça.
function racePower(
  id: string,
  name: string,
  races: string[],
  description: string,
  grants: Power["grants"] = [],
  extra: Partial<Power> = {}
): Power {
  // `extra` espalhado primeiro, e não campo a campo: a versão anterior
  // repassava só `repeatable` e `activation`, então qualquer outro campo de
  // Power passado aqui era DESCARTADO em silêncio — foi o que aconteceu com
  // `pmCost`, que sumiu sem erro nem aviso. Os campos calculados abaixo
  // continuam vencendo o que vier em `extra`.
  return {
    ...extra,
    id,
    name,
    category: "race",
    description,
    prerequisites: [{ type: "race", races }, ...(extra.prerequisites ?? [])],
    grants,
  };
}

const ESPADAS = [
  "Espada Curta", "Espada Longa", "Espada Bastarda", "Espada Larga", "Espada de Execução",
  "Espada Canora", "Espada-Gadanho", "Cimitarra", "Florete", "Katana", "Montante", "Rapieira",
];
const ARCOS = ["Arco Curto", "Arco Longo", "Arco Montado", "Arco de Guerra"];

export const RACE_POWERS: Power[] = [
  // ─── Qareen ────────────────────────────────────────────────
  racePower(
    "raca-ajudante-nato", "Ajudante Nato", ["qareen"],
    "Quando você passa em um teste para ajudar, o bônus fornecido aumenta em +1. Além disso, se estiver flanqueando um inimigo, o bônus que seus aliados recebem por flanquear aumenta em +1 (para um total de +3)."
    // ponytail: os dois bônus são para OUTRO personagem (a ação ajudar e o
    // flanqueamento aliado) — a ficha não modela bônus concedido a terceiros.
  ),
  racePower(
    "raca-amo", "Amo", ["qareen"],
    "Escolha um personagem como seu amo. Quando usa Desejos a pedido dele, o custo da magia diminui em –2 PM (em vez de –1). Contudo, sempre que seu amo estiver em perigo ou sob efeito de uma condição, você sofre –2 em testes de perícias."
    // ponytail: desconto ligado a um alvo narrativo + penalidade situacional
    // que depende do estado de OUTRO personagem.
  ),
  racePower(
    "raca-familiar-elemental", "Familiar de Elemento", ["qareen"],
    "Seu familiar se transforma em uma criatura elemental. Ele se torna imune a dano do seu elemento e, sempre que você lança uma magia que gere um efeito desse elemento, recebe +1 PM para gastar em aprimoramentos.",
    [],
    { prerequisites: [{ type: "power", powerId: "arcanista-familiar" }] }
  ),
  racePower(
    "raca-familiar-de-luz", "Familiar de Luz", ["qareen", "suraggel aggelus"],
    "Seu familiar se transforma em uma criatura celestial. Além dos benefícios normais, torna-se imune a dano de luz e, sempre que você lança uma magia que gere um efeito de luz, recebe +1 PM para gastar em aprimoramentos.",
    [],
    { prerequisites: [{ type: "power", powerId: "arcanista-familiar" }] }
  ),
  racePower(
    "raca-familiar-de-trevas", "Familiar de Trevas", ["qareen", "suraggel sulfure"],
    "Seu familiar se transforma em uma criatura abissal. Além dos benefícios normais, torna-se imune a dano de trevas e, sempre que você lança uma magia que gere um efeito de trevas, recebe +1 PM para gastar em aprimoramentos.",
    [],
    { prerequisites: [{ type: "power", powerId: "arcanista-familiar" }] }
  ),
  racePower(
    "raca-grande-marca-de-wynna", "Grande Marca de Wynna", ["qareen"],
    "Sua tatuagem mística é especialmente grande e contém ainda mais poder mágico. Você pode lançar uma magia de 1º círculo a sua escolha (atributo-chave Carisma), além daquela fornecida pela Tatuagem Mística.",
    [
      {
        type: "choice",
        choiceId: "raca-grande-marca-de-wynna:magia",
        pick: 1,
        label: "Uma magia de 1º círculo (chave Carisma)",
        options: [],
        query: { entity: "spell", circle: 1, castingAttr: "cha" },
      },
    ]
  ),

  // ─── Elfo / Eiradaan / Meio-Elfo / Naidora ─────────────────
  racePower(
    "raca-arquearia-elfica", "Arquearia Élfica", ["elfo"],
    "Para você, todos os arcos são armas simples. Além disso, você recebe +2 nas rolagens de dano com arcos.",
    [
      { type: "weaponCategory", weapons: ARCOS, treatAs: "simples" },
      { type: "damageBonus", source: { flat: 2 }, weaponNames: ARCOS },
    ]
  ),
  racePower(
    "raca-esgrima-elfica", "Esgrima Élfica", ["elfo"],
    "Sua raça mescla arte e guerra como nenhuma outra. Você recebe +1 em testes de ataque com espadas e, para você, todas as espadas são consideradas armas ágeis.",
    [{ type: "attackBonus", source: { flat: 1 }, weaponNames: ESPADAS }]
    // ponytail: "todas as espadas são ágeis" mudaria o atributo do ataque —
    // não há grant que reclassifique a agilidade de uma arma.
  ),
  racePower(
    "raca-estirpe-arcana", "Estirpe Arcana", ["elfo", "eiradaan", "nagah"],
    "Você recebe +2 pontos de mana por patamar e +2 em Misticismo.",
    [
      { type: "pm", perPatamar: 2 },
      { type: "skillBonus", skill: "Misticismo", value: 2 },
    ]
  ),
  racePower(
    "raca-heranca-erudita", "Herança Erudita", ["elfo", "eiradaan", "kallyanach"],
    "Seu sangue carrega conhecimento ancestral. Escolha uma perícia originalmente baseada em Inteligência. Você soma seu Carisma nessa perícia.",
    [
      {
        type: "choice",
        choiceId: "raca-heranca-erudita:pericia",
        pick: 1,
        label: "Uma perícia de Inteligência (soma Carisma)",
        options: [
          "Conhecimento", "Guerra", "Investigação", "Misticismo", "Nobreza", "Ofício", "Religião",
        ].map((skill) => ({ type: "skillBonus" as const, skill, value: { attr: "cha" as const } })),
      },
    ]
  ),
  racePower(
    "raca-meditacao-mistica", "Meditação Mística", ["elfo", "eiradaan"],
    "Uma vez por dia, você pode entrar em transe místico por 1d4 minutos. Enquanto medita, fica fascinado; se concluir, recupera pontos de mana iguais ao seu nível.",
    []
    // ponytail: recuperação de recurso por descanso — o app não modela ciclo
    // de PM por dia/cena.
  ),
  racePower(
    "raca-vigilancia-elfica", "Vigilância Élfica", ["elfo", "meio-elfo", "naidora"],
    "Em seu primeiro turno de cada combate, você recebe uma ação de movimento adicional.",
    []
    // ponytail: economia de ações em combate não existe no motor.
  ),

  // ─── Anão / Hobgoblin ──────────────────────────────────────
  racePower(
    "raca-arma-amada", "Arma Amada", ["anao", "hobgoblin"],
    "Escolha uma arma. Com essa arma, você recebe +2 em rolagens de dano e +5 em testes de manobra para resistir a desarmar e quebrar.",
    [
      {
        type: "itemChoice",
        choiceId: "raca-arma-amada:arma",
        filter: { itemCategory: ["weapon"] },
        quantity: 1,
        label: "A arma amada (+2 no dano)",
      },
    ],
    { repeatable: true }
    // ponytail: o +2 fica preso à arma escolhida; como o itemChoice devolve um
    // ITEM (e não um bônus escopado), o dano ainda não é aplicado sozinho —
    // ver a mesma limitação em Foco em Arma.
  ),
  racePower(
    "raca-conforto-do-aco", "Conforto do Aço", ["anao"],
    "Seu povo veste metal como se fosse algodão. Você não sofre penalidade de armadura por usar armaduras (mas ainda sofre por escudos). Além disso, se estiver usando armadura pesada, recebe +2 na Defesa.",
    [
      { type: "conditional", when: "armadura-pesada", grants: [{ type: "defense", value: 2 }] },
    ]
    // ponytail: "ignorar a penalidade de armadura" pede um grant de anulação
    // de penalidade que o contrato não tem (só o deslocamento do Anão tem).
  ),
  racePower(
    "raca-coracao-de-pedra", "Coração de Pedra", ["anao", "medusa"],
    "Você recebe +1 PV por nível e imunidade a petrificação.",
    [{ type: "pv", base: 1, perLevel: 1 }]
    // ponytail: imunidade a condição não tem grant (nenhuma condição é
    // rastreada na ficha ainda).
  ),
  racePower(
    "raca-duro-como-aco", "Duro Como Aço", ["anao"],
    "Se estiver usando armadura pesada, você pode somar sua Constituição na Defesa. Se fizer isso, não pode somar sua Destreza.",
    [],
    { prerequisites: [{ type: "level", min: 11 }] }
    // ponytail: TROCAR Destreza por Constituição na Defesa — attributeSwap só
    // cobre perícia e PV; a Defesa ainda soma DES fixo no pipeline.
  ),
  racePower(
    "raca-ginete-de-javali", "Ginete de Javali", ["anao"],
    "Você recebe um javali doherita iniciante, com o qual possui +2 em Adestramento e Cavalgar. Se perder seu javali, pode obter outro com uma semana de busca e T$ 100.",
    [
      { type: "skillBonus", skill: "Adestramento", value: 2 },
      { type: "skillBonus", skill: "Cavalgar", value: 2 },
    ]
    // ponytail: o parceiro javali em si não existe no catálogo de companheiros.
  ),
  racePower(
    "raca-tradicao-de-ayrelynn", "Tradição de Ayrelynn", ["anao"],
    "Você recebe proficiência com armas de fogo e pode usar Sabedoria em vez de Destreza nos testes de ataque com essas armas.",
    [{ type: "proficiency", proficiencyId: "firearms" }]
    // ponytail: trocar o atributo do teste de ataque de uma FAMÍLIA de armas —
    // attributeSwap é por perícia, e o ataque usa Pontaria inteira.
  ),

  // ─── Anão / Goblin / Hobgoblin / Kliren ────────────────────
  racePower(
    "raca-atracao-pela-polvora", "Atração pela Pólvora", ["anao", "goblin", "hobgoblin", "kliren"],
    "Você recebe +1 em testes de ataque e +2 em rolagens de dano com armas de fogo. Com bombas e itens similares baseados em pólvora, você causa +1 de dano por dado de dano.",
    [
      { type: "attackBonus", source: { flat: 1 }, weaponGroup: "firearms" },
      { type: "damageBonus", source: { flat: 2 }, weaponGroup: "firearms" },
    ],
    { prerequisites: [{ type: "skill", skillId: "Ofício" }] }
  ),

  // ─── Dahllan ───────────────────────────────────────────────
  racePower(
    "raca-arsenal-de-lisandra", "Arsenal de Lisandra", ["dahllan"],
    "Você aprende e pode lançar Armamento da Natureza. Além disso, ao usar Armadura de Allihanna, recebe um bônus na Defesa adicional de +1 por patamar.",
    [
      { type: "spell", spellId: "armamento-da-natureza", divine: true },
      { type: "defense", value: { porNivel: 0, porPatamar: 1 } },
    ]
    // ponytail: o +1/patamar deveria valer só com a Armadura de Allihanna
    // ativa; sem condição para "habilidade racial ligada", entra fixo.
  ),
  racePower(
    "raca-constricao-atroz", "Constrição Atroz", ["dahllan"],
    "Você pode gastar uma ação de movimento e 1 PM para expelir gavinhas. No início de cada turno seu, inimigos em alcance curto testam Reflexos (CD Sab) ou ficam enredados. Duração sustentada."
  ),
  racePower(
    "raca-gavinhas", "Gavinhas", ["dahllan"],
    "Quando usa Armadura de Allihanna, duas gavinhas crescem de suas costas. Cada gavinha é uma arma natural (dano 1d4, crítico x2, impacto) com 3m de alcance, fornecendo +2 em testes para desarmar e derrubar.",
    [
      { type: "naturalWeapon", name: "Gavinha", damage: "1d4 cont", critMultiplier: 2 },
      { type: "maneuverBonus", maneuver: "desarmar", value: 2 },
      { type: "maneuverBonus", maneuver: "derrubar", value: 2 },
    ],
    { prerequisites: [{ type: "level", min: 5 }] }
  ),
  racePower(
    "raca-saraivada-florestal", "Saraivada Florestal", ["dahllan"],
    "Sob efeito da Armadura de Allihanna, você pode gastar uma ação de movimento e 2 PM para disparar folhas afiadas num cone de 9m: 2d8+2 de dano de corte (Ref CD Sab reduz à metade)."
  ),

  // ─── Dahllan / Duende ──────────────────────────────────────
  racePower(
    "raca-fragrancia-de-rosas", "Fragrância de Rosas", ["dahllan", "duende"],
    "Você cheira bem. Recebe +2 em Diplomacia e pode gastar uma ação padrão e 2 PM para forçar criaturas em alcance curto a um teste de Fortitude (CD Car) ou ficarem pasmas por 1 rodada.",
    [{ type: "skillBonus", skill: "Diplomacia", value: 2 }]
  ),

  // ─── Duende / Sílfide / Eiradaan ───────────────────────────
  racePower(
    "raca-crescimento-feerico", "Crescimento Feérico", ["duende", "silfide"],
    "Você pode gastar uma ação de movimento e 1 PM para aumentar uma categoria de tamanho e receber +1 em Força (máximo Grande). No patamar veterano, 3 PM aumentam duas categorias e dão +2 em Força."
    // ponytail: mudança de TAMANHO em jogo — o tamanho vem da raça e é fixo no
    // pipeline (afeta carga, Defesa e ataque).
  ),
  racePower(
    "raca-glamour", "Glamour", ["duende", "eiradaan", "silfide"],
    "Escolha três magias de 1º círculo, arcanas ou divinas. Você pode lançá-las (atributo-chave Carisma) como magias de glamour: contam também como ilusão, e falhas/resistências podem encerrar seu uso até o fim da cena.",
    [
      {
        type: "choice",
        choiceId: "raca-glamour:magias",
        pick: 3,
        label: "Três magias de 1º círculo (chave Carisma)",
        options: [],
        query: { entity: "spell", circle: 1, castingAttr: "cha" },
      },
    ]
  ),
  racePower(
    "raca-glamour-maior", "Glamour Maior", ["duende", "eiradaan", "silfide"],
    "Você aprende mais três magias, de 1º ou 2º círculo, arcanas ou divinas, que pode lançar como magias de glamour.",
    [
      {
        type: "choice",
        choiceId: "raca-glamour-maior:magias",
        pick: 3,
        label: "Três magias de até 2º círculo (chave Carisma)",
        options: [],
        query: { entity: "spell", upToMaxCircle: true, castingAttr: "cha" },
      },
    ],
    {
      prerequisites: [
        { type: "power", powerId: "raca-glamour" },
        { type: "level", min: 5 },
      ],
    }
    // ponytail: o teto real é o 2º círculo; upToMaxCircle usa o círculo do
    // personagem, que no 5º nível de um conjurador já é 2.
  ),

  // ─── Dahllan / Duende / Sátiro / Sílfide ───────────────────
  racePower(
    "raca-vitalidade-das-fadas", "Vitalidade das Fadas", ["dahllan", "duende", "satiro", "silfide"],
    "Sua energia vital vem da força de personalidade. Você soma seu Carisma em seus pontos de vida iniciais e em Fortitude, e recebe +1 PV por nível a partir do 2º.",
    [
      { type: "pv", value: { attr: "cha" } },
      { type: "pv", value: { porNivel: 1, base: -1 } },
      { type: "skillBonus", skill: "Fortitude", value: { attr: "cha" } },
    ]
  ),

  // ─── Galokk / Ogro ─────────────────────────────────────────
  racePower(
    "raca-furia-aterrorizante", "Fúria Aterrorizante", ["galokk", "ogro"],
    "Quando você entra em fúria, inimigos em alcance curto ficam abalados até o fim da cena (Von CD Con reduz para 1 rodada).",
    [],
    { prerequisites: [{ type: "powerAnyOf", powerIds: ["furia", "thwor-furia-divina"] }] }
  ),
  racePower(
    "raca-golpe-dos-tita", "Golpe dos Titãs", ["galokk"],
    "Quando você usa Força dos Titãs, resultados um ponto abaixo do máximo (por exemplo, 9 ao rolar 1d10) também permitem rolar o dado extra."
  ),

  // ─── Goblin / Hynne / Kobold ───────────────────────────────
  racePower(
    "raca-entre-as-pernas", "Entre as Pernas", ["goblin", "hynne", "kobold"],
    "Você pode ocupar o mesmo espaço de criaturas duas categorias de tamanho maiores que você. Enquanto faz isso, ataques contra você têm 25% de chance de acertar a criatura maior.",
    [],
    { prerequisites: [{ type: "skill", skillId: "Acrobacia" }] }
  ),
  racePower(
    "raca-golpe-no-joelho", "Golpe no Joelho", ["goblin", "hynne", "kobold"],
    "Se você fizer um ataque corpo a corpo contra uma criatura maior que você enquanto ocupa o mesmo espaço que ela, o dano desse ataque aumenta em um passo e você recebe +2 na margem de ameaça.",
    [],
    { prerequisites: [{ type: "power", powerId: "raca-entre-as-pernas" }] }
  ),
  racePower(
    "raca-escapada-criativa", "Escapada Criativa", ["goblin", "meio-elfo"],
    "Quando faz um teste de resistência, você pode gastar 2 PM para somar sua Inteligência ao resultado do teste."
  ),
  racePower(
    "raca-falatorio-criativo", "Falatório Criativo", ["goblin"],
    "Escolha uma perícia originalmente baseada em Carisma. Você pode usar Inteligência como atributo-chave dessa perícia.",
    [
      {
        type: "choice",
        choiceId: "raca-falatorio-criativo:pericia",
        pick: 1,
        label: "Uma perícia de Carisma (passa a usar Inteligência)",
        options: ["Adestramento", "Atuação", "Diplomacia", "Enganação", "Intimidação", "Jogatina"].map(
          (skill) => ({ type: "attributeSwap" as const, scope: { kind: "skill" as const, skill }, from: "cha" as const, to: "int" as const })
        ),
      },
    ]
  ),

  // ─── Golem ─────────────────────────────────────────────────
  racePower(
    "raca-chassi-gracioso", "Chassi Gracioso", ["golem"],
    "Seu corpo artificial foi feito com materiais leves e belos. Você recebe +2 em Diplomacia e não possui a penalidade de armadura da habilidade Chassi.",
    [{ type: "skillBonus", skill: "Diplomacia", value: 2 }]
  ),
  racePower(
    "raca-programacao-de-combate", "Programação de Combate", ["golem"],
    "Você pode gastar uma ação de movimento e 3 PM para ativar um modo de análise de inimigos (duração sustentada). Enquanto ativo, quando faz um ataque você rola dois dados e usa o melhor."
  ),
  racePower(
    "raca-programacao-holistica", "Programação Holística", ["golem"],
    "Você pode gastar uma ação completa e 2 PM para se tornar treinado em uma perícia a sua escolha até o fim do dia. Em um resultado 1 num 1d4, você fica frustrado e não pode mais usar este poder no dia."
  ),
  racePower(
    "raca-soco-foguete", "Soco Foguete", ["golem"],
    "Quando faz um ataque corpo a corpo, você pode gastar 1 PM para disparar seu punho e atingir um alvo em alcance curto. Após o ataque, sua mão volta voando para você."
  ),

  // ─── Harpia / Kallyanach / Pteros / Suraggel ───────────────
  racePower(
    "raca-asas-de-aco", "Asas de Aço", ["harpia", "kallyanach", "pteros", "suraggel"],
    "Suas asas são sobrenaturalmente resistentes. Elas fornecem +2 na Defesa e podem ser usadas como armas naturais (dano 2d4, crítico x2, impacto).",
    [
      { type: "defense", value: 2 },
      { type: "naturalWeapon", name: "Asas", damage: "2d4 cont", critMultiplier: 2 },
    ]
  ),
  racePower(
    "raca-asas-extraplanares", "Asas Extraplanares", ["suraggel"],
    "Você desenvolve um par de asas adequado à sua herança planar. Pode gastar 1 PM por rodada para voar com deslocamento de 12m. Enquanto voa dessa forma, fica vulnerável.",
    [{ type: "movement", mode: "fly", value: 12 }]
  ),
  racePower(
    "raca-crianca-da-luz", "Criança da Luz", ["suraggel aggelus"],
    "O sangue extraplanar é mais forte em você. Seu bônus racial em Diplomacia e Intuição aumenta para +5 e você recebe redução de eletricidade e frio 5.",
    [
      // O racial já dá +2; o poder leva a +5, então o delta é +3.
      { type: "skillBonus", skill: "Diplomacia", value: 3 },
      { type: "skillBonus", skill: "Intuição", value: 3 },
      { type: "resistance", damageType: "eletricidade", value: 5 },
      { type: "resistance", damageType: "frio", value: 5 },
    ]
  ),
  racePower(
    "raca-crianca-das-trevas", "Criança das Trevas", ["suraggel sulfure"],
    "O sangue extraplanar é mais forte em você. Seu bônus racial em Enganação e Furtividade aumenta para +5 e você recebe redução de fogo e trevas 5.",
    [
      { type: "skillBonus", skill: "Enganação", value: 3 },
      { type: "skillBonus", skill: "Furtividade", value: 3 },
      { type: "resistance", damageType: "fogo", value: 5 },
      { type: "resistance", damageType: "trevas", value: 5 },
    ]
  ),

  // ─── Duas cabeças e derivados (Gnoll, Kaijin, Lefou, Orc, Trog) ──
  racePower(
    "raca-duas-cabecas", "Duas Cabeças", ["gnoll", "kaijin", "lefou", "orc", "trog"],
    "Você nasceu com duas cabeças. Sempre que fizer um teste de Vontade, pode gastar 1 PM para rolar dois dados e usar o melhor resultado. Se tem uma arma natural de mordida, recebe uma mordida extra igual."
  ),
  racePower(
    "raca-dupla-inteligencia", "Dupla Inteligência", ["gnoll", "kaijin", "lefou", "orc", "trog"],
    "Quando faz um teste de Inteligência ou de perícias baseadas nesse atributo, você pode gastar 2 PM para rolar dois dados e usar o melhor resultado.",
    [],
    {
      prerequisites: [
        { type: "attribute", attr: "int", min: 2 },
        { type: "power", powerId: "raca-duas-cabecas" },
      ],
    }
  ),
  racePower(
    "raca-dupla-conjuracao", "Dupla Conjuração", ["gnoll", "kaijin", "lefou", "orc", "trog"],
    "Uma vez por rodada, quando lança uma magia usando uma ação padrão, você pode gastar 5 PM para lançar uma magia adicional (apenas magias de execução até uma ação padrão).",
    [],
    {
      prerequisites: [
        { type: "attribute", attr: "dex", min: 2 },
        { type: "spellcasting" },
        { type: "power", powerId: "raca-dupla-inteligencia" },
      ],
    }
  ),
  racePower(
    "raca-dupla-prontidao", "Dupla Prontidão", ["gnoll", "kaijin", "lefou", "orc", "trog"],
    "Com campo de visão superior e órgãos sensoriais duplicados, você recebe +2 em Percepção, nunca fica desprevenido e não pode ser flanqueado.",
    [{ type: "skillBonus", skill: "Percepção", value: 2 }],
    {
      prerequisites: [
        { type: "attribute", attr: "wis", min: 2 },
        { type: "power", powerId: "raca-duas-cabecas" },
      ],
    }
  ),
  racePower(
    "raca-quatro-bracos", "Quatro Braços", ["kaijin", "lefou", "nagah", "orc", "trog"],
    "Você possui um par de braços extras. Isso permite que você empunhe até quatro objetos, mas não fornece ações extras."
  ),
  racePower(
    "raca-quadridestria", "Quadridestria", ["kaijin", "lefou", "nagah", "orc", "trog"],
    "Uma vez por rodada, quando usa Estilo de Duas Armas, você pode gastar 2 PM para fazer um ataque com cada arma que estiver empunhando, desde que todas, com exceção de uma, sejam leves.",
    [],
    {
      prerequisites: [
        { type: "power", powerId: "estilo-de-duas-armas" },
        { type: "power", powerId: "raca-quatro-bracos" },
        { type: "level", min: 5 },
      ],
    }
  ),
  racePower(
    "raca-exaltacao-do-rejeitado", "Exaltação do Rejeitado", ["kaijin", "lefou"],
    "Quando lança uma magia divina, você recebe um bônus em testes de resistência igual ao círculo da magia lançada, até o início do seu próximo turno.",
    [],
    { prerequisites: [{ type: "spellcasting" }] }
  ),

  // ─── Humano / Hynne / Kliren / Meio-Elfo ───────────────────
  racePower(
    "raca-citadino", "Citadino", ["humano", "hynne", "kliren", "meio-elfo"],
    "Você foi criado em uma metrópole. Você recebe +2 em testes de perícias baseadas em Carisma (exceto Adestramento).",
    [
      { type: "skillBonus", skill: "Atuação", value: 2 },
      { type: "skillBonus", skill: "Diplomacia", value: 2 },
      { type: "skillBonus", skill: "Enganação", value: 2 },
      { type: "skillBonus", skill: "Intimidação", value: 2 },
      { type: "skillBonus", skill: "Jogatina", value: 2 },
    ]
  ),
  racePower(
    "raca-comandar-aprimorado", "Comandar Aprimorado", ["humano"],
    "Quando usa Comandar, você pode gastar +2 PM para aumentar o bônus fornecido pelo poder em +1.",
    [],
    {
      prerequisites: [
        { type: "attribute", attr: "cha", min: 2 },
        { type: "power", powerId: "comandar" },
      ],
    }
  ),
  racePower(
    "raca-estilo-classico", "Estilo Clássico", ["humano"],
    "Enquanto estiver empunhando uma espada e um escudo, você recebe +2 nas rolagens de dano com sua arma e +2 na Defesa.",
    [
      {
        type: "conditional",
        when: "empunhando-escudo",
        grants: [
          { type: "defense", value: 2 },
          { type: "damageBonus", source: { flat: 2 }, weaponNames: ESPADAS },
        ],
      },
    ]
  ),
  racePower(
    "raca-valentia-inata", "Valentia Inata", ["hynne"],
    "Seu povo não tem medo. Nem juízo. Você recebe imunidade a medo e +5 em Iniciativa.",
    [{ type: "skillBonus", skill: "Iniciativa", value: 5 }]
  ),
  racePower(
    "raca-logica-gnomica", "Lógica Gnômica", ["kliren"],
    "Uma vez por cena, quando faz um teste de perícia (exceto testes de ataque), você pode gastar 3 PM para substituir o atributo-chave dessa perícia por Inteligência."
  ),

  // ─── Medusa / Moreau / Nagah ───────────────────────────────
  racePower(
    "raca-coro-sibilante", "Coro Sibilante", ["medusa"],
    "Você pode gastar 1 PM para fazer suas serpentes ecoarem suas palavras. Até o fim da cena, recebe +2 em testes de perícias originalmente baseadas em Carisma (exceto testes de ataque).",
    [
      { type: "skillBonus", skill: "Atuação", value: 2 },
      { type: "skillBonus", skill: "Diplomacia", value: 2 },
      { type: "skillBonus", skill: "Enganação", value: 2 },
      { type: "skillBonus", skill: "Intimidação", value: 2 },
      { type: "skillBonus", skill: "Jogatina", value: 2 },
    ],
    { activation: "active", pmCost: 1 }
  ),
  racePower(
    "raca-magia-ofidica", "Magia Ofídica", ["medusa", "moreau da serpente", "nagah"],
    "Para cada círculo de magia que você é capaz de lançar, a CD para resistir a seus efeitos de veneno aumenta em +1 e esses venenos causam +1 ponto de perda de vida por dado.",
    [],
    { prerequisites: [{ type: "spellcasting" }] }
  ),
  racePower(
    "raca-olhar-petrificante", "Olhar Petrificante", ["medusa"],
    "Você pode gastar uma ação padrão e 3 PM para forçar uma criatura em alcance curto a um teste de Fortitude (CD Car). Se falhar, fica lenta por 1d4 rodadas; se já estiver lenta por este efeito, é petrificada permanentemente.",
    [],
    { prerequisites: [{ type: "level", min: 9 }] }
  ),
  racePower(
    "raca-veneno-aprimorado", "Veneno Aprimorado", ["medusa"],
    "O veneno que você aplica com sua habilidade Natureza Venenosa passa a causar a perda de 2d12 PV.",
    [],
    { prerequisites: [{ type: "attribute", attr: "con", min: 1 }] }
  ),
  racePower(
    "raca-faro-aprimorado", "Faro Aprimorado", ["minotauro", "moreau do lobo"],
    "Seu olfato é ainda mais apurado. Você recebe +2 em Intuição, Investigação e Percepção, +5 em testes de Sobrevivência para rastrear, e percebe automaticamente a presença de criaturas em alcance curto.",
    [
      { type: "skillBonus", skill: "Intuição", value: 2 },
      { type: "skillBonus", skill: "Investigação", value: 2 },
      { type: "skillBonus", skill: "Percepção", value: 2 },
    ]
  ),

  // ─── Minotauro / Centauro / Sátiro ─────────────────────────
  racePower(
    "raca-cascos-poderosos", "Cascos Poderosos", ["centauro", "minotauro", "satiro"],
    "Quando faz um ataque desarmado, você pode gastar 1 PM para desferir esse ataque usando seus cascos. Se fizer isso, causa +1 dado de dano do mesmo tipo, mas não pode escolher causar dano não letal."
  ),
  racePower(
    "raca-marrada-poderosa", "Marrada Poderosa", ["minotauro", "satiro"],
    "Quando você faz uma investida com seus chifres e acerta o ataque, o dano deles aumenta em um passo e você pode gastar 1 PM para fazer um ataque corpo a corpo adicional."
  ),
  racePower(
    "raca-protetor-eterno", "Protetor Eterno", ["minotauro"],
    "Enquanto tiver pelo menos um aliado adjacente, você continua consciente mesmo se estiver com 0 ou menos pontos de vida."
  ),
  racePower(
    "raca-protetor-taurico", "Protetor Táurico", ["minotauro"],
    "Você pode gastar uma ação de movimento para carregar consigo um aliado adjacente Médio ou menor. Enquanto carregado, o aliado é considerado sob cobertura leve (Defesa +5) e ataques contra ele têm 50% de chance de atingir você.",
    [],
    { prerequisites: [{ type: "power", powerId: "raca-protetor-eterno" }] }
  ),

  // ─── Osteon ────────────────────────────────────────────────
  racePower(
    "raca-explosao-ossea", "Explosão Óssea", ["osteon"],
    "Sempre que você sofre dano, pode gastar 2 PM para soltar alguns ossos e reduzir o dano à metade, ficando fraco. A condição é cumulativa e dura até você recolher seus ossos ou até o fim do dia."
  ),
  racePower(
    "raca-manipulacao-esqueletica", "Manipulação Esquelética", ["osteon"],
    "Você pode gastar uma ação de movimento e 1 PM para estender seus braços (+1,5m de alcance), estender suas pernas (+3m de deslocamento) ou virar uma pilha de ossos (+5 em Furtividade). Dura até o fim da cena."
  ),
  racePower(
    "raca-ossos-afiados", "Ossos Afiados", ["osteon"],
    "Você recebe +2 em Intimidação e +2 em rolagens de dano com armas naturais e ataques desarmados.",
    [
      { type: "skillBonus", skill: "Intimidação", value: 2 },
      { type: "damageBonus", source: { flat: 2 }, weaponGroup: "unarmed" },
      { type: "damageBonus", source: { flat: 2 }, weaponGroup: "natural" },
    ]
  ),

  // ─── Sereia/Tritão / Trog ──────────────────────────────────
  racePower(
    "raca-camuflagem-mimetica", "Camuflagem Mimética", ["sereia/tritao", "trog"],
    "Você pode gastar uma ação de movimento e 2 PM para receber um bônus em Furtividade até o fim da cena: +10 sem armadura e no máximo um item vestido, +5 com armadura leve, +2 com armadura pesada.",
    [
      {
        type: "conditional",
        when: "sem-armadura",
        grants: [{ type: "skillBonus", skill: "Furtividade", value: 10 }],
      },
      {
        type: "conditional",
        when: "armadura-leve",
        grants: [{ type: "skillBonus", skill: "Furtividade", value: 5 }],
      },
      {
        type: "conditional",
        when: "armadura-pesada",
        grants: [{ type: "skillBonus", skill: "Furtividade", value: 2 }],
      },
    ],
    { activation: "active", pmCost: 2 }
  ),
  racePower(
    "raca-canto-da-sereia", "Canto da Sereia", ["sereia/tritao"],
    "Sua voz é melodiosa e encantadora. Você recebe +2 em Atuação. Além disso, o alcance das magias adquiridas por sua Canção dos Mares aumenta em um passo e a CD para resistir a elas aumenta em +2.",
    [{ type: "skillBonus", skill: "Atuação", value: 2 }]
  ),
  racePower(
    "raca-pirata-oceanico", "Pirata Oceânico", ["sereia/tritao"],
    "Sua habilidade Mestre do Tridente passa a afetar também arpões. Além disso, você recebe +2 em testes de ataque com todas as armas afetadas por essa habilidade e as considera armas ágeis.",
    [
      { type: "attackBonus", source: { flat: 2 }, weaponGroup: "azagaias-lancas-tridentes" },
    ]
  ),
  racePower(
    "raca-saliva-corrosiva", "Saliva Corrosiva", ["trog"],
    "Sua mordida causa +1d6 pontos de dano de ácido. Além disso, você pode gastar uma ação de movimento para cobrir de saliva uma arma que esteja usando, que causa +1d6 de ácido até acertar um ataque ou até o fim da cena.",
    [{ type: "damageDice", byLevel: [{ min: 1, dice: "1d6" }], weaponGroup: "natural" }]
  ),

  // ─── Sílfide / Eiradaan / Qareen ───────────────────────────
  racePower(
    "raca-sangue-magico", "Sangue Mágico", ["eiradaan", "qareen", "silfide"],
    "Uma vez por dia, você pode receber um número de PM a sua escolha, limitado pela sua Constituição. Se fizer isso, no final do seu turno perde 1d4 PV por PM recebido."
  ),

  // ─── Várias raças ──────────────────────────────────────────
  racePower(
    "raca-arma-natural-aprimorada", "Arma Natural Aprimorada",
    ["dahllan", "satiro", "minotauro", "medusa", "trog", "galokk", "osteon"],
    "Escolha uma de suas armas naturais fornecidas por raça. O dano dessa arma aumenta em um passo e sua margem de ameaça aumenta em +1.",
    [
      { type: "damageStep", value: 1, weaponGroup: "natural" },
      { type: "critModifier", rangeBonus: 1, weaponGroup: "natural" },
    ],
    { repeatable: true }
    // ponytail: o livro pede ESCOLHER uma arma natural; o escopo aqui é o
    // grupo inteiro, porque as armas naturais não são itens de catálogo e não
    // há como oferecê-las num choice.
  ),
  racePower(
    "raca-arma-natural-habil", "Arma Natural Hábil",
    ["dahllan", "satiro", "minotauro", "medusa", "trog", "galokk", "osteon"],
    "Escolha uma arma natural fornecida por raça com a qual você possa gastar 1 PM para fazer um ataque corpo a corpo extra ao agredir. Você não precisa mais gastar pontos de mana para isso.",
    [],
    { repeatable: true }
  ),
  racePower(
    "raca-devocao-iluminada", "Devoção Iluminada", ["osteon", "medusa", "trog", "goblin", "kobold"],
    "Você recebe +2 em Vontade, perde a sensibilidade a luz causada por sua raça e não pode mais ser ofuscado.",
    [{ type: "skillBonus", skill: "Vontade", value: 2 }],
    { prerequisites: [{ type: "devotion" }] }
  ),
  racePower(
    "raca-furia-natural", "Fúria Natural",
    ["dahllan", "satiro", "minotauro", "medusa", "trog", "galokk", "osteon"],
    "Quando você está em fúria, o dano de suas armas naturais aumenta em um passo e a margem de ameaça delas aumenta em +1.",
    [
      { type: "damageStep", value: 1, weaponGroup: "natural" },
      { type: "critModifier", rangeBonus: 1, weaponGroup: "natural" },
    ],
    {
      activation: "active",
      prerequisites: [{ type: "powerAnyOf", powerIds: ["furia", "thwor-furia-divina"] }],
    }
  ),
  racePower(
    "raca-tradicao-perdida", "Tradição Perdida",
    ["anao", "dahllan", "elfo", "goblin", "lefou", "minotauro", "qareen", "golem", "hynne",
     "kliren", "medusa", "osteon", "sereia/tritao", "silfide", "suraggel", "trog", "duende",
     "eiradaan", "galokk", "meio-elfo", "satiro"],
    "Escolha um atributo e uma de suas classes com a habilidade Magias. Para essa classe, você soma o atributo escolhido no seu total de PM, em vez do atributo determinado por ela.",
    [],
    { prerequisites: [{ type: "spellcasting" }] }
    // ponytail: trocar o ATRIBUTO-BASE de PM da classe — o pipeline recebe
    // pmAttr pronto do chamador, não há grant que o substitua.
  ),
  racePower(
    "raca-tradicao-perdida-aprimorada", "Tradição Perdida Aprimorada",
    ["anao", "dahllan", "elfo", "goblin", "lefou", "minotauro", "qareen", "golem", "hynne",
     "kliren", "medusa", "osteon", "sereia/tritao", "silfide", "suraggel", "trog", "duende",
     "eiradaan", "galokk", "meio-elfo", "satiro"],
    "Seu atributo-chave para lançar magias para a classe escolhida em Tradição Perdida passa a ser o atributo escolhido para aquele poder.",
    [],
    { prerequisites: [{ type: "power", powerId: "raca-tradicao-perdida" }] }
  ),
];
