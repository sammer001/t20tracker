// ============================================================
// CONDIÇÕES — predicado serializável + vocabulário controlado
// ============================================================
//
// O grant `conditional` diz "estes grants valem SE …". O "se" tem duas formas:
//
//   • Uma CHAVE do vocabulário abaixo (`"empunhando-escudo"`). Curta, legível
//     no dado e — para as situacionais — é o que a ficha exibe ao jogador.
//   • Um PREDICADO, dado estruturado que o criador de conteúdo escreve à mão.
//
// A segunda forma existe porque a primeira tinha um teto: um motor cujo
// propósito declarado é ser data-driven em que o criador de homebrew NÃO podia
// declarar uma condição nova — só o código do app podia, e cada condição nova
// exigia um PR neste arquivo. `{ all: [{ equipped: "escudo" }, { levelAtLeast: 5 }] }`
// resolve isso com um avaliador de trinta linhas.
//
// O vocabulário não sumiu: virou AÇÚCAR. `CONDITIONS` deixou de ser um mapa de
// funções para ser um mapa de PREDICADOS, então existe um avaliador só — as
// condições do livro passam pelo mesmo caminho que as de homebrew, e não há
// duas semânticas para manter em dia.
//
// Duas famílias de condição continuam existindo:
//   • INTRÍNSECAS: avaliáveis a partir do personagem derivado (equipamento,
//     tamanho, proficiências, atributos). Verdadeiras → bônus FIXO na ficha.
//   • SITUACIONAIS (alvo/ambiente: `vs-tipo:*`, `subterraneo`…): dependem da
//     cena, que a ficha não conhece. Não somam — viram bônus SITUACIONAL para
//     o jogador aplicar na hora. Só chaves podem ser situacionais: um predicado
//     é, por construção, algo que o motor sabe avaliar.

import type { AttrKey } from "../../types/grants";
import type { ArmorCategory } from "../constants/items";
import type { Size } from "../constants/sizes";

// ─── O predicado ────────────────────────────────────────────────
//
// Serializável de ponta a ponta: nada aqui é função, então um predicado sobrevive
// a JSON.stringify e pode vir de um arquivo de homebrew, de um banco ou da API.
export type Predicate =
  // Combinadores. `all: []` é verdadeiro e `any: []` é falso — as identidades
  // do E e do OU —, para que um filtro vazio não invente um caso especial.
  | { all: Predicate[] }
  | { any: Predicate[] }
  | { not: Predicate }
  // Equipamento. Vocabulário fechado porque é o que o pipeline conhece:
  // "escudo" · "armadura" (qualquer) · "armadura-leve" · "armadura-pesada".
  | { equipped: string }
  | { attrAtLeast: { attr: AttrKey; value: number } }
  | { levelAtLeast: number }
  | { hasAbility: string }
  | { hasProficiency: string }
  | { sizeIs: Size }
  // Estar montado é estado de CENA, não de ficha: você tem o cavalo o tempo
  // todo e cavalga parte dele. Por isso não sai do equipamento equipado — vem
  // de um interruptor que o jogador liga, como as habilidades ativas.
  | { mounted: boolean };

// Visão mínima do personagem que as condições intrínsecas inspecionam.
// (Focada de propósito — mantém o avaliador puro e testável, sem acoplar ao
// tipo Character inteiro da store.)
export interface ConditionContext {
  level: number;
  size: Size;
  modifiers: Record<AttrKey, number>;
  equippedArmorCategory: ArmorCategory | null;
  hasShield: boolean;
  proficiencies: Set<string>;
  // Habilidades/poderes que o personagem tem — para `hasAbility`.
  abilities: Set<string>;
  /** O jogador declarou que está montado agora. Estado de cena, não de ficha. */
  montado: boolean;
}

// ─── O avaliador ────────────────────────────────────────────────
//
// Trinta linhas, e é tudo o que separa o motor de aceitar condição de homebrew.
// Forma desconhecida → false: dado malformado não derruba a ficha nem concede
// um bônus por engano.
// As formas que o avaliador sabe ler. Serve ao `not`, que não pode negar o
// que não entendeu.
const TERMOS = [
  "all", "any", "not", "equipped", "attrAtLeast",
  "levelAtLeast", "hasAbility", "hasProficiency", "sizeIs", "mounted",
] as const;

function reconhecido(p: unknown): p is Predicate {
  return p !== null && typeof p === "object" && TERMOS.some((t) => t in (p as object));
}

