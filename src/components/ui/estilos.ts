// ============================================================
// CLASSES COMPARTILHADAS — uma cara só para botões, campos e avisos
// ============================================================
// Regra visual do site: BOTÃO é pílula (rounded-full), CAMPO é retângulo
// arredondado (rounded-lg). Texto sobre o vermelho da marca é `insetInk`, que
// não flipa com o tema: `text-surface` virava marrom-escuro sobre vermelho no
// tema escuro. Desabilitado é neutro (surface2), não um vermelho desbotado que
// parece erro.

const botaoBase =
  "inline-flex items-center justify-center gap-1.5 rounded-full font-sans font-semibold transition-colors " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed";

const tamanho = {
  normal: "px-5 py-2.5 text-sm",
  pequeno: "px-3.5 py-1.5 text-xs",
} as const;

const primario = "bg-brand text-insetInk hover:bg-brandDark disabled:bg-surface2 disabled:text-inkSoft";
const secundario =
  "border border-line bg-surface text-ink hover:border-inkSoft disabled:border-line disabled:text-inkSoft/60";
// Ação principal repetida numa lista (Pegar, Escolher): destaca sem encher a
// tela de vermelho sólido.
const marca = "border border-brand/40 bg-surface text-brand hover:bg-brand/5 disabled:border-line disabled:text-inkSoft/60";
const perigo = "border border-pv/30 bg-surface text-pv hover:bg-pv/5 disabled:opacity-50 dark:text-alert2";

export const botaoPrimario = `${botaoBase} ${tamanho.normal} ${primario}`;
export const botaoSecundario = `${botaoBase} ${tamanho.normal} ${secundario}`;
export const botaoPerigo = `${botaoBase} ${tamanho.normal} ${perigo}`;
export const botaoPrimarioPequeno = `${botaoBase} ${tamanho.pequeno} ${primario}`;
export const botaoSecundarioPequeno = `${botaoBase} ${tamanho.pequeno} ${secundario}`;
export const botaoMarcaPequeno = `${botaoBase} ${tamanho.pequeno} ${marca}`;
export const botaoPerigoPequeno = `${botaoBase} ${tamanho.pequeno} ${perigo}`;

// A largura fica FORA da base: `w-full` junto de `w-20` na mesma lista deixa
// o resultado por conta da ordem do CSS gerado.
export const campoBase =
  "rounded-lg border border-line bg-canvas px-3 py-2.5 font-sans text-sm text-ink placeholder:text-inkSoft " +
  "focus:border-brand/50 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors";
export const campo = `${campoBase} w-full`;
export const rotulo = "font-sans text-xs font-semibold uppercase tracking-wide text-inkSoft";

// Erro: `pv` no claro (o `alert2` não passa de ~3:1 sobre o canvas claro) e
// `alert2` no escuro (o `pv` some sobre o fundo escuro). Nenhuma cor nova.
export const textoDeErro = "text-pv dark:text-alert2";
export const avisoDeErro = `rounded-lg border border-pv/30 bg-pv/5 px-3 py-2 font-sans text-sm ${textoDeErro}`;

// Superfícies
export const cartao = "rounded-2xl border border-line bg-surface";
export const vazio = "rounded-2xl border border-dashed border-line bg-surface/50 p-8 text-center";

// Contêineres de página: mesma largura e margem da landing.
export const pagina = "mx-auto w-full max-w-5xl px-6 pb-24 pt-10 md:px-12 md:pt-14";
// Editor com prévia ao lado (Forja) precisa de mais largura.
export const paginaLarga = "mx-auto w-full max-w-6xl px-6 pb-24 pt-10 md:px-12 md:pt-14";
export const paginaEstreita = "mx-auto w-full max-w-3xl px-6 pb-24 pt-10 md:px-12 md:pt-14";
