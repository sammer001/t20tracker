// ============================================================
// VOCABULÁRIO CONTROLADO DE CONDIÇÕES (Parte B)
// ============================================================
//
// O grant `conditional` referencia uma condição por CHAVE (string), nunca por
// texto livre nem lógica embutida — mantendo a linha código-vs-dados: homebrew
// declara uma condição que JÁ EXISTE no registry; quem escreve a lógica é o
// motor. Isto evita "código no dado".
//
// Duas famílias:
//   • INTRÍNSECAS (CONDITIONS): avaliáveis a partir do personagem derivado
//     (equipamento, tamanho, proficiências…). Quando verdadeiras, os grants
//     internos entram como BÔNUS FIXO na ficha.
//   • SITUACIONAIS (alvo/ambiente: `vs-tipo:*`, `subterraneo`…): não somam
//     fixo — o pipeline as expõe como BÔNUS SITUACIONAL para o jogador aplicar
//     quando a situação ocorrer.

import type { AttrKey } from "../../types/grants";
import type { ArmorCategory } from "../constants/items";
import type { Size } from "../constants/sizes";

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
}

// ─── Registry de condições INTRÍNSECAS ────────────────────────
// Adicione aqui sempre que uma nova condição estrutural for necessária.
export const CONDITIONS: Record<string, (c: ConditionContext) => boolean> = {
  "empunhando-escudo": (c) => c.hasShield,
  "sem-escudo": (c) => !c.hasShield,
  "armadura-leve": (c) => c.equippedArmorCategory === "leve",
  "armadura-pesada": (c) => c.equippedArmorCategory === "pesada",
  "com-armadura": (c) => c.equippedArmorCategory !== null,
  "sem-armadura": (c) => c.equippedArmorCategory === null,
  // Restrições comuns de bônus de Defesa por atributo (Insolência, Pele de Ferro
  // exigem "não armadura pesada"; Autoconfiança exige "nem pesada nem escudo").
  "sem-armadura-pesada": (c) => c.equippedArmorCategory !== "pesada",
  "sem-armadura-pesada-nem-escudo": (c) => c.equippedArmorCategory !== "pesada" && !c.hasShield,
  "tamanho-pequeno": (c) => c.size === "Pequeno",
  "tamanho-grande": (c) => c.size === "Grande",
  // Proficiências derivadas (kit inicial — Parte 2). A "exceção" do Arcanista
  // (sem armadura) é EMERGENTE: ele não tem 'light-armor' → a condição é falsa
  // → a escolha de armadura simplesmente não dispara. Sem if (classe===...).
  "proficiente-armas-marciais": (c) => c.proficiencies.has("martial-weapons"),
  "proficiente-armadura-leve": (c) => c.proficiencies.has("light-armor"),
  "proficiente-armadura-pesada": (c) => c.proficiencies.has("heavy-armor"),
  "proficiente-escudo": (c) => c.proficiencies.has("shields"),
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

export function isSituationalCondition(when: string): boolean {
  return when.startsWith("vs-tipo:") || SITUATIONAL.has(when);
}

// Avalia uma condição intrínseca. Desconhecida/situacional → false (nunca soma
// fixo; o pipeline trata as situacionais à parte).
export function evalCondition(when: string, c: ConditionContext): boolean {
  if (isSituationalCondition(when)) return false;
  const fn = CONDITIONS[when];
  return fn ? fn(c) : false;
}
