// ============================================================
// PODERES CONCEDIDOS — fonte de Grants da Devoção
// ============================================================
//
// Cada poder concedido emite Grant[], que entram na MESMA fila das
// demais fontes (raça/classe/origem/item). Poderes que concedem magias
// usam { type:'spell', divine:true } → conjuradas com Sabedoria.
//
// godId = divindade "dona" na tabela do livro; "shared" quando mais de um
// deus concede o mesmo poder (ver comentário acima de cada bloco). O gate
// real de "qual poder aparece pra qual deus" vem de Divindade.poderesConcedidos
// (src/lib/data/divindades/*.ts) — godId aqui é só organização/leitura.
//
// Mecânicas sem Grant type hoje (efeitos ativos custando PM, %chance,
// invocar criaturas, "aprende a lançar magia X" sem cross-ref ao catálogo
// de magias) ficam como flag `{ type:'ability', abilityId }` com grants
// adicionais quando há um bônus passivo isolável. description é o texto
// funcional do livro (não mais placeholder).

import type { Grant } from "../../types/grants";
import { ALL_SKILLS } from "../../types/grants";

export interface GrantedPower {
  id: string;
  nome: string;
  godId: string;          // divindade "dona" (ou "shared")
  description: string;
  grants: Grant[];
  // IDs de outros GrantedPower que não podem ser escolhidos junto deste (ex.:
  // Thyatis "Dom da Imortalidade" x "Dom da Ressurreição" — o livro descreve
  // a exclusão em prosa, mas nada validava isso até este campo existir).
  // Relação bidirecional: liste em AMBOS os poderes do par.
  excludes?: string[];
  // Suplemento de origem. AUSENTE = "Livro Básico" — mesma convenção de
  // Race.supplementSource / ClassDef.supplementSource / OriginDef
  // (ver lib/entitlements.ts CORE_BOOK). A UI mostra a etiqueta no card.
  supplementSource?: string;
}

// Etiqueta única desta leva — repetida em 75 entradas, então vale a constante.
const DEUSES_DE_ARTON = "Deuses de Arton";