export function evalPredicate(p: Predicate, c: ConditionContext, profundidade = 0): boolean {
  // Predicado vem de dado, e dado pode ser circular: `p.not === p` faz a
  // recursão descer até estourar a pilha — e um RangeError aqui derruba a ficha
  // toda, porque isto roda dentro de deriveCharacter. Um teto generoso o
  // bastante para qualquer condição que alguém escreva de verdade, e baixo o
  // bastante para não custar nada.
  if (p === null || typeof p !== "object" || profundidade > 32) return false;
  const desce = (q: Predicate) => evalPredicate(q, c, profundidade + 1);
  if ("all" in p) return Array.isArray(p.all) && p.all.every(desce);
  if ("any" in p) return Array.isArray(p.any) && p.any.some(desce);
  // `not` precisa distinguir "avaliei e deu falso" de "não entendi". Sem isso,
  // `{ not: <lixo> }` virava `true` e o bônus era CONCEDIDO — o pior sentido
  // para errar, porque homebrew quebrado viraria homebrew poderoso.
  if ("not" in p) return reconhecido(p.not) ? !desce(p.not) : false;
  if ("equipped" in p) {
    switch (p.equipped) {
      case "escudo": return c.hasShield;
      case "armadura": return c.equippedArmorCategory !== null;
      case "armadura-leve": return c.equippedArmorCategory === "leve";
      case "armadura-pesada": return c.equippedArmorCategory === "pesada";
      default: return false;
    }
  }
  if ("attrAtLeast" in p) return c.modifiers[p.attrAtLeast.attr] >= p.attrAtLeast.value;
  if ("levelAtLeast" in p) return c.level >= p.levelAtLeast;
  if ("hasAbility" in p) return c.abilities.has(p.hasAbility);
  if ("hasProficiency" in p) return c.proficiencies.has(p.hasProficiency);
  if ("sizeIs" in p) return c.size === p.sizeIs;
  if ("mounted" in p) return c.montado === p.mounted;
  return false;
}

// ─── Registry de condições INTRÍNSECAS ────────────────────────
// Açúcar: nomes curtos para os predicados que o livro usa o tempo todo. São
// DADOS, não funções — passam pelo mesmo `evalPredicate` que o homebrew, então
// não há duas semânticas para manter em dia.
export const CONDITIONS: Record<string, Predicate> = {
  "empunhando-escudo": { equipped: "escudo" },
  "sem-escudo": { not: { equipped: "escudo" } },
  "armadura-leve": { equipped: "armadura-leve" },
  "armadura-pesada": { equipped: "armadura-pesada" },
  "com-armadura": { equipped: "armadura" },
  "sem-armadura": { not: { equipped: "armadura" } },
  // Restrições comuns de bônus de Defesa por atributo (Insolência e Pele de
  // Ferro exigem "não armadura pesada"; Autoconfiança, "nem pesada nem escudo").
  "sem-armadura-pesada": { not: { equipped: "armadura-pesada" } },
  "sem-armadura-pesada-nem-escudo": {
    all: [{ not: { equipped: "armadura-pesada" } }, { not: { equipped: "escudo" } }],
  },
  "tamanho-pequeno": { sizeIs: "Pequeno" },
  "tamanho-grande": { sizeIs: "Grande" },
  // Proficiências derivadas (kit inicial — Parte 2). A "exceção" do Arcanista
  // (sem armadura) é EMERGENTE: ele não tem 'light-armor' → a condição é falsa
  // → a escolha de armadura simplesmente não dispara. Sem if (classe===...).
  "proficiente-armas-marciais": { hasProficiency: "martial-weapons" },
  "proficiente-armadura-leve": { hasProficiency: "light-armor" },
  "proficiente-armadura-pesada": { hasProficiency: "heavy-armor" },
  "proficiente-escudo": { hasProficiency: "shields" },
  // Deslocamento e efeitos de montaria só valem enquanto se cavalga.
  montado: { mounted: true },
  "a-pe": { mounted: false },
};

