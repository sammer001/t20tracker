"use client";

// Linha curta que diz que um item/poder da ficha veio da Forja, em que
// versão, e — para herói em campanha — se a mesa aprovou essa versão. É o que
// o mestre vê ao olhar a ficha de um jogador (spec: "selo para o mestre").

import { useForjaDaFicha } from "./useForjaDaFicha";
import { aprovacaoDaCopia } from "@/lib/forja/naFicha";
import type { ReferenciaDaForja } from "@/types/forja";

export function SeloDaForja({ referencia }: { referencia: ReferenciaDaForja }) {
  const forja = useForjaDaFicha();
  const aprovacao = forja.status === "pronto" ? aprovacaoDaCopia(forja.dados, referencia.id, referencia.version) : null;
  return (
    <span className="block text-[9px] font-sans text-inkSoft">
      Forja · versão {referencia.version}
      {aprovacao === "nao-aprovado" && <span className="ml-1 font-semibold text-alert1">· não aprovado na mesa</span>}
      {aprovacao === "aprovado" && <span className="ml-1 text-ok">· aprovado na mesa</span>}
    </span>
  );
}
