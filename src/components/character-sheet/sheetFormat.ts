// ============================================================
// FORMATAÇÃO DA FICHA — texto e números, sem JSX
// ============================================================
// Estas oito funções moravam no topo de CharacterSheetView.tsx, um arquivo de
// ~1.370 linhas. Nenhuma delas renderiza nada: recebem grants, modificadores e
// ids, e devolvem string ou número. Ficar num componente as tornava
// intestáveis sem montar a ficha inteira, e engrossava o arquivo que a
// auditoria aponta como o maior da camada de UI.
//
// Aqui elas são o que sempre foram — funções puras —, e o view-model as importa
// direto, em vez de recebê-las por parâmetro.

import type { Grant, AttrKey } from "../../types/grants";
import { ALL_SKILLS } from "../../types/grants";
import { pickByLevel, scaledDisplayValue } from "../../lib/engine/grants";
import { getDivindade } from "../../lib/data/divindades";
import { BEM_DEVOTION_ID, PANTEAO_DEVOTION_ID } from "../../types/devotion";
import type { Attributes } from "../../types/index";

export const ATTR_ABBR: Record<AttrKey, string> = {
  str: "FOR", dex: "DES", con: "CON", int: "INT", wis: "SAB", cha: "CAR",
};

const SITUATIONAL_LABEL: Record<string, string> = {
  subterraneo: "no subterrâneo",
  "sob-luz-do-sol": "sob luz do sol",
  "terreno-dificil": "em terreno difícil",
  flanqueando: "flanqueando",
  "alvo-indefeso": "vs. alvo indefeso",
  "alvo-vulneravel": "vs. alvo caído/desprevenido/flanqueado/indefeso",
  "proprio-vulneravel": "quando caído/desprevenido/flanqueado",
  "vs-magia": "vs. magia",
  "vs-encantamento": "vs. encantamentos",
  "vs-efeitos-mentais": "vs. efeitos mentais",
  "vs-armadilhas": "vs. armadilhas",
  "vs-agarrar-e-movimento": "vs. agarrar e efeitos de movimento",
  "teste-estendido": "em testes estendidos",
  "pilotando-veiculo": "pilotando um veículo",
  "escapando-ou-fugindo": "para escapar ou fugir",
  "alvo-muito-menor": "vs. alvo duas categorias menor",
  "alvo-leigo-em-magia": "vs. quem não é treinado em Conhecimento/Misticismo",
  "alvo-devoto-da-mesma-divindade": "com devotos da sua divindade",
  "sem-aliados-por-perto": "sem aliados em alcance curto",
  "com-torcida": "com a torcida a seu favor",
  "apos-mover-6m": "depois de se mover 6m+",
  "cercado-por-inimigos": "cercado por 2+ inimigos",
  ferido: "com metade ou menos dos PV",
  "alvo-muito-maior": "vs. alvo Grande ou maior",
  "empunhando-duas-maos": "com arma de duas mãos",
  "alvo-ferido-por-voce": "vs. alvo que você feriu",
  fintando: "ao fintar",
  "alvo-sangrando": "vs. alvo sangrando",
  "empunhando-arma-mundana": "com arma mundana",
  "empunhando-duas-armas": "empunhando duas armas",
  "primeira-rodada": "na 1ª rodada do combate",
  "entrando-em-lugar-proibido": "para entrar em lugar proibido",
  "alvo-ferido": "vs. alvo com metade ou menos dos PV",
  saltando: "para saltar",
  "em-cidade": "em uma cidade",
  "ocultando-itens": "para ocultar itens no corpo",
  "aliado-com-o-mesmo-poder": "com um aliado que tenha o mesmo poder",
  "alvo-da-tormenta": "com criaturas da Tormenta e devotos de Aharadak",
  "lutando-em-desvantagem": "lutando em desvantagem",
};

const TYPE_LABEL: Record<string, string> = {
  "morto-vivo": "mortos-vivos",
  espirito: "espíritos",
  construto: "constructos",
  aberracao: "aberrações",
  demonio: "demônios",
};

export function devotionDisplayName(godId: string | undefined): string | null {
  if (!godId) return null;
  if (godId === BEM_DEVOTION_ID) return "O Bem";
  if (godId === PANTEAO_DEVOTION_ID) return "Panteão";
  return getDivindade(godId)?.nome ?? null;
}

