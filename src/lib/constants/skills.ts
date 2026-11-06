// ============================================================
// PERÍCIAS DE TORMENTA20 — Livro Básico (JDA)
// ============================================================

import type { AttributeKey } from "../../types";

export interface SkillDef {
  name: string;
  attr: AttributeKey;
  // Pode ser usada sem treinamento?
  untrained: boolean;
  // Duas descrições, mesmo padrão do grimório (spells.ts): a resumida vai
  // sempre no card; a completa abre sob demanda (hover/tap/teclado).
  descricaoResumida?: string;
  descricaoCompleta?: string;
  // Legado/fallback — mantido por compatibilidade, não usar em entradas novas.
  description?: string;
}

export const SKILLS: SkillDef[] = [
  { name: "Acrobacia",   attr: "dex", untrained: true,
    descricaoResumida: "Manter o equilíbrio, cambalhotas e reduzir dano de quedas.",
    descricaoCompleta: "Use Acrobacia (ação padrão) para atravessar superfícies instáveis ou estreitas, escapar de agarrões, cair com segurança ou passar por espaços ocupados por inimigos sem provocar ataque de oportunidade. A CD varia com o obstáculo (DC 10 para um parapeito largo, DC 20+ para uma corda bamba sobre um abismo); falhar por 5 ou mais geralmente derruba o personagem." },
  { name: "Adestramento",attr: "cha", untrained: false,
    descricaoResumida: "Treinar, ensinar truques e comandar animais.",
    descricaoCompleta: "Perícia treinada usada para acalmar um animal hostil (ação padrão, DC 10 + ND), ensinar um truque novo (um dia de trabalho e teste com CD conforme a complexidade) ou dar uma ordem a um animal já adestrado em combate (ação livre, DC 10). Também determina se é possível montar uma criatura não treinada para isso." },
  { name: "Atletismo",   attr: "str", untrained: true,
    descricaoResumida: "Nadar, escalar, saltar e testes de força física.",
    descricaoCompleta: "Cobre nadar (ação de movimento, DC 10 em água calma, mais em correnteza/tempestade), escalar (ação de movimento, DC 15 numa parede com apoios), saltar (distância = resultado do teste em metros, dividido por 2 se for salto sem corrida) e provas de força bruta, como arrombar uma porta ou vencer uma queda de braço." },
  { name: "Atuação",     attr: "cha", untrained: true,
    descricaoResumida: "Talento artístico: música, dança, oratória ou teatro.",
    descricaoCompleta: "Ao escolher a perícia, o jogador define uma especialidade (instrumento, dança, oratória etc.). Usada para entreter uma plateia (ação completa ou mais, CD definida pelo mestre conforme a exigência do público) e, em geral, para ganhar dinheiro ou simpatia se apresentando; também serve de base para talentos que dependem de performance." },
  { name: "Cavalgar",    attr: "dex", untrained: false,
    descricaoResumida: "Montar e controlar montarias, inclusive em combate.",
    descricaoCompleta: "Perícia treinada exigida para montar sem dificuldade (ação livre, DC 5), guiar a montaria em combate sem gastar uma ação (DC 10), fazê-la saltar um obstáculo (DC 15) ou permanecer montado após um golpe ou queda (DC 15). Sem treinamento na perícia, controlar a montaria em combate exige uma ação padrão inteira." },
  { name: "Conhecimento",attr: "int", untrained: false,
    descricaoResumida: "Saber erudito: história, geografia, arcano, ciências.",
    descricaoCompleta: "Perícia treinada e ampla — cada personagem escolhe uma ou mais áreas (história, geografia, natureza, arcano, planos etc.) ao treiná-la. Um teste (ação padrão, sem custo em tempo de jogo) revela informações sobre o assunto: DC 10 para fatos comuns, DC 15 para conhecimento menos difundido, DC 20+ para segredos obscuros ou perdidos no tempo." },
  { name: "Cura",        attr: "wis", untrained: true,
    descricaoResumida: "Primeiros socorros e tratamento de ferimentos, venenos e doenças.",
    descricaoCompleta: "Usada para estabilizar um personagem morrendo (ação padrão, DC 10), tratar ferimentos e restaurar PV extras após um descanso (ação de dez minutos, DC 15), ou ajudar a resistir aos efeitos contínuos de um veneno ou doença (ação padrão, DC igual à do veneno/doença). Também serve para diagnosticar causas de mal súbito ou identificar cadáveres." },
  { name: "Diplomacia",  attr: "cha", untrained: true,
    descricaoResumida: "Persuadir, negociar e melhorar a atitude de alguém.",
    descricaoCompleta: "Teste (ação padrão, no mínimo um minuto de conversa) para mudar a atitude de um NPC em uma categoria (de hostil a indiferente, de indiferente a amigável etc.), com CD baseada na atitude inicial e no pedido feito. Também é usada para negociar preços, obter favores ou convencer alguém a agir de determinada forma sem recorrer à força." },
  { name: "Enganação",   attr: "cha", untrained: true,
    descricaoResumida: "Mentir, blefar e usar disfarces.",
    descricaoCompleta: "Teste oposto por Intuição para convencer alguém de uma mentira (ação padrão, CD 10 + modificador de Intuição do alvo, ou mais se a mentira for pouco plausível), fingir uma emoção, criar um disfarce convincente (com tempo e material adequados) ou dar uma finta em combate para conseguir um ataque furtivo." },
  { name: "Fortitude",   attr: "con", untrained: false,
    descricaoResumida: "Resistência do corpo: venenos, doenças, fadiga e Morte.",
    descricaoCompleta: "Uma das três perícias de resistência (com Reflexos e Vontade). Testada como reação sempre que o personagem sofre um efeito que ataca a resistência física — venenos, doenças, exaustão, dessecamento — ou quando precisa de um teste de Morte ao chegar a 0 PV. A CD é definida pelo efeito ou condição que a provoca." },
  { name: "Furtividade", attr: "dex", untrained: true,
    descricaoResumida: "Esconder-se e se mover sem ser notado.",
    descricaoCompleta: "Teste oposto por Percepção para se esconder (ação padrão) ou se mover sem chamar atenção (parte do deslocamento, com penalidade se correr). Se o resultado supera a Percepção passiva de todos os observadores, o personagem passa despercebido; se for notado depois, pode tentar novamente ao encontrar cobertura ou sombra." },
  { name: "Guerra",      attr: "int", untrained: false,
    descricaoResumida: "Tática militar, comando de tropas e logística de cerco.",
    descricaoCompleta: "Perícia treinada usada para planejar estratégias de batalha, avaliar a força de um exército inimigo (ação padrão, DC conforme a informação desejada), organizar um acampamento ou cerco, ou comandar tropas em combates de massa. Também permite reconhecer táticas militares e identificar armamentos ou fortificações." },
  { name: "Iniciativa",  attr: "dex", untrained: true,
    descricaoResumida: "Define a ordem de ação no início do combate.",
    descricaoCompleta: "Testada automaticamente (sem gastar ação) assim que um combate começa, determinando a ordem em que cada participante age nas rodadas seguintes. Resultados iguais são resolvidos por Destreza e, em caso de novo empate, por rolagem de d20. Alguns talentos e poderes concedem bônus adicionais só para esse teste." },
  { name: "Intimidação", attr: "cha", untrained: true,
    descricaoResumida: "Amedrontar ou coagir alguém pela força ou pela ameaça.",
    descricaoCompleta: "Teste oposto por Vontade (ação padrão) para assustar um alvo, fazendo-o fugir, se render ou revelar uma informação por medo. Em combate, também é usada para demover um oponente de atacar ou forçá-lo a agir sob coação; a diferença de tamanho e a presença de aliados alteram a CD." },
  { name: "Intuição",    attr: "wis", untrained: true,
    descricaoResumida: "Perceber mentiras, intenções e sentir que algo está errado.",
    descricaoCompleta: "Teste oposto (ação livre ou padrão, conforme o mestre) para notar se alguém está mentindo, sentir a real intenção por trás de uma proposta ou perceber que uma situação é uma armadilha antes que ela se revele. Também ajuda a avaliar rapidamente a atitude inicial de um NPC." },
  { name: "Investigação",attr: "int", untrained: false,
    descricaoResumida: "Analisar cenas, encontrar pistas e deduzir conclusões.",
    descricaoCompleta: "Perícia treinada usada para vasculhar um ambiente em busca de pistas, decifrar uma mensagem cifrada, avaliar um documento em busca de falsificações ou reconstituir os eventos de uma cena a partir de evidências físicas (ação padrão a completa, CD conforme a sutileza da pista)." },
  { name: "Jogatina",    attr: "cha", untrained: true,
    descricaoResumida: "Jogos de azar, cartas e apostas.",
    descricaoCompleta: "Teste oposto (ou contra uma CD fixa definida pelo mestre) para vencer em jogos de cartas, dados ou apostas, e também para perceber ou aplicar trapaças à mesa. Costuma ser usada fora de combate, em cenas de taverna ou negociação social, e pode virar fonte de dinheiro ou de encrenca." },
  { name: "Ladinagem",   attr: "dex", untrained: false,
    descricaoResumida: "Abrir fechaduras, desarmar armadilhas e punga.",
    descricaoCompleta: "Perícia treinada usada para arrombar fechaduras (ação padrão, DC conforme a qualidade da fechadura), desarmar ou localizar armadilhas mecânicas (DC 20 ou mais), roubar um item do bolso de alguém sem ser percebido (teste oposto por Percepção) ou esconder um objeto pequeno no próprio corpo." },
  { name: "Luta",        attr: "str", untrained: false,
    descricaoResumida: "Base dos ataques corpo a corpo.",
    descricaoCompleta: "Perícia treinada que serve de teste de ataque para golpes corpo a corpo (ação padrão em combate, contra a Defesa do alvo). Também é usada para manobras de combate corpo a corpo, como agarrar, derrubar ou desarmar um oponente, quando não há uma perícia mais específica indicada." },
  { name: "Misticismo",  attr: "int", untrained: false,
    descricaoResumida: "Saber arcano: identificar magias, itens mágicos e criaturas sobrenaturais.",
    descricaoCompleta: "Perícia treinada usada para identificar um efeito ou item mágico em ação (ação padrão, DC 15 + círculo da magia), reconhecer uma criatura de origem sobrenatural, recordar lendas arcanas e detectar a presença de magia em um objeto ou lugar quando não há outro meio de fazê-lo." },
  { name: "Nobreza",     attr: "int", untrained: false,
    descricaoResumida: "Etiqueta, heráldica e política da corte.",
    descricaoCompleta: "Perícia treinada usada para reconhecer brasões e linhagens, comportar-se corretamente em um ambiente aristocrático, identificar um nobre ou seu título só pela aparência, e entender as intrigas e alianças políticas de uma corte ou reino (ação padrão, CD conforme o quão conhecida é a informação)." },
  { name: "Ofício",      attr: "int", untrained: false,
    descricaoResumida: "Criar e reparar itens em um ofício específico.",
    descricaoCompleta: "Perícia treinada e específica: ao treiná-la, o jogador escolhe um ofício (ferreiro, carpinteiro, alquimista etc.). Usada para fabricar ou reparar itens desse ofício ao longo de um período de trabalho, com o resultado do teste determinando a qualidade final e o tempo gasto." },
  { name: "Percepção",   attr: "wis", untrained: true,
    descricaoResumida: "Notar detalhes, ouvir sons e enxergar o que está escondido.",
    descricaoCompleta: "Teste (geralmente passivo, sem gastar ação, mas pode ser ativo ao investigar algo especificamente) para notar uma criatura escondida (oposto à Furtividade dela), ouvir uma conversa através de uma porta, perceber uma armadilha óbvia ou reparar em um detalhe importante do ambiente." },
  { name: "Pilotagem",   attr: "dex", untrained: false,
    descricaoResumida: "Conduzir veículos terrestres, aquáticos ou aéreos.",
    descricaoCompleta: "Perícia treinada exigida para manobrar um veículo em situações difíceis — tempestade no mar, terreno acidentado, perseguições —, evitar colisões ou realizar manobras arriscadas (ação padrão, DC conforme a dificuldade). Em condições normais, controlar um veículo não exige teste." },
  { name: "Pontaria",    attr: "dex", untrained: false,
    descricaoResumida: "Base dos ataques à distância.",
    descricaoCompleta: "Perícia treinada que serve de teste de ataque para golpes à distância, como arcos, bestas e armas de arremesso (ação padrão em combate, contra a Defesa do alvo, com penalidades por alcance e cobertura do alvo)." },
  { name: "Reflexos",    attr: "dex", untrained: false,
    descricaoResumida: "Reação do corpo para escapar de efeitos em área.",
    descricaoCompleta: "Uma das três perícias de resistência. Testada como reação para reduzir ou evitar o efeito de armadilhas, explosões e magias em área (metade do dano em caso de sucesso, na maioria dos casos, ou nenhum efeito se o teste for excepcional). A CD é definida pelo efeito que a provoca." },
  { name: "Religião",    attr: "wis", untrained: false,
    descricaoResumida: "Conhecimento teológico, rituais e hierarquia religiosa.",
    descricaoCompleta: "Perícia treinada usada para reconhecer símbolos, rituais e hierarquias de um culto ou religião, identificar um efeito ou criatura de natureza divina e recordar escrituras, dogmas e lendas religiosas (ação padrão, CD conforme o quão restrito é o conhecimento)." },
  { name: "Sobrevivência",attr: "wis",untrained: true,
    descricaoResumida: "Rastrear, orientar-se e sobreviver ao ar livre.",
    descricaoCompleta: "Usada para seguir uma trilha (ação de movimento, DC conforme o terreno e o tempo desde a passagem), evitar se perder em ambiente selvagem, encontrar comida e água suficientes para um grupo, e prever mudanças no clima com base em sinais naturais." },
  { name: "Vontade",     attr: "wis", untrained: false,
    descricaoResumida: "Resistência da mente contra efeitos mentais e ilusões.",
    descricaoCompleta: "Uma das três perícias de resistência. Testada como reação contra magias e efeitos que tentam controlar, enganar, amedrontar ou ler a mente do personagem — encantamentos, ilusões, medo. A CD é definida pelo efeito que a provoca, geralmente 10 + metade do nível + atributo-chave de quem o causou." },
];

