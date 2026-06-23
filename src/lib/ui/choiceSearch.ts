// src/lib/ui/choiceSearch.ts
// Busca acento/caixa-insensível compartilhada (ChoiceList + pool do picker).
export function normalizeText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

export function matchesQuery(haystack: string, query: string): boolean {
  const q = normalizeText(query);
  return q === "" ? true : normalizeText(haystack).includes(q);
}

export function filterItems<T extends { title: string; subtitle?: string }>(
  items: T[],
  query: string
): T[] {
  const q = normalizeText(query);
  if (q === "") return items;
  return items.filter(
    (it) =>
      normalizeText(it.title).includes(q) ||
      (it.subtitle ? normalizeText(it.subtitle).includes(q) : false)
  );
}
