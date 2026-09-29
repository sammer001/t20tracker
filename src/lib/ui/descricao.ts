// ============================================================
// DESCRIÇÃO ÚTIL — o que do catálogo pode ir para a tela
// ============================================================
// O catálogo marca texto do livro ainda não transcrito com um placeholder
// ("// TODO: preencher", "TODO"). Essa regra "é placeholder?" existia em oito
// lugares com quatro semânticas diferentes — uns só reconheciam "//", outros
// também "TODO", um só o "TODO" exato; uns aparavam espaços, outros não —,
// então a mesma descrição aparecia numa tela e sumia na outra.
//
// Uma função, uma regra: vazio, "//…" ou "TODO…" (após aparar) não é
// descrição. O que cada tela FAZ com a ausência (omitir, mostrar "a preencher
// do livro") continua sendo decisão da tela.

/** Texto exibível, aparado — ou `undefined` se ausente, vazio ou placeholder. */
export function descricaoUtil(texto: string | null | undefined): string | undefined {
  const t = texto?.trim();
  if (!t || t.startsWith("//") || t.startsWith("TODO")) return undefined;
  return t;
}
