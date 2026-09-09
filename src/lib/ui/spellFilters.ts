// src/lib/ui/spellFilters.ts
// ============================================================
// FILTRO DE TRADIÇÃO — lado da UI
// ============================================================
//
// Quem escolhe magia vê arcanas e divinas na mesma grade em dois casos
// LEGÍTIMOS: o Druida (a habilidade Magias dele é "arcanas e divinas das
// escolas escolhidas") e qualquer magia de tradição "ambas", que consta nas
// duas listas do livro. O card sempre disse a tradição de cada uma; o que
// faltava era poder separá-las.
//
// "ambas" casa com os DOIS filtros de propósito: uma magia dessas é arcana
// para quem conjura arcano e divina para quem conjura divino — escondê-la ao
// filtrar por uma das duas seria esconder magia que o personagem pode lançar.

export type TraditionFilter = "todas" | "arcana" | "divina";

export interface TraditionOf {
  tradition: "arcana" | "divina" | "ambas";
}

export function matchesTradition(spell: TraditionOf, filter: TraditionFilter): boolean {
  if (filter === "todas") return true;
  return spell.tradition === filter || spell.tradition === "ambas";
}

// O filtro só aparece quando há o que separar: numa lista só de divinas (o
// Clérigo), dois botões que não mudam nada são ruído.
export function traditionFilterIsUseful(spells: TraditionOf[]): boolean {
  let temArcana = false;
  let temDivina = false;
  for (const s of spells) {
    if (s.tradition === "arcana") temArcana = true;
    else if (s.tradition === "divina") temDivina = true;
    if (temArcana && temDivina) return true;
  }
  return false;
}