export const GRANTED_POWERS: GrantedPower[] = [
  // ─── Compartilhados ──────────────────────────────────────
  {
    // Arsenal, Khalmyr, Lin-Wu, Valkaria
    id: "coragem-total",
    nome: "Coragem Total",
    godId: "shared",
    description:
      "Você é imune a efeitos de medo, mágicos ou não. Este poder não elimina fobias raciais (como o medo de altura dos minotauros).",
    grants: [{ type: "ability", abilityId: "coragem-total" }],
  },
  {
    // Aharadak, Nimb
    id: "extase-da-loucura",
    nome: "Êxtase da Loucura",
    godId: "shared",
    description:
      "Toda vez que uma ou mais criaturas falham em um teste de Vontade contra uma de suas habilidades mágicas, você recebe 1 PM temporário cumulativo. Máximo de PM temporários por cena igual à sua Sabedoria.",
    // ponytail: PM temporário cumulativo por gatilho — sem grant type; flag.
    grants: [{ type: "ability", abilityId: "extase-da-loucura" }],
  },
  {
    // Arsenal, Valkaria
    id: "armas-da-ambicao",
    nome: "Armas da Ambição",
    godId: "shared",
    description:
      "Você recebe +1 em testes de ataque e na margem de ameaça com armas nas quais é proficiente.",
    // ponytail: "nas quais é proficiente" não é checado (sem gate de
    // proficiência por poder ainda) — vale pra toda arma, mesma lacuna aceita
    // em lin-wu-tradicao-de-linwu.
    grants: [
      { type: "attackBonus", source: { flat: 1 } },
      { type: "critModifier", rangeBonus: 1 },
      { type: "ability", abilityId: "armas-da-ambicao" },
    ],
  },
  {
    // Thwor, Valkaria
    id: "almejar-o-impossivel",
    nome: "Almejar o Impossível",
    godId: "shared",
    description:
      "Quando faz um teste de perícia, um resultado de 19 ou mais no dado sempre é um sucesso, não importando o valor a ser alcançado.",
    grants: [{ type: "ability", abilityId: "almejar-o-impossivel" }],
  },
  {
    // Megalokk, Thwor
    id: "olhar-amedrontador",
    nome: "Olhar Amedrontador",
    godId: "shared",
    description:
      "Você aprende e pode lançar Amedrontar. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "amedrontar", divine: true, bonusKnown: 1 }],
  },
  {
    // Kallyadranoch, Megalokk
    id: "presas-primordiais",
    nome: "Presas Primordiais",
    godId: "shared",
    description:
      "Você pode gastar 1 PM para transformar seus dentes em presas afiadas até o fim da cena: arma natural de mordida (dano 1d6, crítico x2, perfuração). Uma vez por rodada, ao agredir com outra arma, pode gastar 1 PM para um ataque extra com a mordida. Se já possuir outra mordida, o dano dela aumenta em dois passos.",
    grants: [{ type: "ability", abilityId: "presas-primordiais" }],
  },
  {
    // Lena, Thyatis
    id: "ataque-piedoso",
    nome: "Ataque Piedoso",
    godId: "shared",
    description:
      "Você pode usar armas de corpo a corpo para causar dano não letal sem sofrer a penalidade de –5 no teste de ataque.",
    grants: [{ type: "ability", abilityId: "ataque-piedoso" }],
  },

  // ─── Aharadak (Tormenta) ──────────────────────────────────────
  {
    id: "aharadak-afinidade-com-tormenta",
    nome: "Afinidade com a Tormenta",
    godId: "aharadak",
    description:
      "Você recebe +10 em testes de resistência contra efeitos da Tormenta, de suas criaturas e de devotos de Aharadak. Seu primeiro poder da Tormenta não conta para perda de Carisma.",
    // ponytail: bônus de resistência situacional (vs. Tormenta) + interação com
    // a perda de Carisma dos poderes da Tormenta — sem grant type; flag.
    grants: [{ type: "ability", abilityId: "aharadak-afinidade-com-tormenta" }],
  },
  {
    id: "aharadak-percepcao-temporal",
    nome: "Percepção Temporal",
    godId: "aharadak",
    description:
      "Você pode gastar 3 PM para somar sua Sabedoria (limitado pelo nível, não cumulativo com efeitos que somam este atributo) a seus ataques, Defesa e testes de Reflexos até o fim da cena.",
    grants: [{ type: "ability", abilityId: "aharadak-percepcao-temporal" }],
  },
  {
    id: "aharadak-rejeicao-divina",
    nome: "Rejeição Divina",
    godId: "aharadak",
    description: "Você recebe resistência a magia divina +5.",
    // ponytail: "resistência a magia" (não é damageType) — sem grant type; flag.
    grants: [{ type: "ability", abilityId: "aharadak-rejeicao-divina" }],
  },

  // ─── Allihanna (Natureza) ──────────────────────────────────────
  {
    id: "allihanna-compreender-os-ermos",
    nome: "Compreender os Ermos",
    godId: "allihanna",
    description:
      "Você recebe +2 em Sobrevivência e pode usar Sabedoria para Adestramento (em vez de Carisma).",
    grants: [
      { type: "skillBonus", skill: "Sobrevivência", value: 2 },
      { type: "attributeSwap", scope: { kind: "skill", skill: "Adestramento" }, from: "cha", to: "wis" },
    ],
  },
  {
    id: "allihanna-dedo-verde",
    nome: "Dedo Verde",
    godId: "allihanna",
    description:
      "Você aprende e pode lançar Controlar Plantas. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "controlar-plantas", divine: true, bonusKnown: 1 }],
  },
  {
    id: "allihanna-descanso-natural",
    nome: "Descanso Natural",
    godId: "allihanna",
    description: "Para você, dormir ao relento conta como condição de descanso confortável.",
    grants: [{ type: "ability", abilityId: "allihanna-descanso-natural" }],
  },
  {
    id: "allihanna-voz-da-natureza",
    nome: "Voz da Natureza",
    godId: "allihanna",
    description:
      "Você pode falar com animais (como Voz Divina) e aprende e pode lançar Acalmar Animal, mas só contra animais. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    // ponytail: "falar com animais" fica como flag (efeito à parte, não é a
    // magia Voz Divina); a restrição "só contra animais" não é imposta pelo
    // engine (o aprimoramento que expande o alvo pra monstro/espírito
    // continua disponível) — mesmo gap já aceito para os outros poderes
    // "aprende e pode lançar X, restrito a Y" desta lista.
    grants: [
      { type: "ability", abilityId: "allihanna-voz-da-natureza" },
      { type: "spell", spellId: "acalmar-animal", divine: true, bonusKnown: 1 },
    ],
  },

  // ─── Arsenal (Guerra) ──────────────────────────────────────
  {
    id: "arsenal-conjurar-arma",
    nome: "Conjurar Arma",
    godId: "arsenal",
    description:
      "Você pode gastar 1 PM para invocar uma arma corpo a corpo ou de arremesso com a qual seja proficiente. A arma surge em sua mão, fornece +1 em ataque e dano, é considerada mágica e dura pela cena. Não pode criar armas de disparo, mas pode criar 20 munições.",
    grants: [{ type: "ability", abilityId: "arsenal-conjurar-arma" }],
  },
  {
    id: "arsenal-fe-guerreira",
    nome: "Fé Guerreira",
    godId: "arsenal",
    description:
      "Você pode usar Sabedoria para Guerra (em vez de Inteligência). Em combate, pode gastar 2 PM para substituir um teste de perícia (exceto ataque) por um teste de Guerra.",
    grants: [
      { type: "attributeSwap", scope: { kind: "skill", skill: "Guerra" }, from: "int", to: "wis" },
      // ponytail: substituir um teste de perícia por Guerra (2 PM, em combate) — sem grant type; flag.
      { type: "ability", abilityId: "arsenal-fe-guerreira" },
    ],
  },
  {
    id: "arsenal-sangue-de-ferro",
    nome: "Sangue de Ferro",
    godId: "arsenal",
    description:
      "Você pode pagar 3 PM para receber +2 em rolagens de dano e redução de dano 5 até o fim da cena.",
    grants: [{ type: "ability", abilityId: "arsenal-sangue-de-ferro" }],
  },

  // ─── Azgher (Sol) ──────────────────────────────────────
  {
    id: "azgher-espada-solar",
    nome: "Espada Solar",
    godId: "azgher",
    description:
      "Você pode gastar 1 PM para fazer uma arma corpo a corpo de corte empunhada causar +1d6 de dano de fogo até o fim da cena.",
    grants: [{ type: "ability", abilityId: "azgher-espada-solar" }],
  },
  {
    id: "azgher-fulgor-solar",
    nome: "Fulgor Solar",
    godId: "azgher",
    description:
      "Você recebe redução de frio e trevas 5. Quando é alvo de um ataque, pode gastar 1 PM para emitir um clarão solar que deixa o atacante ofuscado por uma rodada.",
    grants: [
      { type: "resistance", damageType: "frio", value: 5 },
      { type: "resistance", damageType: "trevas", value: 5 },
      { type: "ability", abilityId: "azgher-fulgor-solar" },
    ],
  },
  {
    id: "azgher-habitante-do-deserto",
    nome: "Habitante do Deserto",
    godId: "azgher",
    description:
      "Você recebe redução de fogo 10 e pode pagar 1 PM para criar água pura e potável suficiente para um odre.",
    grants: [
      { type: "resistance", damageType: "fogo", value: 10 },
      { type: "ability", abilityId: "azgher-habitante-do-deserto" },
    ],
  },
  {
    id: "azgher-inimigo-de-tenebra",
    nome: "Inimigo de Tenebra",
    godId: "azgher",
    description:
      "Seus ataques e habilidades causam +1d6 pontos de dano contra mortos-vivos. Quando usa um efeito que gera luz, o alcance da iluminação dobra.",
    grants: [{ type: "ability", abilityId: "azgher-inimigo-de-tenebra" }],
  },

  // ─── Hyninn (Trapaça) ──────────────────────────────────────
  {
    id: "hyninn-apostar-com-o-trapaceiro",
    nome: "Apostar com o Trapaceiro",
    godId: "hyninn",
    description:
      "Quando faz um teste de perícia, pode gastar 1 PM para apostar com Hyninn: você e o mestre rolam 1d20 (o dele em segredo) e você escolhe qual resultado usar.",
    grants: [{ type: "ability", abilityId: "hyninn-apostar-com-o-trapaceiro" }],
  },
  {
    id: "hyninn-farsa-do-fingidor",
    nome: "Farsa do Fingidor",
    godId: "hyninn",
    description:
      "Você aprende e pode lançar Criar Ilusão. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "criar-ilusao", divine: true, bonusKnown: 1 }],
  },
  {
    id: "hyninn-forma-de-macaco",
    nome: "Forma de Macaco",
    godId: "hyninn",
    description:
      "Você pode gastar uma ação completa e 2 PM para virar um macaco (tamanho Minúsculo: +5 Furtividade/–5 manobra, deslocamento de escalar 9m). Equipamento some até você voltar ao normal. Dura indefinidamente até atacar, lançar magia ou sofrer dano.",
    grants: [{ type: "ability", abilityId: "hyninn-forma-de-macaco" }],
  },
  {
    id: "hyninn-golpista-divino",
    nome: "Golpista Divino",
    godId: "hyninn",
    description: "Você recebe +2 em Enganação, Jogatina e Ladinagem.",
    grants: [
      { type: "skillBonus", skill: "Enganação", value: 2 },
      { type: "skillBonus", skill: "Jogatina", value: 2 },
      { type: "skillBonus", skill: "Ladinagem", value: 2 },
    ],
  },

  // ─── Kallyadranoch (Dragões) ──────────────────────────────────────
  {
    id: "kallyadranoch-aura-de-medo",
    nome: "Aura de Medo",
    godId: "kallyadranoch",
    description:
      "Você pode gastar 2 PM para gerar uma aura de medo (alcance curto, até o fim da cena). Inimigos que entrem fazem Vontade (CD Car) ou ficam abalados até o fim da cena; sucesso dá imunidade por um dia.",
    grants: [{ type: "ability", abilityId: "kallyadranoch-aura-de-medo" }],
  },
  {
    id: "kallyadranoch-escamas-dracronicas",
    nome: "Escamas Dracônicas",
    godId: "kallyadranoch",
    description: "Você recebe +2 na Defesa e em Fortitude.",
    grants: [
      { type: "defense", value: 2 },
      { type: "skillBonus", skill: "Fortitude", value: 2 },
    ],
  },
  {
    id: "kallyadranoch-servos-do-dragao",
    nome: "Servos do Dragão",
    godId: "kallyadranoch",
    description:
      "Você pode gastar uma ação completa e 2 PM para invocar 2d4+1 kobolds em alcance curto (For –1, Des 2, 1 PV, sem Defesa/testes de resistência). Desaparecem ao morrer ou no fim da cena.",
    grants: [{ type: "ability", abilityId: "kallyadranoch-servos-do-dragao" }],
  },

  // ─── Khalmyr (Justiça) ──────────────────────────────────────
  {
    id: "khalmyr-dom-da-verdade",
    nome: "Dom da Verdade",
    godId: "khalmyr",
    description:
      "Você pode pagar 2 PM para receber +5 em testes de Intuição, e em Percepção contra Enganação e Furtividade, até o fim da cena.",
    grants: [{ type: "ability", abilityId: "khalmyr-dom-da-verdade" }],
  },
  {
    id: "khalmyr-espada-justiceira",
    nome: "Espada Justiceira",
    godId: "khalmyr",
    description:
      "Você pode gastar 1 PM para encantar sua espada (ou outra arma corpo a corpo de corte empunhada): dano aumentado em um passo até o fim da cena.",
    grants: [{ type: "ability", abilityId: "khalmyr-espada-justiceira" }],
  },
  {
    id: "khalmyr-reparar-injustica",
    nome: "Reparar Injustiça",
    godId: "khalmyr",
    description:
      "Uma vez por rodada, quando um oponente em alcance curto acerta você ou um aliado, pode gastar 2 PM para fazê-lo repetir o ataque, usando o pior resultado.",
    grants: [{ type: "ability", abilityId: "khalmyr-reparar-injustica" }],
  },

  // ─── Lena (Vida) ──────────────────────────────────────
  {
    id: "lena-aura-restauradora",
    nome: "Aura Restauradora",
    godId: "lena",
    description:
      "Efeitos de cura usados por você e aliados em alcance curto recuperam +1 PV por dado.",
    grants: [{ type: "ability", abilityId: "lena-aura-restauradora" }],
  },
  {
    id: "lena-cura-gentil",
    nome: "Cura Gentil",
    godId: "lena",
    description: "Você soma seu Carisma aos PV restaurados por suas habilidades mágicas de cura.",
    grants: [{ type: "ability", abilityId: "lena-cura-gentil" }],
  },
  {
    id: "lena-curandeira-perfeita",
    nome: "Curandeira Perfeita",
    godId: "lena",
    description:
      "Você sempre pode escolher 10 em testes de Cura e não sofre penalidade por usá-la sem maleta de medicamentos (+2, ou +5 se ela for aprimorada).",
    grants: [{ type: "ability", abilityId: "lena-curandeira-perfeita" }],
  },

  // ─── Lin-Wu (Samurai) ──────────────────────────────────────
  {
    id: "linwu-kiai-divino",
    nome: "Kiai Divino",
    godId: "lin-wu",
    description:
      "Uma vez por rodada, ao fazer um ataque corpo a corpo, pode pagar 3 PM: se acertar, causa dano máximo sem rolar dados.",
    grants: [{ type: "ability", abilityId: "linwu-kiai-divino" }],
  },
  {
    id: "linwu-mente-vazia",
    nome: "Mente Vazia",
    godId: "lin-wu",
    description: "Você recebe +2 em Iniciativa, Percepção e Vontade.",
    grants: [
      { type: "skillBonus", skill: "Iniciativa", value: 2 },
      { type: "skillBonus", skill: "Percepção", value: 2 },
      { type: "skillBonus", skill: "Vontade", value: 2 },
    ],
  },
  {
    id: "linwu-tradicao-de-linwu",
    nome: "Tradição de Lin-Wu",
    godId: "lin-wu",
    description:
      "Você considera a katana uma arma simples e, se proficiente em armas marciais, recebe +1 na margem de ameaça com ela.",
    // +1 margem de ameaça é condicionado a "proficiente em armas marciais" —
    // não gated (mesma lacuna de outras condições intrínsecas ainda não
    // registradas em lib/engine/conditions.ts).
    grants: [
      { type: "weaponCategory", weapons: ["katana"], treatAs: "simples" },
      { type: "critModifier", rangeBonus: 1, weaponGroup: "katana" },
    ],
  },

  // ─── Marah (Paz) ──────────────────────────────────────
  {
    id: "marah-aura-de-paz",
    nome: "Aura de Paz",
    godId: "marah",
    description:
      "Você pode gastar 2 PM para gerar uma aura de paz (alcance curto, uma cena). Inimigos que tentem ação hostil contra você fazem Vontade (CD Car) ou perdem a ação; sucesso dá imunidade por um dia.",
    grants: [{ type: "ability", abilityId: "marah-aura-de-paz" }],
  },
  {
    id: "marah-dom-da-esperanca",
    nome: "Dom da Esperança",
    godId: "marah",
    description:
      "Você soma sua Sabedoria em seus PV em vez de Constituição, e se torna imune às condições alquebrado, esmorecido e frustrado.",
    grants: [
      { type: "attributeSwap", scope: { kind: "pv" }, from: "con", to: "wis" },
      // ponytail: imunidade a alquebrado/esmorecido/frustrado — sem grant de condição; flag.
      { type: "ability", abilityId: "marah-dom-da-esperanca" },
    ],
  },
  {
    id: "marah-palavras-de-bondade",
    nome: "Palavras de Bondade",
    godId: "marah",
    description:
      "Você aprende e pode lançar Enfeitiçar. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "enfeiticar", divine: true, bonusKnown: 1 }],
  },
  {
    id: "marah-talento-artistico",
    nome: "Talento Artístico",
    godId: "marah",
    description: "Você recebe +2 em Acrobacia, Atuação e Diplomacia.",
    grants: [
      { type: "skillBonus", skill: "Acrobacia", value: 2 },
      { type: "skillBonus", skill: "Atuação", value: 2 },
      { type: "skillBonus", skill: "Diplomacia", value: 2 },
    ],
  },

  // ─── Megalokk (Monstros) ──────────────────────────────────────
  {
    id: "megalokk-urro-divino",
    nome: "Urro Divino",
    godId: "megalokk",
    description:
      "Quando faz um ataque ou lança uma magia, pode pagar 1 PM para somar sua Constituição (mínimo +1) à rolagem de dano.",
    grants: [{ type: "damageBonus", source: { attr: "con" } }],
  },
  {
    id: "megalokk-voz-dos-monstros",
    nome: "Voz dos Monstros",
    godId: "megalokk",
    description:
      "Você conhece os idiomas de todos os monstros inteligentes e pode se comunicar com monstros não inteligentes (Int –4 ou menor), como Voz Divina.",
    // ponytail: "como Voz Divina" é comparação de sabor (explica o efeito),
    // não concede a magia Voz Divina em si — fica como flag.
    grants: [{ type: "ability", abilityId: "megalokk-voz-dos-monstros" }],
  },

  // ─── Nimb (Caos) ──────────────────────────────────────
  {
    id: "nimb-poder-oculto",
    nome: "Poder Oculto",
    godId: "nimb",
    description:
      "Você pode gastar uma ação de movimento e 2 PM para receber +2 em Força, Destreza ou Constituição (1d6: 1-2/3-4/5-6) até o fim da cena. Pode usar várias vezes; bônus no mesmo atributo não acumula.",
    grants: [{ type: "ability", abilityId: "nimb-poder-oculto" }],
  },
  {
    id: "nimb-sorte-dos-loucos",
    nome: "Sorte dos Loucos",
    godId: "nimb",
    description:
      "Você pode pagar 1 PM para rolar novamente um teste recém realizado. Se ainda assim falhar, perde 1d6 PM.",
    grants: [{ type: "ability", abilityId: "nimb-sorte-dos-loucos" }],
  },
  {
    id: "nimb-transmissao-da-loucura",
    nome: "Transmissão da Loucura",
    godId: "nimb",
    description:
      "Você pode lançar Sussurros Insanos (CD Car). Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "sussurros-insanos", divine: true, bonusKnown: 1, castingAttr: "cha" }],
  },

  // ─── Oceano (Mares) ──────────────────────────────────────
  {
    id: "oceano-anfibio",
    nome: "Anfíbio",
    godId: "oceano",
    description:
      "Você pode respirar embaixo d'água e adquire deslocamento de natação igual a seu deslocamento terrestre.",
    grants: [{ type: "ability", abilityId: "oceano-anfibio" }],
  },
  {
    id: "oceano-arsenal-das-profundezas",
    nome: "Arsenal das Profundezas",
    godId: "oceano",
    description:
      "Você recebe +2 nas rolagens de dano com azagaias, lanças e tridentes e seu multiplicador de crítico com essas armas aumenta em +1.",
    grants: [
      { type: "damageBonus", source: { flat: 2 }, weaponGroup: "azagaias-lancas-tridentes" },
      { type: "critModifier", multiplierBonus: 1, weaponGroup: "azagaias-lancas-tridentes" },
    ],
  },
  {
    id: "oceano-mestre-dos-mares",
    nome: "Mestre dos Mares",
    godId: "oceano",
    description:
      "Você pode falar com animais aquáticos (como Voz Divina) e aprende e pode lançar Acalmar Animal, mas só contra criaturas aquáticas. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    // ponytail: mesma decisão de allihanna-voz-da-natureza — "só contra
    // criaturas aquáticas" não é imposto pelo engine (subconjunto do alvo
    // normal "1 animal" da magia).
    grants: [
      { type: "ability", abilityId: "oceano-mestre-dos-mares" },
      { type: "spell", spellId: "acalmar-animal", divine: true, bonusKnown: 1 },
    ],
  },
  {
    id: "oceano-sopro-do-mar",
    nome: "Sopro do Mar",
    godId: "oceano",
    description:
      "Você pode gastar uma ação padrão e 1 PM para soprar vento marinho em cone de 6m: 2d6 de dano de frio (Reflexos CD Sab reduz à metade). Pode aprender Sopro das Uivantes como magia divina (custo –1 PM).",
    // ponytail: fica como flag — "pode aprender" é escolha opcional do
    // jogador (≠ bonusKnown automático) e o desconto de –1 PM não tem
    // resolvedor (pmCostReduction hoje só é coletado, nunca aplicado — ver
    // TODO em powers/magic.ts:foco-em-magia). Converter só a parte "pode
    // aprender" pra spellAccess não adicionaria comportamento real.
    grants: [{ type: "ability", abilityId: "oceano-sopro-do-mar" }],
  },

  // ─── Sszzaas (Traição) ──────────────────────────────────────
  {
    id: "sszzaas-astucia-da-serpente",
    nome: "Astúcia da Serpente",
    godId: "sszzaas",
    description: "Você recebe +2 em Enganação, Furtividade e Intuição.",
    grants: [
      { type: "skillBonus", skill: "Enganação", value: 2 },
      { type: "skillBonus", skill: "Furtividade", value: 2 },
      { type: "skillBonus", skill: "Intuição", value: 2 },
    ],
  },
  {
    id: "sszzaas-familiar-ofidico",
    nome: "Familiar Ofídico",
    godId: "sszzaas",
    description: "Você recebe um familiar cobra que não conta em seu limite de parceiros.",
    grants: [{ type: "ability", abilityId: "sszzaas-familiar-ofidico" }],
  },
  {
    id: "sszzaas-presas-venenosas",
    nome: "Presas Venenosas",
    godId: "sszzaas",
    description:
      "Você pode gastar uma ação de movimento e 1 PM para envenenar uma arma corpo a corpo empunhada: em caso de acerto, causa perda de 1d12 PV. Dura até atingir uma criatura ou até o fim da cena.",
    grants: [{ type: "ability", abilityId: "sszzaas-presas-venenosas" }],
  },
  {
    id: "sszzaas-sangue-ofidico",
    nome: "Sangue Ofídico",
    godId: "sszzaas",
    description: "Você recebe resistência a veneno +5 e a CD para resistir aos seus venenos aumenta em +2.",
    // ponytail: "CD dos seus venenos +2" sem grant type (CD de veneno não é
    // rastreada); fica só na flag. A resistência a veneno é numérica direta.
    grants: [
      { type: "resistance", damageType: "veneno", value: 5 },
      { type: "ability", abilityId: "sszzaas-sangue-ofidico" },
    ],
  },

  // ─── Tanna-Toh (Conhecimento) ──────────────────────────────────────
  {
    id: "tannatoh-conhecimento-enciclopedico",
    nome: "Conhecimento Enciclopédico",
    godId: "tanna-toh",
    description: "Você se torna treinado em duas perícias baseadas em Inteligência a sua escolha.",
    grants: [
      {
        type: "choice",
        choiceId: "tannatoh-conhecimento-enciclopedico:pericias",
        pick: 2,
        options: [],
        query: { entity: "skill" },
      },
    ],
  },
  {
    id: "tannatoh-mente-analitica",
    nome: "Mente Analítica",
    godId: "tanna-toh",
    description: "Você recebe +2 em Intuição, Investigação e Vontade.",
    grants: [
      { type: "skillBonus", skill: "Intuição", value: 2 },
      { type: "skillBonus", skill: "Investigação", value: 2 },
      { type: "skillBonus", skill: "Vontade", value: 2 },
    ],
  },
  {
    id: "tannatoh-pesquisa-abencoada",
    nome: "Pesquisa Abençoada",
    godId: "tanna-toh",
    description:
      "Passando uma hora pesquisando, você pode rolar novamente um teste de perícia INT/SAB feito desde a última cena. Bônus de +2 (biblioteca pequena) ou +5 (templo/universidade) se tiver acesso a mais livros.",
    grants: [{ type: "ability", abilityId: "tannatoh-pesquisa-abencoada" }],
  },
  {
    id: "tannatoh-voz-da-civilizacao",
    nome: "Voz da Civilização",
    godId: "tanna-toh",
    description: "Você está sempre sob efeito de Compreensão.",
    // "Sempre sob efeito" (permanente) ≠ "aprende e pode lançar" (as demais
    // deste padrão) — modelado como a magia concedida, mais próxima disponível.
    grants: [{ type: "spell", spellId: "compreensao", divine: true, bonusKnown: 1 }],
  },

  // ─── Tenebra (Trevas) ──────────────────────────────────────
  {
    id: "tenebra-caricia-sombria",
    nome: "Carícia Sombria",
    godId: "tenebra",
    description:
      "Você pode gastar 1 PM e ação padrão para tocar uma criatura em alcance corpo a corpo: 2d6 de dano de trevas (Fortitude CD Sab reduz à metade); você recupera PV igual à metade do dano causado. Pode aprender Toque Vampírico como magia divina (custo –1 PM).",
    // ponytail: mesmo motivo de oceano-sopro-do-mar — "pode aprender" é
    // opcional e o desconto de PM não é aplicado por nenhum resolvedor.
    grants: [{ type: "ability", abilityId: "tenebra-caricia-sombria" }],
  },
  {
    id: "tenebra-manto-da-penumbra",
    nome: "Manto da Penumbra",
    godId: "tenebra",
    description:
      "Você aprende e pode lançar Escuridão. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "escuridao", divine: true, bonusKnown: 1 }],
  },
  {
    id: "tenebra-visao-nas-trevas",
    nome: "Visão nas Trevas",
    godId: "tenebra",
    description: "Você enxerga perfeitamente no escuro, incluindo em magias de escuridão.",
    grants: [{ type: "sense", sense: "darkvision", range: 18 }],
  },
  {
    id: "tenebra-zumbificar",
    nome: "Zumbificar",
    godId: "tenebra",
    description:
      "Você pode gastar uma ação completa e 3 PM para reanimar o cadáver de uma criatura Pequena ou Média adjacente por um dia (aliado iniciante à sua escolha entre combatente/fortão/guardião). Ao sofrer dano, pode sacrificá-lo para sofrer só metade.",
    grants: [{ type: "ability", abilityId: "tenebra-zumbificar" }],
  },

  // ─── Thwor (Goblinoides) ──────────────────────────────────────
  {
    id: "thwor-furia-divina",
    nome: "Fúria Divina",
    godId: "thwor",
    description:
      "Você pode gastar 2 PM para invocar fúria selvagem: até o fim da cena, +2 em ataques e dano corpo a corpo, mas não pode usar Furtividade nem lançar magias. Combinado com Fúria (Bárbaro), a fúria também dura a cena inteira.",
    grants: [{ type: "ability", abilityId: "thwor-furia-divina" }],
  },
  {
    id: "thwor-tropas-duyshidakk",
    nome: "Tropas Duyshidakk",
    godId: "thwor",
    description:
      "Você pode gastar uma ação completa e 2 PM para invocar 1d4+1 goblinoides em alcance curto (For 1, Des 2, 1 PV, sem Defesa/testes de resistência). Desaparecem ao morrer ou no fim da cena.",
    grants: [{ type: "ability", abilityId: "thwor-tropas-duyshidakk" }],
  },

  // ─── Thyatis (Ressurreição) ──────────────────────────────────────
  {
    id: "thyatis-dom-da-imortalidade",
    nome: "Dom da Imortalidade",
    godId: "thyatis",
    description:
      "Você é imortal: sempre que morre, não importa o motivo, volta à vida após 3d6 dias. Apenas paladinos podem escolher este poder. Um personagem pode ter Dom da Imortalidade ou Dom da Ressurreição, mas não ambos.",
    grants: [{ type: "ability", abilityId: "thyatis-dom-da-imortalidade" }],
    excludes: ["thyatis-dom-da-ressurreicao"],
  },
  {
    id: "thyatis-dom-da-profecia",
    nome: "Dom da Profecia",
    godId: "thyatis",
    description:
      "Você pode lançar Augúrio. Caso aprenda novamente essa magia, seu custo diminui em –1 PM. Também pode gastar 2 PM para +2 em um teste.",
    // ponytail: "+2 em um teste por 2 PM" fica como flag (ativação sem home
    // no Grant hoje — mesmo gap dos poderes ativos, ver poderes-gaps-engine.md).
    grants: [
      { type: "ability", abilityId: "thyatis-dom-da-profecia" },
      { type: "spell", spellId: "augurio", divine: true, bonusKnown: 1 },
    ],
  },
  {
    id: "thyatis-dom-da-ressurreicao",
    nome: "Dom da Ressurreição",
    godId: "thyatis",
    description:
      "Você pode gastar uma ação completa e todos os PM (mínimo 1) para tocar o corpo de uma criatura morta há menos de um ano e ressuscitá-la (1 PV, 0 PM, perde 1 de Constituição permanente). Só pode ser usado uma vez em cada criatura. Apenas clérigos. Não pode ter também Dom da Imortalidade.",
    grants: [{ type: "ability", abilityId: "thyatis-dom-da-ressurreicao" }],
    excludes: ["thyatis-dom-da-imortalidade"],
  },

  // ─── Valkaria (Ambição) ──────────────────────────────────────
  {
    id: "valkaria-liberdade-divina",
    nome: "Liberdade Divina",
    godId: "valkaria",
    description:
      "Você pode gastar 2 PM e uma reação para lançar Libertação com alcance pessoal e duração de 1 rodada.",
    // ponytail: fica como flag — não é "aprender e lançar a magia normal"
    // (Libertação de verdade é 4º círculo/10 PM, ação padrão); aqui é uma
    // versão própria (2 PM fixo, reação, alcance/duração trocados). Um
    // grant `spell` normal misrepresentaria o custo e a execução reais.
    grants: [{ type: "ability", abilityId: "valkaria-liberdade-divina" }],
  },

  // ─── Wynna (Magia) ──────────────────────────────────────
  {
    id: "wynna-bencao-do-mana",
    nome: "Bênção do Mana",
    godId: "wynna",
    description: "Você recebe +1 PM a cada nível ímpar.",
    // ponytail: "por nível ímpar" — Scaled não tem divisor/paridade; flag.
    grants: [{ type: "ability", abilityId: "wynna-bencao-do-mana" }],
  },
  {
    id: "wynna-centelha-magica",
    nome: "Centelha Mágica",
    godId: "wynna",
    description:
      "Escolha uma magia arcana ou divina de 1º círculo. Você aprende e pode lançar essa magia. Caso aprenda novamente essa magia, seu custo diminui em –1 PM.",
    grants: [
      {
        type: "choice",
        choiceId: "wynna-centelha-magica:magia",
        pick: 1,
        options: [],
        query: { entity: "spell", circle: 1 },
      },
    ],
  },
  {
    id: "wynna-escudo-magico",
    nome: "Escudo Mágico",
    godId: "wynna",
    description:
      "Quando lança uma magia, você recebe um bônus na Defesa igual ao círculo da magia lançada até o início do seu próximo turno.",
    grants: [{ type: "ability", abilityId: "wynna-escudo-magico" }],
  },
  {
    id: "wynna-teurgista-mistico",
    nome: "Teurgista Místico",
    godId: "wynna",
    description:
      "Até uma magia de cada círculo que você aprender poderá ser escolhida entre magias divinas (se arcano) ou arcanas (se divino). Pré-requisito: habilidade de classe Magias.",
    grants: [{ type: "ability", abilityId: "wynna-teurgista-mistico" }],
  },

  // ══════════════════════════════════════════════════════════
  // DEUSES DE ARTON — cap. 02, "Novos Poderes Concedidos"
  // ══════════════════════════════════════════════════════════
  // Mesma convenção do bloco do Livro Básico acima: bônus passivo e numérico
  // vira Grant de verdade; efeito ATIVO (custa PM/ação) delega para um
  // AbilityDef `type:"active"` em data/abilities.ts, para que os números só
  // entrem com o toggle ligado; o resto fica como flag com `ponytail:`.
  //
  // Os poderes marcados com **e** no livro (exigem símbolo sagrado) não
  // ganham campo próprio: o gate de símbolo já é global na devoção
  // (OptionVM.inactive / HolySymbolBanner).

  // ─── Compartilhados entre deuses ─────────────────────────
  {
    // Kallyadranoch, Megalokk
    id: "alimentar-se-do-pavor",
    nome: "Alimentar-se do Pavor",
    godId: "shared",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Quando uma criatura em alcance curto sob efeito de uma condição de medo morre, você recebe pontos de vida temporários iguais ao dobro do seu ND, que duram até o fim da cena.",
    // ponytail: PV temporário por gatilho de morte alheia — sem grant type.
    grants: [{ type: "ability", abilityId: "alimentar-se-do-pavor" }],
  },
  {
    // Thwor, Valkaria
    id: "alma-de-mudanca",
    nome: "Alma de Mudança",
    godId: "shared",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "No início de cada aventura, você pode trocar uma quantidade de poderes (limitada por sua Sabedoria) por poderes diferentes cujos pré-requisitos cumpra. Você não pode trocar este poder.",
    // ponytail: retreinar poderes entre aventuras é operação de ficha, não
    // efeito derivado — precisaria de um fluxo de edição próprio.
    grants: [{ type: "ability", abilityId: "alma-de-mudanca" }],
  },
  {
    // Lena, Marah
    id: "companheiro-celeste",
    nome: "Companheiro Celeste",
    godId: "shared",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você possui um luminar que o acompanha como um parceiro iniciante. Se perder esse luminar, pode receber outro com uma cerimônia que exige 1 dia e T$ 100 em oferendas.",
    // ponytail: parceiro é ficha à parte — o app modela um personagem.
    grants: [{ type: "ability", abilityId: "companheiro-celeste" }],
  },
  {
    // Azgher, Thyatis
    id: "imolacao-sagrada",
    nome: "Imolação Sagrada",
    godId: "shared",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você pode gastar uma ação padrão e 1 PM para cobrir seus braços com chamas com duração sustentada. Nesse estado, seus ataques corpo a corpo causam +1d6 pontos de dano de fogo.",
    grants: [{ type: "ability", abilityId: "imolacao-sagrada" }],
  },
  {
    // Khalmyr, Lin-Wu
    id: "jurista-divino",
    nome: "Jurista Divino",
    godId: "shared",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você pode usar Sabedoria para Nobreza (em vez de Inteligência) e pode usar essa perícia no lugar de Diplomacia e Intimidação.",
    // ponytail: a SUBSTITUIÇÃO de perícia (rolar Nobreza no lugar de
    // Diplomacia) não tem grant — attributeSwap troca o atributo, não a
    // perícia. A troca Int→Sab, essa é real.
    grants: [
      { type: "attributeSwap", scope: { kind: "skill", skill: "Nobreza" }, from: "int", to: "wis" },
      { type: "ability", abilityId: "jurista-divino" },
    ],
  },
  {
    // Lena, Thyatis
    id: "magia-piedosa",
    nome: "Magia Piedosa",
    godId: "shared",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Quando lança uma magia que causa dano, você pode fazer com que ela cause dano não letal.",
    grants: [{ type: "ability", abilityId: "magia-piedosa" }],
  },
  {
    // Hyninn, Nimb
    id: "o-dobro-ou-nada",
    nome: "O Dobro ou Nada",
    godId: "shared",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Quando usa uma habilidade com custo em PM, você pode pagar o dobro desse custo para aumentar a CD da habilidade em +5. Se pelo menos um alvo passar no teste de resistência, você fica alquebrado. Não vale para magias, incluindo simuladas.",
    grants: [{ type: "ability", abilityId: "o-dobro-ou-nada" }],
  },
  {
    // Allihanna, Azgher
    id: "o-sol-que-nos-aquece",
    nome: "O Sol que nos Aquece",
    godId: "shared",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você pode gastar uma ação padrão e 2 PM para projetar uma aura de luz solar em um raio de 6m. Na área, habilidades mágicas de fogo, luz e de plantas custam –1 PM (cumulativo) e criaturas com sensibilidade a luz e mortos-vivos ficam vulneráveis.",
    // ponytail: a redução de PM vale na ÁREA, para todos — pmCostReduction é
    // do próprio personagem e não conhece escopo espacial.
    grants: [{ type: "ability", abilityId: "o-sol-que-nos-aquece" }],
  },
  {
    // Kallyadranoch, Megalokk, Thwor
    id: "terror-profundo",
    nome: "Terror Profundo",
    godId: "shared",
    supplementSource: DEUSES_DE_ARTON,
    description: "Você recebe +2 em Intimidação e na CD de seus efeitos de medo.",
    // ponytail: "+2 na CD dos seus efeitos de medo" — a ficha calcula CD de
    // habilidade por atributo, sem um bucket por TIPO de efeito.
    grants: [
      { type: "skillBonus", skill: "Intimidação", value: 2 },
      { type: "ability", abilityId: "terror-profundo" },
    ],
  },

  // ─── Aharadak ────────────────────────────────────────────
  {
    id: "aharadak-corromper-equipamento",
    nome: "Corromper Equipamento",
    godId: "aharadak",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você pode gastar 2 PM para cobrir uma arma, escudo ou esotérico que esteja empunhando com carapaça quitinosa. Até o fim da cena, o item recebe os benefícios de matéria vermelha, cumulativo com outros materiais especiais. Em arma produzida com Armamento Aberrante, custa –1 PM.",
    // ponytail: aplicar material especial a um item em runtime — o inventário
    // não tem camada de "material temporário".
    grants: [{ type: "ability", abilityId: "aharadak-corromper-equipamento" }],
  },
  {
    id: "aharadak-espalhar-a-corrupcao",
    nome: "Espalhar a Corrupção",
    godId: "aharadak",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Ao chegar em uma comunidade, você pode gastar um dia e testar Religião (CD 20). Se passar, a categoria de atitude das pessoas da área umas em relação às outras piora em um passo por uma semana ou até você partir.",
    grants: [{ type: "ability", abilityId: "aharadak-espalhar-a-corrupcao" }],
  },
  {
    id: "aharadak-jubilo-na-dor",
    nome: "Júbilo na Dor",
    godId: "aharadak",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Quando causa ou sofre dano, você recebe redução de dano 1. Esse efeito é cumulativo e limitado por sua Sabedoria, e termina se você passar 1 rodada sem causar ou sofrer dano.",
    // ponytail: RD que SOBE a cada gatilho e zera fora de combate — número
    // dinâmico de rodada, não valor de ficha.
    grants: [{ type: "ability", abilityId: "aharadak-jubilo-na-dor" }],
  },
  {
    id: "aharadak-mediador-da-tempestade",
    nome: "Mediador da Tempestade",
    godId: "aharadak",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você pode se comunicar com lefeu inteligentes (Int –3 ou maior) livremente e recebe +5 em testes de Diplomacia e Intuição com criaturas da Tormenta e devotos de Aharadak.",
    grants: [
      {
        type: "conditional",
        when: "alvo-da-tormenta",
        grants: [
          { type: "skillBonus", skill: "Diplomacia", value: 5 },
          { type: "skillBonus", skill: "Intuição", value: 5 },
        ],
      },
      { type: "ability", abilityId: "aharadak-mediador-da-tempestade" },
    ],
  },

  // ─── Allihanna ───────────────────────────────────────────
  {
    id: "allihanna-companheiro-silvestre",
    nome: "Companheiro Silvestre",
    godId: "allihanna",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você possui um espírito da natureza que o acompanha como um parceiro perseguidor iniciante. Se perder esse parceiro, pode receber outro com uma cerimônia que exige 1 dia e T$ 100 em oferendas.",
    grants: [{ type: "ability", abilityId: "allihanna-companheiro-silvestre" }],
  },
  {
    id: "allihanna-espirito-animal",
    nome: "Espírito Animal",
    godId: "allihanna",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Ação de movimento e 2 PM: até o fim da cena você não pode ser flanqueado, recebe 10 PV temporários e uma arma natural (1d6, crítico x2). PM adicionais, limitados pela Sabedoria, dão +5 PV temporários cada.",
    grants: [{ type: "ability", abilityId: "allihanna-espirito-animal" }],
  },
  {
    id: "allihanna-estouro-da-trobada",
    nome: "Estouro da Trobada",
    godId: "allihanna",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Ação completa e 2 PM: convoca uma manada Enorme de trobos em alcance curto, com duração sustentada. Uma ação de movimento a desloca 12m em linha reta; criaturas atropeladas sofrem 3d6 de impacto e ficam caídas (Fort CD Sab reduz à metade e evita).",
    grants: [{ type: "ability", abilityId: "allihanna-estouro-da-trobada" }],
  },
  {
    id: "allihanna-trilha-desimpedida",
    nome: "Trilha Desimpedida",
    godId: "allihanna",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você aprende e pode lançar a magia Caminhos da Natureza. Se já souber essa magia, o custo dela diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "caminhos-da-natureza", divine: true, bonusKnown: 1 }],
  },

  // ─── Arsenal ─────────────────────────────────────────────
  {
    id: "arsenal-armas-da-destruicao",
    nome: "Armas da Destruição",
    godId: "arsenal",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você recebe +1 nas rolagens de dano e no multiplicador de crítico com armas nas quais é proficiente.",
    // ponytail: "nas quais é proficiente" não é checado — mesma lacuna já
    // aceita em armas-da-ambicao e linwu-tradicao-de-linwu.
    grants: [
      { type: "damageBonus", source: { flat: 1 } },
      { type: "critModifier", multiplierBonus: 1 },
    ],
  },
  {
    id: "arsenal-expurgar-a-derrota",
    nome: "Expurgar a Derrota",
    godId: "arsenal",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Com 0 PM, você pode gastar pontos de vida no lugar de mana, à taxa de 3 PV por 1 PM. Não pode reduzir seus PV a 0 assim, e esses PV só voltam com descanso.",
    grants: [{ type: "ability", abilityId: "arsenal-expurgar-a-derrota" }],
  },
  {
    id: "arsenal-ferramentas-da-guerra",
    nome: "Ferramentas da Guerra",
    godId: "arsenal",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Uma vez por dia, gasta 1 hora e T$ 10 por item para abençoar itens (quantidade limitada pela Sabedoria) por 1 dia: armas dão +2 em rolagens de dano; armaduras e escudos dão RD 2. Se o portador for derrotado em combate, o item é destruído.",
    // ponytail: bênção temporária em itens de terceiros, com quantidade
    // escolhida por dia — não é bônus do personagem.
    grants: [{ type: "ability", abilityId: "arsenal-ferramentas-da-guerra" }],
  },
  {
    id: "arsenal-vitoria-a-qualquer-custo",
    nome: "Vitória a Qualquer Custo",
    godId: "arsenal",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Quando faz um teste de ataque, de resistência ou de Guerra, você pode gastar 2 PM para rolar novamente esse teste. Pode repetir no mesmo teste, mas cada novo uso custa +1 PM.",
    grants: [{ type: "ability", abilityId: "arsenal-vitoria-a-qualquer-custo" }],
  },

  // ─── Azgher ──────────────────────────────────────────────
  {
    id: "azgher-proeminencia-solar",
    nome: "Proeminência Solar",
    godId: "azgher",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Suas magias que causam dano de fogo e têm teste de resistência recebem o aprimoramento: +1 PM, criaturas que falharem ficam em chamas e lentas até apagarem as chamas.",
    grants: [{ type: "ability", abilityId: "azgher-proeminencia-solar" }],
  },
  {
    id: "azgher-resplendor-divino",
    nome: "Resplendor Divino",
    godId: "azgher",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "2 PM: aura de luz solar de 9m de raio até o fim da cena. Além dos efeitos de exposição à luz, criaturas na aura perdem toda camuflagem por escuridão.",
    grants: [{ type: "ability", abilityId: "azgher-resplendor-divino" }],
  },

  // ─── Hyninn ──────────────────────────────────────────────
  {
    id: "hyninn-a-ferramenta-certa",
    nome: "A Ferramenta Certa",
    godId: "hyninn",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "1 PM: faz uma ferramenta ou equipamento de aventura de até T$ 400 aparecer na sua mão ou em espaço adjacente. O item dura até o fim da cena, ou até deixar sua posse.",
    // ponytail: item CONJURADO e temporário — `item`/`itemChoice` colocam a
    // coisa no inventário para sempre, o que seria pior que a lacuna.
    grants: [{ type: "ability", abilityId: "hyninn-a-ferramenta-certa" }],
  },
  {
    id: "hyninn-armadilha-divina",
    nome: "Armadilha Divina",
    godId: "hyninn",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você recebe um poder de Armadilha do caçador a sua escolha. Por ser criada com energia divina, essa armadilha pode ser preparada em locais sem os materiais propícios.",
    // ponytail: a escolha aponta para os poderes de Armadilha do caçador, que
    // o catálogo ainda não tem — um `choice` com query vazia travaria a ficha.
    grants: [{ type: "ability", abilityId: "hyninn-armadilha-divina" }],
  },
  {
    id: "hyninn-dom-da-furtividade",
    nome: "Dom da Furtividade",
    godId: "hyninn",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você soma sua Sabedoria em Furtividade e, para você, lançar magias é pouco chamativo: a penalidade para se esconder após conjurar cai para –10.",
    grants: [
      { type: "skillBonus", skill: "Furtividade", value: { attr: "wis" } },
      { type: "ability", abilityId: "hyninn-dom-da-furtividade" },
    ],
  },

  // ─── Kallyadranoch ───────────────────────────────────────
  {
    id: "kallyadranoch-baforada-draconica",
    nome: "Baforada Dracônica",
    godId: "kallyadranoch",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Escolha um elemento entre ácido, eletricidade, fogo, frio, luz ou trevas (definitivo). Uma vez por rodada, gasta PM (limitados pela Constituição) para um sopro em alcance curto: 1d10 de dano do tipo escolhido por PM (Reflexos CD Con reduz à metade). Recarga (movimento).",
    grants: [{ type: "ability", abilityId: "kallyadranoch-baforada-draconica" }],
  },
  {
    id: "kallyadranoch-poder-sem-limites",
    nome: "Poder sem Limites",
    godId: "kallyadranoch",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "A CD e os limites de PM de suas habilidades (exceto magias e habilidades que as simulem) aumentam em um valor igual ao seu patamar.",
    grants: [{ type: "ability", abilityId: "kallyadranoch-poder-sem-limites" }],
  },
  {
    id: "kallyadranoch-temor-arcano",
    nome: "Temor Arcano",
    godId: "kallyadranoch",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Quando um inimigo em alcance médio sob efeito de uma condição de medo falha em um teste de resistência contra uma de suas magias, você recebe 1 PM temporário cumulativo (máximo por cena igual ao seu nível).",
    grants: [{ type: "ability", abilityId: "kallyadranoch-temor-arcano" }],
  },

  // ─── Khalmyr ─────────────────────────────────────────────
  {
    id: "khalmyr-dom-da-vontade",
    nome: "Dom da Vontade",
    godId: "khalmyr",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você recebe +2 em Vontade e, uma vez por cena, quando passa em um teste de Vontade contra um efeito de um inimigo ou perigo, recebe 1d4 PM temporários.",
    grants: [
      { type: "skillBonus", skill: "Vontade", value: 2 },
      { type: "ability", abilityId: "khalmyr-dom-da-vontade" },
    ],
  },
  {
    id: "khalmyr-pilar-de-heredrimm",
    nome: "Pilar de Heredrimm",
    godId: "khalmyr",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "2 PM: +2 na Defesa e redução de dano 5 até o fim da cena ou até encerrar (ação livre). Enquanto ativo, seu deslocamento é reduzido à metade.",
    grants: [{ type: "ability", abilityId: "khalmyr-pilar-de-heredrimm" }],
  },
  {
    id: "khalmyr-quebrar-encanto",
    nome: "Quebrar Encanto",
    godId: "khalmyr",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você recebe +2 em testes de ataque para quebrar. Ao usar essa manobra, pode gastar 2 PM: se acertar, o item e seu portador sofrem o efeito de Dissipar Magia, usando o resultado do teste de quebrar como teste de Misticismo e CD.",
    grants: [
      { type: "maneuverBonus", maneuver: "quebrar", value: 2 },
      { type: "ability", abilityId: "khalmyr-quebrar-encanto" },
    ],
  },

  // ─── Lena ────────────────────────────────────────────────
  {
    id: "lena-curar-o-espirito",
    nome: "Curar o Espírito",
    godId: "lena",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Ação completa: inspira esperança em uma criatura que possa tocar. Teste de Carisma (CD 10); se passar, ela recupera 1d4+1 PM. Uma vez por dia por criatura.",
    grants: [{ type: "ability", abilityId: "lena-curar-o-espirito" }],
  },
  {
    id: "lena-transbordar-cura",
    nome: "Transbordar Cura",
    godId: "lena",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Quando você usa um efeito de cura, os pontos de vida excedentes viram pontos de vida temporários, até o dobro do nível do alvo.",
    // ponytail: excedente de cura vira PV temporário — o pipeline de cura
    // calcula o total curado, não o que sobrou do máximo do alvo.
    grants: [{ type: "ability", abilityId: "lena-transbordar-cura" }],
  },

  // ─── Lin-Wu ──────────────────────────────────────────────
  {
    id: "linwu-cerimonialista-divino",
    nome: "Cerimonialista Divino",
    godId: "lin-wu",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Uma vez por dia, gasta 1 hora numa cerimônia que afeta até 1 + seu Carisma criaturas por 1 dia. Teste de Religião com bônus igual ao Carisma; a cada 10 pontos do resultado, cada afetado recebe um dado de auxílio (+1d6, ou +1d8 com T$ 25 em oferendas) para gastar em testes.",
    grants: [{ type: "ability", abilityId: "linwu-cerimonialista-divino" }],
  },
  {
    id: "linwu-exaltar-honra",
    nome: "Exaltar Honra",
    godId: "lin-wu",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "2 PM: aura de honradez de 9m de raio até o fim da cena. Na área, devotos de Lin-Wu e personagens com código de conduta recebem +5 em Diplomacia e Nobreza, e todas as criaturas sofrem –5 em Enganação, Furtividade e Ladinagem.",
    grants: [{ type: "ability", abilityId: "linwu-exaltar-honra" }],
  },
  {
    id: "linwu-mestre-de-si",
    nome: "Mestre de Si",
    godId: "lin-wu",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você passa automaticamente no primeiro teste de Vontade contra um efeito de um inimigo que fizer a cada cena.",
    grants: [{ type: "ability", abilityId: "linwu-mestre-de-si" }],
  },
  {
    id: "linwu-saque-celestial",
    nome: "Saque Celestial",
    godId: "lin-wu",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "1 PM: saca ou guarda uma arma como ação livre. Se sacar e atacar corpo a corpo no mesmo turno, recebe +2 nesse ataque e seu dano aumenta em dois passos (uma vez por criatura por cena).",
    // ponytail: o bônus vale só no turno em que sacou a arma — condição de
    // turno, não estado de ficha; e o "uma vez por criatura por cena" não tem
    // contador. Fica flag inteiro para não somar sempre.
    grants: [{ type: "ability", abilityId: "linwu-saque-celestial" }],
  },

  // ─── Marah ───────────────────────────────────────────────
  {
    id: "marah-cancioneiro-da-esperanca",
    nome: "Cancioneiro da Esperança",
    godId: "marah",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Ação padrão e 2 PM: criaturas escolhidas (limitadas pelo Carisma) em alcance curto recebem +2 em testes (exceto ataque) e +3m de deslocamento até o fim da cena. A criatura perde os bônus se executar uma ação hostil.",
    // ponytail: o alvo são os ALIADOS — a ficha não modela buff concedido a
    // terceiros (o próprio devoto pode se incluir, mas o motor não tem como
    // separar isso de um bônus permanente).
    grants: [{ type: "ability", abilityId: "marah-cancioneiro-da-esperanca" }],
  },
  {
    id: "marah-discurso-conciliador",
    nome: "Discurso Conciliador",
    godId: "marah",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Ao testar Diplomacia para mudar atitude, você pode rolar dois dados e usar o melhor ou ambos (como se tivesse usado mudar atitude duas vezes). Se passar em ambos, as mudanças são cumulativas.",
    grants: [{ type: "ability", abilityId: "marah-discurso-conciliador" }],
  },
  {
    id: "marah-remorso-do-belicista",
    nome: "Remorso do Belicista",
    godId: "marah",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Uma vez por rodada, quando sofre dano de um inimigo, você pode gastar 1 PM para que ele sofra –2 cumulativo em testes de ataque e rolagens de dano até o fim da cena. Mental.",
    grants: [{ type: "ability", abilityId: "marah-remorso-do-belicista" }],
  },

  // ─── Megalokk ────────────────────────────────────────────
  {
    id: "megalokk-armas-da-selvageria",
    nome: "Armas da Selvageria",
    godId: "megalokk",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Para você, armas naturais são armas favoritas de Megalokk. Você recebe +2 em rolagens de dano com elas, pode usar Abençoar Arma nelas e, ao usar esse poder ou a magia Armamento da Natureza, aplica os benefícios a todas as suas armas naturais sem custo adicional.",
    grants: [
      { type: "damageBonus", source: { flat: 2 }, weaponGroup: "natural" },
      { type: "ability", abilityId: "megalokk-armas-da-selvageria" },
    ],
  },
  {
    id: "megalokk-chamado-monstruoso",
    nome: "Chamado Monstruoso",
    godId: "megalokk",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você aprende e pode lançar Conjurar Monstro, e pode lançar e sustentar essa magia sem violar suas Obrigações & Restrições. Se já souber essa magia, o custo dela diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "conjurar-monstro", divine: true, bonusKnown: 1 }],
  },

  // ─── Nimb ────────────────────────────────────────────────
  {
    id: "nimb-magia-caotica",
    nome: "Magia Caótica",
    godId: "nimb",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Quando lança uma magia, você pode gastar +2 PM. Se fizer isso, a CD para resistir a essa magia é calculada com 1d20 + seus modificadores, em vez de 10 + seus modificadores.",
    grants: [{ type: "ability", abilityId: "nimb-magia-caotica" }],
  },
  {
    id: "nimb-nimb",
    nome: "Nimb",
    godId: "nimb",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Ação padrão e 2 PM: gera uma habilidade única, rolando 1d6 para a área/alvo e 1d6 para o efeito na tabela do livro (de deixar criaturas verdes a curar 3d6 PV ou conceder Poder Oculto).",
    grants: [{ type: "ability", abilityId: "nimb-nimb" }],
  },
  {
    id: "nimb-so-os-loucos-sabem",
    nome: "Só os Loucos Sabem",
    godId: "nimb",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Role duas perícias na tabela aleatória: você se torna treinado nelas (ou recebe +3, se já for treinado). No começo de cada dia, pode gastar 3 PM para rolar novas perícias.",
    // ponytail: as perícias são ALEATÓRIAS e trocam a cada dia — um
    // `skillChoice` deixaria o jogador escolher, que é o oposto do poder.
    grants: [{ type: "ability", abilityId: "nimb-so-os-loucos-sabem" }],
  },

  // ─── Oceano ──────────────────────────────────────────────
  {
    id: "oceano-barreira-de-coral",
    nome: "Barreira de Coral",
    godId: "oceano",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Ação de movimento e 3 PM: até o fim da cena, +5 na Defesa e todo atacante corpo a corpo sofre 1d6 + sua Constituição de dano de perfuração (+1d6 por patamar acima de iniciante).",
    grants: [{ type: "ability", abilityId: "oceano-barreira-de-coral" }],
  },
  {
    id: "oceano-egide-dos-mares",
    nome: "Égide dos Mares",
    godId: "oceano",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você possui um espírito das águas que o acompanha como um parceiro guardião iniciante. Se perder esse parceiro, pode receber outro com uma cerimônia que exige 1 dia e T$ 100 em oferendas.",
    grants: [{ type: "ability", abilityId: "oceano-egide-dos-mares" }],
  },
  {
    id: "oceano-golpe-tempestuoso",
    nome: "Golpe Tempestuoso",
    godId: "oceano",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Quando acerta um ataque corpo a corpo, você pode gastar 2 PM: a criatura é empurrada 3m na direção que você escolher e fica desprevenida por 1 rodada.",
    grants: [{ type: "ability", abilityId: "oceano-golpe-tempestuoso" }],
  },
  {
    id: "oceano-mar-revolto",
    nome: "Mar Revolto",
    godId: "oceano",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "1 PM: aura de 6m de raio com duração sustentada. No início de seus turnos, criaturas a sua escolha na área devem passar em Acrobacia (CD Sab, +5 dentro da água) para não cair.",
    grants: [{ type: "ability", abilityId: "oceano-mar-revolto" }],
  },
  {
    id: "oceano-navegador-sagrado",
    nome: "Navegador Sagrado",
    godId: "oceano",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você pode usar Sabedoria para Pilotagem (em vez de Destreza) e, enquanto estiver em uma embarcação aquática, suas magias divinas custam –2 PM.",
    // ponytail: o –2 PM vale só a bordo — pmCostReduction não tem escopo
    // condicional (e `conditional` não expõe redução de custo).
    grants: [
      { type: "attributeSwap", scope: { kind: "skill", skill: "Pilotagem" }, from: "dex", to: "wis" },
      { type: "ability", abilityId: "oceano-navegador-sagrado" },
    ],
  },

  // ─── Sszzaas ─────────────────────────────────────────────
  {
    id: "sszzaas-dom-dos-segredos",
    nome: "Dom dos Segredos",
    godId: "sszzaas",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Ação padrão e 2 PM: teste de Carisma (CD 10, +2 por uso anterior no mesmo dia). Se passar, você aprende e pode lançar uma magia de 1º círculo até o fim da cena (atributo-chave Carisma ou seu atributo de conjuração).",
    // ponytail: a magia é escolhida NA HORA e dura uma cena — um `choice` a
    // fixaria na ficha para sempre.
    grants: [{ type: "ability", abilityId: "sszzaas-dom-dos-segredos" }],
  },
  {
    id: "sszzaas-magia-venenosa",
    nome: "Magia Venenosa",
    godId: "sszzaas",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Suas magias com resistência de Fortitude recebem o aprimoramento: +1 PM, criaturas que falharem perdem 1d12 PV por veneno, ou 1d6 se passarem na resistência.",
    grants: [{ type: "ability", abilityId: "sszzaas-magia-venenosa" }],
  },
  {
    id: "sszzaas-manto-ardiloso",
    nome: "Manto Ardiloso",
    godId: "sszzaas",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você aprende a magia Disfarce Ilusório (CD Car). Na primeira interação sob efeito dessa magia, recebe +10 no teste de Diplomacia para mudar a atitude do alvo. Se já souber essa magia, o custo dela diminui em –1 PM.",
    grants: [
      { type: "spell", spellId: "disfarce-ilusorio", divine: true, castingAttr: "cha", bonusKnown: 1 },
      { type: "ability", abilityId: "sszzaas-manto-ardiloso" },
    ],
  },
  {
    id: "sszzaas-mordida-de-vibora",
    nome: "Mordida de Víbora",
    godId: "sszzaas",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você recebe uma arma natural de mordida (dano 1d6, crítico x2, perfuração). Suas presas são retráteis e armazenam até 2 doses de veneno de contato. Uma vez por rodada, ao agredir com outra arma, pode gastar 1 PM para um ataque extra com a mordida e inocular uma dose.",
    grants: [
      { type: "naturalWeapon", name: "Mordida", damage: "1d6 perf", critMultiplier: 2 },
      { type: "ability", abilityId: "sszzaas-mordida-de-vibora" },
    ],
  },

  // ─── Tanna-Toh ───────────────────────────────────────────
  {
    id: "tanna-toh-biblioteca-divina",
    nome: "Biblioteca Divina",
    godId: "tanna-toh",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você recebe uma perícia treinada. A cada patamar de jogo acima de iniciante, recebe mais uma perícia treinada.",
    // ponytail: `choice.pick` é number, não Scaled — a perícia do 1º patamar é
    // real; as dos patamares seguintes ainda não abrem escolha sozinhas.
    grants: [
      { type: "choice", choiceId: "tanna-toh-biblioteca-divina", pick: 1, options: [], query: { entity: "skill" } },
      { type: "ability", abilityId: "tanna-toh-biblioteca-divina" },
    ],
  },
  {
    id: "tanna-toh-espirito-do-conhecimento",
    nome: "Espírito do Conhecimento",
    godId: "tanna-toh",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Ação padrão e 2 PM: invoca uma manifestação do saber (espírito Minúsculo, voo 6m, Defesa 15, 1 PV) em alcance curto. Você percebe o que ela percebe e pode lançar magias a partir dela. Desaparece quando morre ou no fim da cena.",
    grants: [{ type: "ability", abilityId: "tanna-toh-espirito-do-conhecimento" }],
  },
  {
    id: "tanna-toh-golpe-semantico",
    nome: "Golpe Semântico",
    godId: "tanna-toh",
    supplementSource: DEUSES_DE_ARTON,
    description: "Você pode substituir testes de Diplomacia e Intimidação por Conhecimento.",
    // ponytail: substituir uma PERÍCIA por outra não tem grant — attributeSwap
    // troca o atributo dentro da mesma perícia.
    grants: [{ type: "ability", abilityId: "tanna-toh-golpe-semantico" }],
  },
  {
    id: "tanna-toh-palavra-de-poder",
    nome: "Palavra de Poder",
    godId: "tanna-toh",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você aprende e pode lançar Comando. Se já souber essa magia, o custo dela diminui em –1 PM.",
    grants: [{ type: "spell", spellId: "comando", divine: true, bonusKnown: 1 }],
  },
  {
    id: "tanna-toh-perceber-farsas",
    nome: "Perceber Farsas",
    godId: "tanna-toh",
    supplementSource: DEUSES_DE_ARTON,
    description: "Você recebe +5 em Intuição e se torna imune a efeitos de ilusão.",
    // ponytail: imunidade a uma ESCOLA de efeito não tem grant type (mesma
    // lacuna de Coragem Total, imune a medo).
    grants: [
      { type: "skillBonus", skill: "Intuição", value: 5 },
      { type: "ability", abilityId: "tanna-toh-perceber-farsas" },
    ],
  },

  // ─── Tenebra ─────────────────────────────────────────────
  {
    id: "tenebra-adaga-noturna",
    nome: "Adaga Noturna",
    godId: "tenebra",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "1 PM: uma arma de perfuração que esteja usando causa +1d6 pontos de dano de frio até o fim da cena.",
    grants: [{ type: "ability", abilityId: "tenebra-adaga-noturna" }],
  },
  {
    id: "tenebra-armadura-de-ossos",
    nome: "Armadura de Ossos",
    godId: "tenebra",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Ação de movimento e 2 PM: +2 na Defesa e em Intimidação, e redução de corte, frio e trevas 5 até o fim da cena.",
    grants: [{ type: "ability", abilityId: "tenebra-armadura-de-ossos" }],
  },
  {
    id: "tenebra-passo-sombrio",
    nome: "Passo Sombrio",
    godId: "tenebra",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Uma vez por rodada, 2 PM para se teleportar a um espaço desocupado em alcance curto. Se você e o espaço estiverem sob escuridão, custa –1 PM. Não funciona se você estiver imóvel.",
    grants: [{ type: "ability", abilityId: "tenebra-passo-sombrio" }],
  },
  {
    id: "tenebra-toque-de-nao-vida",
    nome: "Toque de Não Vida",
    godId: "tenebra",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Ação de movimento e 2 PM: você ou uma criatura adjacente recebe 2d12 PV temporários (sempre os primeiros a serem perdidos) e camuflagem leve enquanto eles durarem.",
    grants: [{ type: "ability", abilityId: "tenebra-toque-de-nao-vida" }],
  },

  // ─── Thwor ───────────────────────────────────────────────
  {
    id: "thwor-o-futuro-que-vier-disso",
    nome: "O Futuro que Vier Disso",
    godId: "thwor",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Quando faz um teste, você pode rolar um dado a sua escolha (d4 a d20) e somar ao teste. O mestre recebe um dado igual, que pode gastar como penalidade em um teste seu até o fim da próxima sessão. Você não pode repetir até o mestre usar o dado dele.",
    grants: [{ type: "ability", abilityId: "thwor-o-futuro-que-vier-disso" }],
  },
  {
    id: "thwor-ushultt",
    nome: "Ushultt",
    godId: "thwor",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Escolha um aliado como seu ushultt. Em alcance curto um do outro, vocês recebem +2 em testes de ataque e rolagens de dano (+3 se o ushultt também for duyshidakk). Pode trocar de ushultt uma vez por aventura.",
    // ponytail: o bônus depende de um ALIADO em alcance — a ficha conhece um
    // personagem só (mesmo teto dos poderes de grupo).
    grants: [{ type: "ability", abilityId: "thwor-ushultt" }],
  },

  // ─── Thyatis ─────────────────────────────────────────────
  {
    id: "thyatis-abraco-da-fenix",
    nome: "Abraço da Fênix",
    godId: "thyatis",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você se torna imune a fogo. Se fosse sofrer dano mágico de fogo, em vez disso cura PV em quantidade igual à metade desse dano (a quantidade completa, se já fizer isso por outro efeito).",
    // ponytail: IMUNIDADE não é redução — `resistance` com número alto mentiria
    // na ficha (a RD apareceria como 15, 20…); e converter dano em cura não
    // tem grant type nenhum.
    grants: [{ type: "ability", abilityId: "thyatis-abraco-da-fenix" }],
  },
  {
    id: "thyatis-redirecionar-destino",
    nome: "Redirecionar Destino",
    godId: "thyatis",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "No início de cada dia, role um d20 e anote o valor. Uma vez por rodada, quando uma criatura em alcance curto faz um teste, você pode gastar 3 PM para trocar o d20 desse teste pelo valor anotado — e o resultado substituído vira seu novo valor anotado.",
    grants: [{ type: "ability", abilityId: "thyatis-redirecionar-destino" }],
  },

  // ─── Valkaria ────────────────────────────────────────────
  {
    id: "valkaria-andarilho-carregado",
    nome: "Andarilho Carregado",
    godId: "valkaria",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Sua mochila de aventureiro não conta no seu limite de itens vestidos e, vestindo uma, você pode usar Sabedoria em vez de Força para estabelecer seu limite de carga.",
    // ponytail: `attributeSwap` só cobre perícia e PV — o limite de carga lê
    // Força direto no pipeline (character.ts), sem ponto de troca.
    grants: [{ type: "ability", abilityId: "valkaria-andarilho-carregado" }],
  },
  {
    id: "valkaria-aventureiro-inquieto",
    nome: "Aventureiro Inquieto",
    godId: "valkaria",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Uma vez por busca, você pode rolar novamente um teste recém-realizado (aceitando o novo resultado) e, ao receber recompensa ou castigo aleatório por uma busca, rola dois dados e escolhe o resultado.",
    grants: [{ type: "ability", abilityId: "valkaria-aventureiro-inquieto" }],
  },
  {
    id: "valkaria-conviccao-ambiciosa",
    nome: "Convicção Ambiciosa",
    godId: "valkaria",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Quando luta em desvantagem (o dobro de inimigos que seu grupo, ou ND maior que o do grupo), você recebe +2 em testes de perícia até o fim da cena. Se houver inimigo de ND igual ou maior que seu nível, ganha uma ação padrão extra no primeiro turno.",
    grants: [
      {
        type: "conditional",
        when: "lutando-em-desvantagem",
        grants: [{ type: "skillBonus", skill: ALL_SKILLS, value: 2 }],
      },
      { type: "ability", abilityId: "valkaria-conviccao-ambiciosa" },
    ],
  },

  // ─── Wynna ───────────────────────────────────────────────
  {
    id: "wynna-belo-presente",
    nome: "Belo Presente",
    godId: "wynna",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Uma vez por cena, ação padrão e teste de Religião (CD 15 + custo em PM da magia): você pode lançar até o fim do seu próximo turno uma magia que tenha visto sendo lançada nessa aventura e cujo círculo você alcance, pagando os custos normais.",
    grants: [{ type: "ability", abilityId: "wynna-belo-presente" }],
  },
  {
    id: "wynna-familiar-elemental",
    nome: "Familiar Elemental",
    godId: "wynna",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Você possui um espírito arcano que o acompanha como um familiar com as habilidades de um adepto iniciante. Se perder esse parceiro, pode receber outro com uma cerimônia que exige 1 dia e T$ 100 em oferendas.",
    grants: [{ type: "ability", abilityId: "wynna-familiar-elemental" }],
  },
  {
    id: "wynna-poder-do-vinculo",
    nome: "Poder do Vínculo",
    godId: "wynna",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Ação de movimento e PM (limitados pelo círculo de magias a que tem acesso) para tocar uma criatura capaz de lançar magias: o custo da próxima magia dela diminui em um valor igual aos PM que você gastou.",
    grants: [{ type: "ability", abilityId: "wynna-poder-do-vinculo" }],
  },
  {
    id: "wynna-sorvo-de-mana",
    nome: "Sorvo de Mana",
    godId: "wynna",
    supplementSource: DEUSES_DE_ARTON,
    description:
      "Sempre que falhar no teste de resistência contra uma magia de um inimigo, você recupera uma quantidade de PM igual ao círculo dela.",
    grants: [{ type: "ability", abilityId: "wynna-sorvo-de-mana" }],
  },
];

export const GRANTED_POWER_BY_ID: Record<string, GrantedPower> = Object.fromEntries(
  GRANTED_POWERS.map((p) => [p.id, p])
);

// Resolve IDs em poderes, ignorando órfãos (homebrew removido).
export function getGrantedPowers(ids: string[]): GrantedPower[] {
  return ids
    .map((id) => GRANTED_POWER_BY_ID[id])
    .filter((p): p is GrantedPower => p !== undefined);
}
