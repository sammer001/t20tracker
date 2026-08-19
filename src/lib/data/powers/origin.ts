// ============================================================
// PODERES EXCLUSIVOS DE ORIGEM — category: "granted"
// ============================================================
// Features que só existem dentro de uma origem específica. A categoria
// "granted" as mantém FORA dos pools de query (combat/tormenta).

import type { Power } from "../../../types/powers";

export const ORIGIN_POWERS: Power[] = [
  { id: "membro-da-igreja", name: "Membro da Igreja", category: "granted", prerequisites: [], grants: [], description: "Você consegue hospedagem e informação em qualquer templo de sua divindade, para você e seus aliados." },
  { id: "amigo-especial", name: "Amigo Especial", category: "granted", prerequisites: [], grants: [], description: "Você recebe +5 em testes de Adestramento com animais comuns. Além disso, possui um animal de estimação que o auxilia e o acompanha em suas aventuras. Em termos de jogo, é um aliado que fornece +2 em uma perícia a sua escolha (exceto Luta ou Pontaria e aprovada pelo mestre) e não conta em seu limite de aliados." },
  { id: "lembrancas-graduais", name: "Lembranças Graduais", category: "granted", prerequisites: [], grants: [], description: "Durante suas aventuras, em determinados momentos a critério do mestre, você pode fazer um teste de Sabedoria (CD 10) para reconhecer pessoas, criaturas ou lugares que tenha encontrado antes de perder a memória." },
  { id: "sangue-azul", name: "Sangue Azul", category: "granted", prerequisites: [], grants: [], description: "Você tem alguma influência política, suficiente para ser tratado com mais leniência pela guarda, conseguir uma audiência com o nobre local etc." },
  { id: "frutos-do-trabalho", name: "Frutos do Trabalho", category: "granted", prerequisites: [], grants: [], description: "Quando passa em um teste de Ofício para Sustento, você recebe o dobro do dinheiro." },
  { id: "dom-artistico", name: "Dom Artístico", category: "granted", prerequisites: [], grants: [], description: "Quando usa a perícia Atuação para fazer uma apresentação e passa no teste, você ganha o dobro de tibares." },
  { id: "esse-cheiro", name: "Esse Cheiro...", category: "granted", prerequisites: [], grants: [], description: "Você recebe +2 em Fortitude e passa automaticamente em testes de Ofício (alquimia) para identificar itens alquímicos." },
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
  { id: "punguista", name: "Punguista", category: "granted", prerequisites: [], grants: [], description: "Você recebe +2 em Ladinagem e pode usar esta perícia para roubar objetos que estejam sendo segurados ou vestidos por outras pessoas." },
  { id: "medico-de-campo", name: "Médico de Campo", category: "granted", prerequisites: [], grants: [], description: "Você não sofre penalidade em testes de Cura por não usar um kit de medicamentos." },
  { id: "busca-interior", name: "Busca Interior", category: "granted", prerequisites: [], grants: [], description: "Você pode gastar 1 PM para somar sua Sabedoria em um teste de qualquer perícia." },
  { id: "palpite-fundamentado", name: "Palpite Fundamentado", category: "granted", prerequisites: [], grants: [], description: "Você pode gastar 1 PM para fazer um teste de perícia baseada em Inteligência ou Sabedoria na qual não seja treinado usando o seu bônus de Inteligência." },
  { id: "agua-no-feijao", name: "Água no Feijão", category: "granted", prerequisites: [], grants: [], description: "Você gasta apenas metade da matéria-prima para testes de Ofício (cozinheiro)." },
  { id: "cultura-exotica", name: "Cultura Exótica", category: "granted", prerequisites: [], grants: [], description: "Por sua diferente visão de mundo, você pode gastar 1 PM para fazer um teste de perícia somente treinada, mesmo sem ser treinado nela." },
  { id: "pao-e-circo", name: "Pão e Circo", category: "granted", prerequisites: [], grants: [], description: "Por seu treino em combates de exibição, você sabe \"bater sem machucar\": pode escolher causar dano não letal sem sofrer a penalidade de –5." },
  { id: "detetive", name: "Detetive", category: "granted", prerequisites: [], grants: [], description: "Você recebe +2 em Investigação e pode usar esta perícia em conjunto com Sabedoria ou Inteligência (o que for maior)." },
  { id: "desejo-de-liberdade", name: "Desejo de Liberdade", category: "granted", prerequisites: [], grants: [], description: "Ninguém voltará a torná-lo um escravo! Você recebe +5 em testes contra a manobra agarrar e efeitos de movimento." },

  // ── Novos (origens preenchidas nesta sessão) ──────────────────
  { id: "alpinista-social", name: "Alpinista Social", category: "granted", prerequisites: [], grants: [], description: "Você pode substituir testes de Diplomacia por testes de Enganação." },
  { id: "amigo-dos-plebeus", name: "Amigo dos Plebeus", category: "granted", prerequisites: [], grants: [], description: "Você consegue hospedagem gratuita, para você e seus aliados, em famílias ou comunidades plebeias." },
  {
    id: "heranca",
    name: "Herança",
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
  { id: "mochileiro", name: "Mochileiro", category: "granted", prerequisites: [], grants: [], description: "Seu limite de carga aumenta em 5 espaços." },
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
  { id: "esforcado", name: "Esforçado", category: "granted", prerequisites: [], grants: [], description: "Você não teme trabalho duro nem prazos apertados: +2 em todos os testes de perícias estendidos." },
];
