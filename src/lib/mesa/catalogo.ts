// ─── Catálogo da campanha ──────────────────────────────────────
// Que conteúdo vale numa mesa. São DOIS eixos, e o jogador vê a interseção:
//
//   1. o que a pessoa TEM (user_entitlements — quem comprou o quê);
//   2. o que a mesa PERMITE (decisão do mestre, aqui).
//
// Ter o livro não obriga o mestre a aceitá-lo na campanha dele; o mestre
// liberar não dá o livro pra quem não tem.

import { CORE_BOOK } from "@/lib/constants/books";

/** Livros que a tela de configurações oferece pro mestre marcar. */
export const LIVROS_CONHECIDOS = [
  CORE_BOOK,
  "Heróis de Arton",
  "Deuses de Arton",
] as const;

/**
 * A interseção dos dois eixos.
 *
 * `daMesa = null` significa mesa sem restrição (o padrão) — vale tudo o que a
 * pessoa tem. Diferente de lista vazia, que seria "nada permitido"; nesse caso
 * cai no Livro Básico, porque campanha sem conteúdo nenhum não é campanha, é
 * erro de configuração.
 *
 * O Livro Básico entra sempre: é o núcleo do sistema, não um suplemento que se
 * escolhe ter ou não.
 */
export function livrosValidos(doUsuario: string[], daMesa: string[] | null): string[] {
  const base = new Set([CORE_BOOK, ...doUsuario]);
  if (daMesa === null) return [...base];

  const permitidos = new Set([CORE_BOOK, ...daMesa]);
  return [...base].filter((livro) => permitidos.has(livro));
}

/** O que a mesa deixou de fora, pra tela poder dizer o que sumiu e por quê. */
export function livrosBloqueados(doUsuario: string[], daMesa: string[] | null): string[] {
  if (daMesa === null) return [];
  const validos = new Set(livrosValidos(doUsuario, daMesa));
  return doUsuario.filter((livro) => !validos.has(livro));
}

/** "Livro Básico e Heróis de Arton" — para a frase do aviso. */
export function listarLivros(livros: string[]): string {
  const limpos = [...new Set(livros)];
  if (limpos.length === 0) return "nenhum livro";
  if (limpos.length === 1) return limpos[0];
  return `${limpos.slice(0, -1).join(", ")} e ${limpos[limpos.length - 1]}`;
}

/**
 * Normaliza o que veio do banco: só nomes conhecidos, sem repetição, e null
 * quando a mesa não restringe. Um livro que saiu do catálogo (ou um nome
 * digitado errado direto no banco) não pode virar restrição fantasma.
 */
export function normalizarLivrosDaMesa(bruto: unknown): string[] | null {
  if (!Array.isArray(bruto)) return null;
  const conhecidos = new Set<string>(LIVROS_CONHECIDOS);
  const limpos = [...new Set(bruto.filter((l): l is string => typeof l === "string"))].filter((l) =>
    conhecidos.has(l)
  );
  return limpos.length > 0 ? limpos : null;
}
