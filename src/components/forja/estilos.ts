// Classes compartilhadas pelos formulários da Forja — as mesmas das notas da
// mesa (mesas/[id]/notas), para os campos terem uma cara só no app.
//
// A largura fica FORA da base: `w-full` junto de `w-20` na mesma lista deixa
// o resultado por conta da ordem do CSS gerado, e o campo de número acabava
// ocupando a linha inteira.
export const campoBase =
  "rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm text-ink placeholder:text-inkSoft focus:border-brand/50 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors";

export const campo = `${campoBase} w-full`;

export const rotulo = "text-xs font-semibold uppercase tracking-wide text-inkSoft";
