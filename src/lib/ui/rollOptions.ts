// ============================================================
// OFERTAS DE UMA ROLAGEM — seleção e soma
// ============================================================
//
// A parte com regra do Grant 'rollOption' (Busca Interior, Corpo Fechado):
// dada a lista de ofertas, quais estão marcadas e QUAL perícia está sendo
// rolada, quanto entra nesta rolagem.
//
// Vive fora do componente porque é onde o erro caro mora. O painel de rolagem
// mostra as ofertas do personagem inteiro; se a soma ignorasse a perícia,
// marcar Corpo Fechado (que só vale em resistência) e rolar Furtividade
// somaria a Constituição num teste que o poder não alcança — silenciosamente,
// e a favor do jogador, que é o pior sentido para errar.
//
// O que NÃO está aqui: zerar as marcações depois da rolagem. Isso é estado do
// componente (`setActiveOpts(new Set())` em SkillsRollPanel), e é o que faz
// "vale para UM teste" ser verdade — sem ambiente de DOM no projeto, ele está
// coberto por leitura, não por teste.

import { ALL_SKILLS, type SkillKey } from "../../types/grants";

export interface RollOptionLike {
  id: string;
  skills: string[] | SkillKey;
  value: number;
}

// A oferta alcança esta perícia? ALL_SKILLS = qualquer uma.
export function opcaoValeEm(o: { skills: string[] | SkillKey }, skill: string): boolean {
  if (o.skills === ALL_SKILLS) return true;
  return Array.isArray(o.skills) && o.skills.includes(skill);
}

// Quanto as ofertas MARCADAS somam num teste desta perícia. Marcada mas fora
// do escopo não soma — a decisão de deixá-la marcada é do jogador, mas o
// número não é dele.
export function somaDasOfertas(
  ofertas: RollOptionLike[],
  marcadas: ReadonlySet<string>,
  skill: string
): number {
  return ofertas.reduce(
    (sum, o) => (marcadas.has(o.id) && opcaoValeEm(o, skill) ? sum + o.value : sum),
    0
  );
}

// As ofertas que fazem sentido num painel filtrado (o drawer de ataque só
// mostra Luta/Pontaria). Uma oferta que não alcança nenhuma perícia visível
// ali só teria como resultado o jogador marcá-la e ela não somar nada.
export function ofertasVisiveis<T extends { skills: string[] | SkillKey }>(
  ofertas: T[],
  filter?: (skillName: string) => boolean
): T[] {
  if (!filter) return ofertas;
  return ofertas.filter(
    (o) => o.skills === ALL_SKILLS || (Array.isArray(o.skills) && o.skills.some(filter))
  );
}
