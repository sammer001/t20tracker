// ─── Notas de sessão ───────────────────────────────────────────
// Lógica pura das notas do mestre: validação, título exibido e ordenação.
// O que vale de segurança está na RLS (nota é do autor, não do cargo) —
// aqui é só o que a tela precisa pra não mentir.

import { z } from "zod";

export const NOTA_TITULO_MAX = 120;
export const NOTA_CORPO_MAX = 20_000;

export type Nota = {
  id: string;
  mesa_id: string;
  author_id: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
};

export type RascunhoNota = { title: string; body: string };

export const NotaSchema = z
  .object({
    title: z.string().max(NOTA_TITULO_MAX),
    body: z.string().max(NOTA_CORPO_MAX),
  })
  .refine((n) => n.title.trim() !== "" || n.body.trim() !== "", {
    message: "nota_vazia",
  });

/**
 * O que aparece na lista. Nota sem título usa a primeira linha do corpo —
 * é como a pessoa reconhece a nota que acabou de escrever às pressas.
 */
export function tituloExibido(nota: Pick<Nota, "title" | "body">): string {
  const titulo = nota.title.trim();
  if (titulo) return titulo;
  const primeiraLinha = nota.body.split("\n").map((l) => l.trim()).find((l) => l !== "");
  if (!primeiraLinha) return "Nota sem título";
  return primeiraLinha.length > 60 ? `${primeiraLinha.slice(0, 59)}…` : primeiraLinha;
}

/** Prévia de uma linha pro item da lista (já sem o que virou título). */
export function resumoDaNota(nota: Pick<Nota, "title" | "body">, limite = 80): string {
  const corpo = nota.body.trim();
  if (!corpo) return "";
  const semTitulo = nota.title.trim() ? corpo : corpo.split("\n").slice(1).join(" ").trim();
  const linha = semTitulo.replace(/\s+/g, " ").trim();
  if (!linha) return "";
  return linha.length > limite ? `${linha.slice(0, limite - 1)}…` : linha;
}

/** Mais recentes primeiro; empate desempata pelo id pra ordem não oscilar. */
export function ordenarNotas<T extends Pick<Nota, "id" | "updated_at">>(notas: T[]): T[] {
  return [...notas].sort((a, b) => {
    const diff = Date.parse(b.updated_at) - Date.parse(a.updated_at);
    if (Number.isFinite(diff) && diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}

/** Um rascunho só precisa ser salvo se mudou de verdade (evita PATCH à toa). */
export function rascunhoMudou(nota: Pick<Nota, "title" | "body">, rascunho: RascunhoNota): boolean {
  return nota.title !== rascunho.title || nota.body !== rascunho.body;
}