// ─── Condições SITUACIONAIS (alvo/ambiente) ───────────────────
// Reconhecidas por prefixo (`vs-tipo:`) ou pela lista explícita. Não somam
// fixo: viram bônus situacional na ficha.
const SITUATIONAL = new Set<string>([
  "subterraneo",
  "sob-luz-do-sol",
  "terreno-dificil",
  "flanqueando",
  "alvo-indefeso",
  // Estado do ALVO — "caído, desprevenido, flanqueado ou indefeso" (Valentão).
  // Um único key cobre o OU de estados: vira uma linha situacional só na ficha.
  "alvo-vulneravel",
  // Estado do PRÓPRIO personagem — "caído, desprevenido ou flanqueado"
  // (Desprezar os Covardes). Transiente em combate → situacional, não intrínseco.
  "proprio-vulneravel",
  // Fonte do efeito que se está resistindo — "resistência a magia +2"
  // (Superstição), "+5 contra magia" (Desprezo à Magia), encantamentos
  // (Convencido) e efeitos mentais (Guarda Experiente).
  "vs-magia",
  "vs-encantamento",
  "vs-efeitos-mentais",
  "vs-armadilhas",
  // Manobra sofrida/efeito de movimento (Desejo de Liberdade).
  "vs-agarrar-e-movimento",
  // Contexto de uso da perícia — o bônus vale só naquele emprego dela.
  "teste-estendido",
  "pilotando-veiculo",
  "escapando-ou-fugindo",
  // Alvo bem menor que você (Exterminador de Pragas).
  "alvo-muito-menor",
  // Traço do ALVO da conversa (Envolto em Mistério, Autoridade Eclesiástica).
  "alvo-leigo-em-magia",
  "alvo-devoto-da-mesma-divindade",
  // Companhia e público (Lobo Solitário, Torcida).
  "sem-aliados-por-perto",
  "com-torcida",
  // Deslocou-se 6m ou mais neste turno (Escaramuça, Mobilidade).
  "apos-mover-6m",
  // Posição em combate e estado do próprio herói (Heróis de Arton).
  "cercado-por-inimigos",
  "ferido",
  "alvo-muito-maior",
  // Empunhadura: o pipeline conhece armadura e escudo, mas ainda não recebe a
  // arma equipada, então "usando arma de duas mãos" fica situacional em vez de
  // intrínseco (ver ConditionContext).
  "empunhando-duas-maos",
  // Estado do alvo em relação a VOCÊ (Ameaça Brutal) e uso específico da
  // perícia (Finta Acrobática).
  "alvo-ferido-por-voce",
  "fintando",
  // Estado do alvo, da arma e do momento (Heróis de Arton: Último Sangue,
  // Enigma do Aço, Lâminas Guardiãs, Primeiro Sangue, Portas da Fama).
  "alvo-sangrando",
  "empunhando-arma-mundana",
  "empunhando-duas-armas",
  "primeira-rodada",
  "entrando-em-lugar-proibido",
  // Alvo abaixo de metade dos PV (Executor) e uso específico de Atletismo
  // (Caminhar pelas Paredes).
  "alvo-ferido",
  "saltando",
  // Ambiente urbano (Andarilho Urbano) e emprego específico de Ladinagem
  // (Bolsões Insanos) — Heróis de Arton.
  "em-cidade",
  "ocultando-itens",
  // Poderes de GRUPO: só funcionam com outro JOGADOR que tenha o mesmo poder
  // na cena. A ficha conhece um personagem só, então essa é a condição
  // situacional por excelência — nunca soma fixo.
  "aliado-com-o-mesmo-poder",
  // Deuses de Arton: alvo ligado à Tormenta (Mediador da Tempestade) e
  // encontro em que o grupo está em inferioridade (Convicção Ambiciosa).
  "alvo-da-tormenta",
  "lutando-em-desvantagem",
]);

// Um PREDICADO nunca é situacional: se o motor sabe avaliá-lo, ele soma fixo.
// Só chaves do vocabulário podem descrever algo que a ficha não consegue saber
// (o tipo do alvo, o terreno, a presença de aliados).
export function isSituationalCondition(when: string | Predicate): when is string {
  return typeof when === "string" && (when.startsWith("vs-tipo:") || SITUATIONAL.has(when));
}

// Avalia uma condição intrínseca, seja ela chave do vocabulário ou predicado
// escrito à mão. Situacional ou chave desconhecida → false: nunca soma fixo (o
// pipeline trata as situacionais à parte, e dado malformado não vira bônus).
export function evalCondition(when: string | Predicate, c: ConditionContext): boolean {
  if (typeof when !== "string") return evalPredicate(when, c);
  if (isSituationalCondition(when)) return false;
  const p = CONDITIONS[when];
  return p ? evalPredicate(p, c) : false;
}
