// ============================================================
// CHECAGEM CONTRA O CATÁLOGO DE ITENS
// ============================================================
//
// Módulo separado por uma razão de peso, não de organização: esta é a única
// função de `lib/mesa` que toca o catálogo de itens (115 KB), e ela vivia em
// `loot.ts`, de onde o provider da sala importa `bauVisivelPara`.
//
// O resultado era que TODA rota de mesa — lista, sala, notas, iniciativa,
// configurações — baixava o catálogo inteiro por causa de um
// `hasOwnProperty`. Isolada aqui, só quem edita baú ou loja paga por ele, que
// é quem de fato mexe com itens.

import { CREATION_ITEMS } from "@/lib/constants/items";

/** O item existe no catálogo estático? O baú guarda nome, não FK. */
export function itemExisteNoCatalogo(nome: string): boolean {
  return Object.prototype.hasOwnProperty.call(CREATION_ITEMS, nome.trim());
}
