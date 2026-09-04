// ============================================================
// PODERES EXCLUSIVOS DE ORIGEM — category: "granted"
// ============================================================
// Features que só existem dentro de uma origem específica. A categoria
// "granted" as mantém FORA dos pools de query (combat/tormenta).

import type { Power } from "../../../types/powers";
import { ALL_SKILLS } from "../../../types/grants";

export const ORIGIN_POWERS: Power[] = [
  { id: "membro-da-igreja", name: "Membro da Igreja", category: "granted", prerequisites: [], grants: [], description: "Você consegue hospedagem e informação em qualquer templo de sua divindade, para você e seus aliados." },
  { id: "amigo-especial", name: "Amigo Especial", category: "granted", prerequisites: [], grants: [], description: "Você recebe +5 em testes de Adestramento com animais comuns. Além disso, possui um animal de estimação que o auxilia e o acompanha em suas aventuras. Em termos de jogo, é um aliado que fornece +2 em uma perícia a sua escolha (exceto Luta ou Pontaria e aprovada pelo mestre) e não conta em seu limite de aliados." },
  { id: "lembrancas-graduais", name: "Lembranças Graduais", category: "granted", prerequisites: [], grants: [], description: "Durante suas aventuras, em determinados momentos a critério do mestre, você pode fazer um teste de Sabedoria (CD 10) para reconhecer pessoas, criaturas ou lugares que tenha encontrado antes de perder a memória." },
  { id: "sangue-azul", name: "Sangue Azul", category: "granted", prerequisites: [], grants: [], description: "Você tem alguma influência política, suficiente para ser tratado com mais leniência pela guarda, conseguir uma audiência com o nobre local etc." },
  { id: "frutos-do-trabalho", name: "Frutos do Trabalho", category: "granted", prerequisites: [], grants: [], description: "Quando passa em um teste de Ofício para Sustento, você recebe o dobro do dinheiro." },
  { id: "dom-artistico", name: "Dom Artístico", category: "granted", prerequisites: [], grants: [], description: "Quando usa a perícia Atuação para fazer uma apresentação e passa no teste, você ganha o dobro de tibares." },
  { id: "esse-cheiro", name: "Esse Cheiro...", category: "granted", prerequisites: [], grants: [{ type: "skillBonus", skill: "Fortitude", value: 2 }], description: "Você recebe +2 em Fortitude e passa automaticamente em testes de Ofício (alquimia) para identificar itens alquímicos." },
  { id: "a-prova-de-tudo", name: "À Prova de Tudo", category: "granted", prerequisites: [], grants: [], description: "Você não sofre penalidade em deslocamento e Sobrevivência por clima ruim e por terreno difícil natural." },
  { id: "confissao", name: "Confissão", category: "granted", prerequisites: [], grants: [], description: "Você pode usar Intimidação para obter informação sem custo (veja Investigação)." },
  {
    id: "truque-de-magica",
    name: "Truque de Mágica",
    category: "granted",
    prerequisites: [],
    // ponytail: descrição corrigida contra o livro (a antiga citava "Imagem Silenciosa"
    // e "escolha uma", que não existem no texto real). "Apenas com o aprimoramento
    // Truque" + "não é uma habilidade mágica" — não modelável como spell grant comum
    // (spellId/divine implicariam conjuração real); fica como flag.
    description: "Você pode lançar Explosão de Chamas, Hipnotismo e Transmutar Objetos, mas apenas com o aprimoramento Truque. Esta não é uma habilidade mágica — os efeitos provêm de truques e prestidigitação.",
    grants: [{ type: "ability", abilityId: "truque-de-magica" }],
  },
  { id: "punguista", name: "Punguista", category: "granted", prerequisites: [], grants: [{ type: "skillBonus", skill: "Ladinagem", value: 2 }], description: "Você recebe +2 em Ladinagem e pode usar esta perícia para roubar objetos que estejam sendo segurados ou vestidos por outras pessoas." },
  { id: "medico-de-campo", name: "Médico de Campo", category: "granted", prerequisites: [], grants: [], description: "Você não sofre penalidade em testes de Cura por não usar um kit de medicamentos." },
  { id: "busca-interior", name: "Busca Interior", category: "granted", prerequisites: [], grants: [{ type: "rollOption", id: "busca-interior", label: "Busca Interior", skills: ALL_SKILLS, value: { attr: "wis" }, pmCost: 1 }], description: "Você pode gastar 1 PM para somar sua Sabedoria em um teste de qualquer perícia." },
  { id: "palpite-fundamentado", name: "Palpite Fundamentado", category: "granted", prerequisites: [], grants: [], description: "Você pode gastar 1 PM para fazer um teste de perícia baseada em Inteligência ou Sabedoria na qual não seja treinado usando o seu bônus de Inteligência." },
  { id: "agua-no-feijao", name: "Água no Feijão", category: "granted", prerequisites: [], grants: [], description: "Você gasta apenas metade da matéria-prima para testes de Ofício (cozinheiro)." },
  { id: "cultura-exotica", name: "Cultura Exótica", category: "granted", prerequisites: [], grants: [], description: "Por sua diferente visão de mundo, você pode gastar 1 PM para fazer um teste de perícia somente treinada, mesmo sem ser treinado nela." },
  { id: "pao-e-circo", name: "Pão e Circo", category: "granted", prerequisites: [], grants: [], description: "Por seu treino em combates de exibição, você sabe \"bater sem machucar\": pode escolher causar dano não letal sem sofrer a penalidade de –5." },
  { id: "detetive", name: "Detetive", category: "granted", prerequisites: [], grants: [{ type: "skillBonus", skill: "Investigação", value: 2 }], description: "Você recebe +2 em Investigação e pode usar esta perícia em conjunto com Sabedoria ou Inteligência (o que for maior)." },
  { id: "desejo-de-liberdade", name: "Desejo de Liberdade", category: "granted", prerequisites: [], grants: [{ type: "conditional", when: "vs-agarrar-e-movimento", grants: [{ type: "skillBonus", skill: "Fortitude", value: 5 }, { type: "skillBonus", skill: "Reflexos", value: 5 }, { type: "skillBonus", skill: "Atletismo", value: 5 }] }], description: "Ninguém voltará a torná-lo um escravo! Você recebe +5 em testes contra a manobra agarrar e efeitos de movimento." },

  // ── Novos (origens preenchidas nesta sessão) ──────────────────
  { id: "alpinista-social", name: "Alpinista Social", category: "granted", prerequisites: [], grants: [], description: "Você pode substituir testes de Diplomacia por testes de Enganação." },
  { id: "amigo-dos-plebeus", name: "Amigo dos Plebeus", category: "granted", prerequisites: [], grants: [], description: "Você consegue hospedagem gratuita, para você e seus aliados, em famílias ou comunidades plebeias." },
  {
    id: "heranca",
    name: "Herança",
    repeatable: true,
    category: "granted",
    prerequisites: [],
    description: "Você herdou um item de preço de até T$ 1.000. Pode ser escolhido duas vezes, para um item de até T$ 2.000.",
    grants: [
      { type: "choice", choiceId: "heranca:item", pick: 1, options: [], query: { entity: "item", maxPrice: 1000 } },
    ],
  },
  { id: "passagem-de-navio", name: "Passagem de Navio", category: "granted", prerequisites: [], grants: [], description: "Você consegue transporte marítimo para você e seus aliados sem custos, desde que todos paguem com trabalho (um teste de perícia adequado durante a viagem)." },
  { id: "vendedor-de-carcacas", name: "Vendedor de Carcaças", category: "granted", prerequisites: [], grants: [], description: "Você pode fazer testes de Sobrevivência para sustento, como a perícia Ofício." },
  { id: "rede-de-contatos", name: "Rede de Contatos", category: "granted", prerequisites: [], grants: [], description: "Graças à influência de sua guilda, você pode usar Diplomacia para obter informação sem custo (veja Investigação)." },
  { id: "negociacao", name: "Negociação", category: "granted", prerequisites: [], grants: [], description: "Você pode vender itens 10% mais caro (não cumulativo com barganha)." },
  { id: "escavador", name: "Escavador", category: "granted", prerequisites: [], grants: [{ type: "weaponCategory", weapons: ["picareta"], treatAs: "simples" }], description: "Você se torna proficiente em picareta e não sofre penalidade em deslocamento por terreno difícil em masmorras e subterrâneos." },
  { id: "mochileiro", name: "Mochileiro", category: "granted", prerequisites: [], grants: [{ type: "carryCapacity", value: 5 }], description: "Seu limite de carga aumenta em 5 espaços." },
  // O +2 em Intimidação vem do grant da origem Capanga, não daqui: a mesma
  // marca pode ser tatuagem (poder) ou adereço (item), e o bônus tem de ser
  // idêntico nos dois caminhos. Ver origins.ts, `capanga:marca`.
  { id: "tatuagem-de-gangue", name: "Tatuagem de Gangue", category: "granted", prerequisites: [], grants: [], description: "A marca da sua turma tatuada em lugar visível, impossível de esconder ou negar. Concede +2 em Intimidação." },
  { id: "quebra-galho", name: "Quebra-Galho", category: "granted", prerequisites: [], grants: [], description: "Em cidades ou metrópoles, você pode comprar qualquer item mundano não superior por metade do preço normal. Esses itens não podem ser revendidos." },
  { id: "estoico", name: "Estoico", category: "granted", prerequisites: [], grants: [], description: "Sua condição de descanso é uma categoria acima do padrão pela situação (normal em condições ruins, confortável em condições normais, luxuosa em condições confortáveis ou melhores)." },
  { id: "antigo-mestre", name: "Antigo Mestre", category: "granted", prerequisites: [], grants: [], description: "Você ainda mantém contato com o herói que costumava servir. A critério do mestre, em uma emergência, pode receber alguma ajuda." },
  { id: "vida-rustica", name: "Vida Rústica", category: "granted", prerequisites: [], grants: [], description: "Você consegue descansar nos lugares mais desconfortáveis: mesmo dormindo ao relento, sua recuperação de PV e PM nunca é inferior a seu próprio nível." },
  { id: "influencia-militar", name: "Influência Militar", category: "granted", prerequisites: [], grants: [], description: "Você fez amigos nas forças armadas. Onde houver acampamentos ou bases militares, pode conseguir hospedagem e informações para você e seus aliados." },
  { id: "gororoba", name: "Gororoba", category: "granted", prerequisites: [], grants: [], description: "Você pode preparar dois pratos iguais com o mesmo teste de Ofício (cozinheiro). Pode sofrer –5 no teste para preparar um prato adicional (pagando os custos de todos os pratos)." },
  { id: "esforcado", name: "Esforçado", category: "granted", prerequisites: [], grants: [{ type: "conditional", when: "teste-estendido", grants: [{ type: "skillBonus", skill: ALL_SKILLS, value: 2 }] }], description: "Você não teme trabalho duro nem prazos apertados: +2 em todos os testes de perícias estendidos." },

  // ── Heróis de Arton — Origens Especiais (habilidades exclusivas) ──
  { id: "bacharel-argumento-final", name: "Argumento Final", category: "granted", prerequisites: [], grants: [], description: "Uma vez por cena, você pode usar Diplomacia para mudar a atitude de uma criatura como uma ação livre." },
  { id: "boticario-formulas-iniciais", name: "Fórmulas Iniciais", category: "granted", prerequisites: [], grants: [], description: "Você pode fabricar poções de duas fórmulas de 1º círculo a sua escolha, como se tivesse o poder Alquimista Iniciado (Tormenta20, p. 68)." },
  { id: "cacador-ratos-exterminador-de-pragas", name: "Exterminador de Pragas", category: "granted", prerequisites: [], grants: [{ type: "conditional", when: "alvo-muito-menor", grants: [{ type: "skillBonus", skill: ALL_SKILLS, value: 2 }] }], description: "Você recebe +2 em testes de perícia contra criaturas de duas categorias de tamanho menor que a sua (mínimo Minúsculas)." },
  { id: "cao-briga-golpe-duplo", name: "Golpe Duplo", category: "granted", prerequisites: [], grants: [], description: "Na primeira vez a cada cena em que você faz a ação agredir, pode fazer um ataque extra." },
  { id: "carcereiro-guarda-experiente", name: "Guarda Experiente", category: "granted", prerequisites: [], grants: [{ type: "skillBonus", skill: "Enganação", value: 2 }, { type: "skillBonus", skill: "Furtividade", value: 2 }, { type: "skillBonus", skill: "Intimidação", value: 2 }, { type: "conditional", when: "vs-efeitos-mentais", grants: [{ type: "skillBonus", skill: "Vontade", value: 2 }] }], description: "Você recebe +2 em testes contra efeitos mentais, Enganação, Furtividade e Intimidação." },
  { id: "carpinteiro-guilda-mestre-carpinteiro", name: "Mestre Carpinteiro", category: "granted", prerequisites: [], grants: [{ type: "resistance", damageType: "corte", value: 2 }], description: "Você recebe redução de corte 2 e, em suas mãos, armas de corte ignoram 5 pontos de redução de dano." },
  { id: "catador-catastrofe-faro-para-tesouro", name: "Faro para Tesouro", category: "granted", prerequisites: [], grants: [], description: "No início de cada aventura, pode fazer um teste de Percepção (CD 15 + metade do seu nível). Se passar, encontra um tesouro correspondente a seu próprio ND, escolhido pelo mestre ou rolado nas colunas Dinheiro e Itens da Tabela 8-1: Tesouro por Nível de Desafio (Tormenta20, p. 328)." },
  { id: "chef-hynne-tempero-especial", name: "Tempero Especial", category: "granted", prerequisites: [], grants: [], description: "Quando prepara um prato especial, seu benefício dura mais 1 dia (se for um benefício com um uso diário, ele pode ser usado novamente nesse dia)." },
  { id: "cirurgiao-barbeiro-cirurgia-de-urgencia", name: "Cirurgia de Urgência", category: "granted", prerequisites: [], grants: [], description: "Você pode gastar uma ação completa e 2 PM para remover uma das seguintes condições de uma criatura adjacente: abalado, alquebrado, apavorado, atordoado, cego, confuso, debilitado, enjoado, envenenado, esmorecido, exausto, fascinado, fatigado, fraco, frustrado, lento, ofuscado, paralisado, pasmo e surdo. Contudo, a criatura também perde 1d6 pontos de vida." },
  { id: "citadino-abastado-conexoes-urbanas", name: "Conexões Urbanas", category: "granted", prerequisites: [], grants: [], description: "Se estiver em uma cidade grande (a critério do mestre), pode gastar tibares para aprender algum conhecimento local útil. O custo é T$ 10 x seu nível. Se fizer isso, escolha um poder de combate, de destino ou de uma de suas classes cujos pré-requisitos você cumpra (o mestre determina se um poder está disponível na cidade). Até o fim da aventura, ou até usar esta habilidade novamente, você pode usar o poder escolhido por uma cena." },
  { id: "cocheiro-maos-firmes-nas-redeas", name: "Mãos Firmes nas Rédeas", category: "granted", prerequisites: [], grants: [{ type: "conditional", when: "pilotando-veiculo", grants: [{ type: "defense", value: 2 }, { type: "skillBonus", skill: "Fortitude", value: 2 }, { type: "skillBonus", skill: "Reflexos", value: 2 }, { type: "skillBonus", skill: "Vontade", value: 2 }] }], description: "Você recebe +2 em Defesa e em testes de resistência enquanto pilota um veículo." },
  { id: "construtor-demolidor", name: "Demolidor", category: "granted", prerequisites: [], grants: [], description: "Em suas mãos, ataques feitos para destruir estruturas ignoram 5 pontos de redução de dano." },
  { id: "contrabandista-carga-escondida", name: "Carga Escondida", category: "granted", prerequisites: [], grants: [{ type: "carryCapacity", value: 2 }], description: "Você recebe +5 em testes de Ladinagem para esconder itens e pode carregar +2 espaços de itens além do normal." },
  { id: "coureiro-reforco-de-couro", name: "Reforço de Couro", category: "granted", prerequisites: [], grants: [], description: "Você pode gastar uma ação completa e T$ 10 x seu nível para melhorar temporariamente uma armadura leve ou pesada de couro, concedendo +1 na Defesa. Esse bônus desaparece se a armadura for danificada e só pode ser aplicado uma vez por armadura (uma armadura já melhorada não pode sê-lo novamente)." },
  { id: "escriba-guardiao-de-historias", name: "Guardião de Histórias", category: "granted", prerequisites: [], grants: [], description: "Você possui o poder Lendas e Histórias (Tormenta20, p. 83) e pode usá-lo livremente." },
  { id: "espiao-identidade-encoberta", name: "Identidade Encoberta", category: "granted", prerequisites: [], grants: [], description: "Uma vez por cena, pode usar seu bônus de Carisma em vez do bônus de atributo normal para uma perícia treinada." },
  { id: "ferreiro-militar-forjado-para-guerra", name: "Forjado para Guerra", category: "granted", prerequisites: [], grants: [], description: "Em suas mãos, martelos causam +2 pontos de dano." },
  { id: "freira-maos-que-consolam", name: "Mãos que Consolam", category: "granted", prerequisites: [], grants: [], description: "Quando usa a ação ajudar, concede +1d4 no teste de quem está ajudando. Quando lança uma magia ou usa uma habilidade que restaura pontos de vida ou remove condições, o alvo rola um dado adicional na recuperação (1d8+1 se torna 2d8+1, por exemplo)." },
  { id: "goradista-gorad-especial", name: "Gorad Especial", category: "granted", prerequisites: [], grants: [], description: "Quando prepara gorad, pode gastar T$ 10 x seu nível para criar uma porção especial. Uma criatura que comer esse gorad como uma ação padrão recupera 2 PM temporários por patamar de poder que você possui. PM temporários desaparecem na próxima cena." },
  { id: "insciente-desprezo-a-magia", name: "Desprezo à Magia", category: "granted", prerequisites: [], grants: [{ type: "conditional", when: "vs-magia", grants: [{ type: "skillBonus", skill: "Fortitude", value: 5 }, { type: "skillBonus", skill: "Reflexos", value: 5 }, { type: "skillBonus", skill: "Vontade", value: 5 }] }], description: "Você recebe +5 em testes de resistência contra magia." },
  { id: "interrogador-extrair-a-verdade", name: "Extrair a Verdade", category: "granted", prerequisites: [], grants: [], description: "Você aumenta a margem de ameaça dos seus ataques em +1 contra oponentes com a condição ferido." },
  { id: "ladrao-de-tumulos-profanador-experiente", name: "Profanador Experiente", category: "granted", prerequisites: [], grants: [{ type: "resistance", damageType: "trevas", value: 5 }, { type: "conditional", when: "vs-tipo:morto-vivo", grants: [{ type: "defense", value: 2 }, { type: "skillBonus", skill: ALL_SKILLS, value: 2 }] }], description: "Você recebe +2 em Defesa e testes de perícia contra mortos-vivos e redução de trevas 5." },
  { id: "menestrel-voz-que-viaja", name: "Voz que Viaja", category: "granted", prerequisites: [], grants: [], description: "Você possui um poder de Música a sua escolha (Tormenta20, p. 80)." },
  { id: "naufrago-sobrevivente-adaptavel", name: "Sobrevivente Adaptável", category: "granted", prerequisites: [], grants: [], description: "Você pode gastar 2 PM para receber, até o fim da cena, +5 em uma perícia, proficiência com uma arma ou ferramenta, ou um item mundano de até T$ 500 (apenas um por vez). O item some no fim da cena. Esse uso é considerado um efeito de Transmutação." },
  { id: "padeiro-mao-de-padeiro", name: "Mão de Padeiro", category: "granted", prerequisites: [], grants: [], description: "Armas de impacto em suas mãos causam +1 ponto de dano e você pode usar seu bônus de Ofício (cozinheiro) em testes de Atletismo em vez do bônus de Força." },
  { id: "pedinte-compartilhar-o-pouco", name: "Compartilhar o Pouco", category: "granted", prerequisites: [], grants: [], description: "Quando usar um consumível (poção, elixir, etc.), pode gastar uma ação livre para compartilhá-lo com um aliado adjacente. Ambos recebem metade dos benefícios." },
  { id: "pescador-golpe-certeiro", name: "Golpe Certeiro", category: "granted", prerequisites: [], grants: [{ type: "skillBonus", skill: "Iniciativa", value: 2 }], description: "Você recebe +2 em Iniciativa e em testes de ataque quando usa a ação preparar." },
  { id: "servo-discricao-domestica", name: "Discrição Doméstica", category: "granted", prerequisites: [], grants: [], description: "Você recebe +2 em testes de perícia contra seus superiores (determinado pelo mestre). Além disso, pode usar seu bônus de Ofício (serviçal) em testes de Nobreza." },
  { id: "suporte-de-tropas-logistica-de-campo", name: "Logística de Campo", category: "granted", prerequisites: [], grants: [], description: "Quando você usa a ação ajudar, concede +4 de bônus em vez de +2. Além disso, quando faz um ataque de flanqueamento, o bônus de flanquear aumenta para +4." },
];
