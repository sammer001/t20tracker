// ============================================================
// TESTES — poderes cujo único grant é uma auto-referência
// ============================================================
//
// Existe uma armadilha silenciosa no catálogo: um poder cujo único grant é
// { type: "ability", abilityId: <o próprio id do poder> }. Isso PARECE um poder
// ligado ao motor, e por isso ele escapa de qualquer varredura que procure
// `grants: []` — mas o efeito mecânico é zero. O grant só registra o poder em
// resolved.abilities (o que serve para pré-requisitos, e nada além disso),
// porque abilityDefsFor sobrescreve ABILITY_DEFS com o próprio catálogo de
// poderes: a habilidade que ele referencia é ele mesmo, e a recursão para ali.
//
// Nem todos são bugs. Muitos são efeitos que o motor de fato não modela ainda
// (porcentagens de falha, rituais, criação de itens, ações narrativas). O que o
// teste garante é que a lista NÃO CRESÇA sem alguém decidir — quem escrever um
// poder novo desses tem que vir aqui e assumir a dívida.

import { describe, it, expect } from "vitest";
import { ALL_POWERS } from "./index";

// Dívida conhecida: poder registrado, efeito mecânico ausente.
const SEM_EFEITO_MECANICO = new Set([
  "acuidade-com-arma",
  "arma-secundaria-grande",
  "arremesso-multiplo",
  "arremesso-potente",
  "ataque-com-escudo",
  "ataque-pesado",
  "bloqueio-com-escudo",
  "carga-de-cavalaria",
  "disparo-preciso",
  "empunhadura-poderosa",
  "estilo-de-duas-armas",
  "estilo-de-uma-arma",
  "ginete",
  "piqueiro",
  "presenca-aterradora",
  "reflexos-de-combate",
  "trespassar",
  "veneficio",
  "ao-sabor-do-destino",
  "aparencia-inofensiva",
  "atraente",
  "comandar",
  "medicina",
  "parceiro",
  "sortudo",
  "surto-heroico",
  "bravura",
  "alma-livre",
  "caricias-revigorantes",
  "diligente",
  "foco-em-habilidade",
  "impostor",
  "lideranca-inspiradora",
  "meditacao-autoafirmativa",
  "seducao-lasciva",
  "ventriloquismo",
  "celebrar-ritual",
  "escrever-pergaminho",
  "preparar-pocao",
  "magia-acelerada",
  "magia-ampliada",
  "magia-discreta",
  "magia-ilimitada",
  "encantar-itens-menores",
  "encantar-itens-medios",
  "encantar-itens-maiores",
  "esoterismo",
  "estilo-esoterico",
  "explosao-fulgente",
  "genese-elemental",
  "magia-dividida",
  "magia-suspensa",
  "miasma-toxico",
  "prisao-gelida",
  "trovao-retumbante",
  "anatomia-insana",
  "armamento-aberrante",
  "asas-insetoides",
  "cuspir-enxame",
  "desprezar-a-realidade",
  "fome-de-mana",
  "larva-explosiva",
  "legiao-aberrante",
  "membros-estendidos",
  "mente-aberrante",
  "sangue-acido",
  "visco-rubro",
  "repulsivo",
  "secrecao-cicatrizante",
  "tempo-mistico",
  "truque-de-magica",
]);

function ehAutoReferencia(p: (typeof ALL_POWERS)[number]): boolean {
  const g = p.grants ?? [];
  return g.length === 1 && g[0].type === "ability" && g[0].abilityId === p.id;
}

describe("poderes com grant de auto-referência", () => {
  it("todos estão na lista de dívida conhecida", () => {
    const fora = ALL_POWERS.filter(ehAutoReferencia)
      .map((p) => p.id)
      .filter((id) => !SEM_EFEITO_MECANICO.has(id));
    expect(fora, "poder novo sem efeito mecânico — registre a dívida aqui").toEqual([]);
  });

  it("a lista não guarda poder que já foi ligado (nem id inexistente)", () => {
    const autoRef = new Set(ALL_POWERS.filter(ehAutoReferencia).map((p) => p.id));
    const obsoletos = [...SEM_EFEITO_MECANICO].filter((id) => !autoRef.has(id));
    expect(obsoletos, "saiu da auto-referência: remova daqui").toEqual([]);
  });
});