export const SKILL_BY_NAME: Record<string, SkillDef> = Object.fromEntries(
  SKILLS.map((s) => [s.name, s])
);

// ─── Leitura das descrições ────────────────────────────────────
// Mesmo ponto único de resolução resumida/completa usado em spells.ts.
type SkillDesc = Pick<SkillDef, "descricaoResumida" | "descricaoCompleta" | "description">;
export function skillSummary(s: SkillDesc): string {
  return s.descricaoResumida ?? s.description ?? "";
}
export function skillFull(s: SkillDesc): string {
  return s.descricaoCompleta ?? s.description ?? s.descricaoResumida ?? "";
}
export function skillHasMore(s: SkillDesc): boolean {
  const full = skillFull(s);
  return full.length > 0 && (full !== skillSummary(s) || skillSummary(s).length > 100);
}

// ─── Agrupamentos especiais (T20) ─────────────────────────────
// Fortitude, Reflexos e Vontade são perícias, mas a ficha as destaca como
// "Resistências"; Iniciativa também é perícia, exibida à parte.
export const RESISTANCE_SKILLS = ["Fortitude", "Reflexos", "Vontade"] as const;
export const INITIATIVE_SKILL = "Iniciativa";

// ─── Penalidade de armadura ───────────────────────────────────
// O livro nomeia as perícias afetadas, uma a uma:
//
//   "As perícias que sofrem penalidade de armadura são: Acrobacia,
//    Atletismo (apenas para nadar), Furtividade, Ladinagem."
//   — Capítulo 2: Perícias, "Penalidade de Armadura"
//
// Isto era `skill.attr === "str" || skill.attr === "dex"`, um atalho que
// penalizava TODA perícia de Força ou Destreza. Das dez nessa situação, só
// quatro deviam sofrer: Cavalgar, Iniciativa, Luta, Pilotagem e Pontaria eram
// reduzidas sem que o livro mandasse. Na prática, vestir armadura piorava o
// ataque e a iniciativa do personagem.
//
// ATLETISMO fica de FORA da lista automática, e a escolha é deliberada. O
// livro só o penaliza "apenas para nadar", e o motor não tem granularidade de
// USO dentro de uma perícia — só o total. Entre errar na natação (um uso) e
// errar em escalar, saltar e erguer peso (o resto), deixar de penalizar erra
// menos. Quando existir modificador por uso, Atletismo entra aqui com essa
// condição.
export const PERICIAS_COM_PENALIDADE_DE_ARMADURA: readonly string[] = [
  "Acrobacia",
  "Furtividade",
  "Ladinagem",
];

export function skillTakesArmorPenalty(skill: SkillDef): boolean {
  return PERICIAS_COM_PENALIDADE_DE_ARMADURA.includes(skill.name);
}

export const ATTR_ABBR: Record<AttributeKey, string> = {
  str: "For",
  dex: "Des",
  con: "Con",
  int: "Int",
  wis: "Sab",
  cha: "Car",
};

export const ATTR_FULL: Record<AttributeKey, string> = {
  str: "Força",
  dex: "Destreza",
  con: "Constituição",
  int: "Inteligência",
  wis: "Sabedoria",
  cha: "Carisma",
};