export function formatModifier(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

// Bônus de ataque/dano: fonte fixa (flat) ou modificador de atributo (attr).
export function bonusSourceLabel(source: { flat: number } | { attr: AttrKey }, mods: Attributes): string {
  const n = "flat" in source ? source.flat : mods[source.attr];
  return formatModifier(n);
}

export function describeGrant(
  g: Grant, level: number, mods: Attributes, categoryCounts: Record<string, number>
): string {
  switch (g.type) {
    case "defense":     return `+${scaledDisplayValue(g.value, level, categoryCounts, mods)} Defesa`;
    case "resistance":  return g.damageType === "geral"
      ? `RD ${scaledDisplayValue(g.value, level, categoryCounts, mods)}`
      : `+${scaledDisplayValue(g.value, level, categoryCounts, mods)} resist. a ${g.damageType}`;
    case "attribute":   return `${formatModifier(g.value)} ${ATTR_ABBR[g.attr]}`;
    case "skill":       return `treinado em ${g.skill}`;
    case "pv":          return `+${g.value !== undefined ? scaledDisplayValue(g.value, level, categoryCounts, mods) : g.base ?? 0} PV`;
    case "pm":          return `+${g.value !== undefined ? scaledDisplayValue(g.value, level, categoryCounts, mods) : g.base ?? 0} PM`;
    case "proficiency": return `proficiência: ${g.proficiencyId}`;
    case "attackBonus": return `${bonusSourceLabel(g.source, mods)} ataque`;
    case "damageBonus": return `${bonusSourceLabel(g.source, mods)} dano`;
    case "skillBonus":  return g.skill === ALL_SKILLS
      ? `+${scaledDisplayValue(g.value, level, categoryCounts, mods)} em ${g.onlyUntrained ? "perícias não treinadas" : "testes de perícia"}`
      : `+${scaledDisplayValue(g.value, level, categoryCounts, mods)} ${g.skill}`;
    case "maneuverBonus": return `+${g.value} para ${g.maneuver}`;
    case "damageDice": {
      const faixa = pickByLevel(g.byLevel, level);
      return faixa ? `+${faixa.dice} dano` : "";
    }
    case "critModifier": return g.rangeBonus
      ? `+${g.rangeBonus} margem de ameaça`
      : `+${g.multiplierBonus ?? 0} no multiplicador de crítico`;
    default:            return g.type;
  }
}

export function describeGrants(
  grants: Grant[], level: number, mods: Attributes, categoryCounts: Record<string, number>
): string {
  return grants.map((g) => describeGrant(g, level, mods, categoryCounts)).join(" · ");
}

// Soma um valor representativo do bônus situacional (para descartar linhas
// vazias). Cobre os grants que a ficha sabe descrever numericamente.
export function situationalValue(
  grants: Grant[], level: number, mods: Attributes, categoryCounts: Record<string, number>
): number {
  let total = 0;
  for (const g of grants) {
    if (g.type === "attribute") total += g.value;
    else if (g.type === "defense" || g.type === "resistance")
      total += scaledDisplayValue(g.value, level, categoryCounts, mods);
    else if (g.type === "attackBonus" || g.type === "damageBonus")
      total += "flat" in g.source ? g.source.flat : mods[g.source.attr];
    // Sem estes dois, um situacional composto SÓ de bônus de perícia/manobra
    // (o subterrâneo do Anão, o "vs. armadilhas" do Ladino) somava 0 e era
    // descartado pelo filtro da ficha — o jogador nunca via a linha.
    else if (g.type === "skillBonus") total += scaledDisplayValue(g.value, level, categoryCounts, mods);
    else if (g.type === "maneuverBonus") total += g.value;
    else if (g.type === "critModifier") total += (g.rangeBonus ?? 0) + (g.multiplierBonus ?? 0);
  }
  return total;
}

export function humanizeCondition(when: string): string {
  if (when.startsWith("vs-tipo:")) {
    const t = when.slice("vs-tipo:".length);
    return `vs. ${TYPE_LABEL[t] ?? t.replace(/-/g, " ")}`;
  }
  return SITUATIONAL_LABEL[when] ?? when.replace(/-/g, " ");
}

export function powerDescription(d: string): string | null {
  const t = d.trim();
  return t.startsWith("//") || t.length === 0 ? null : t;
}