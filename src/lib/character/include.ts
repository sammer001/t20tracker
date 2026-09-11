// ============================================================
// RELAÇÕES DA FICHA NAS QUERIES DO PRISMA
// ============================================================
// As relações que uma ficha precisa para ser hidratada. Isto estava declarado
// DUAS vezes, literalmente idêntico, em api/characters/route.ts e em
// api/characters/[id]/route.ts — e uma relação nova adicionada num e esquecida
// no outro faz `GET /api/characters` e `PATCH /api/characters/[id]` devolverem
// formatos DIFERENTES do mesmo recurso, o que o cliente descobre em runtime.

export const CHARACTER_INCLUDE = {
  race: true,
  god: true,
  classes: { include: { class: true } },
  inventory: { include: { item: true } },
} as const;
