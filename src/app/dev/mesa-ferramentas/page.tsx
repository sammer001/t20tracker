"use client";

// ============================================================
// Playground das ferramentas do mestre (apenas DEV)
// ============================================================
// Monta a bancada, as configurações e as notas com um contexto de mentira, pra
// olhar as telas sem dois navegadores logados e um Supabase de pé. As ações
// (salvar, criar nota) falham aqui de propósito: não há banco.
// Rota: /dev/mesa-ferramentas — pode ser apagada quando não precisar mais.

import ConfiguracoesDaMesaPage from "@/app/mesas/[id]/configuracoes/page";
import NotasDaMesaPage from "@/app/mesas/[id]/notas/page";
import { FerramentasDoMestre } from "@/components/mesa/FerramentasDoMestre";
import { MesaSalaContext, type MesaSala } from "@/components/mesa/MesaSalaProvider";
import { CONFIG_PADRAO } from "@/lib/mesa/settings";

const PARAMS = Promise.resolve({ id: "demo" });

const CONTEXTO: MesaSala = {
  mesaId: "demo",
  mesa: { nome: "A Maldição de Vectorius", inviteCode: "X7K2Q9", status: "active" },
  roster: [],
  presencas: new Map(),
  meuUserId: "u1",
  isMestre: true,
  config: { ...CONFIG_PADRAO, ausenteAposMinutos: 8 },
  temEspolios: true,
  temIniciativa: true,
  temLoja: true,
  papel: "mestre",
  precisaEscolher: false,
  recarregar: () => {},
  sair: () => {},
};

export default function DevMesaFerramentasPage() {
  return (
    <MesaSalaContext.Provider value={CONTEXTO}>
      <div className="mx-auto max-w-4xl p-8">
        <h1 className="font-serif text-2xl font-bold text-ink">Ferramentas do mestre</h1>
        <p className="mt-1 text-sm text-inkSoft">
          Bancada da sala, tela de configurações e tela de notas, com dados de mentira.
        </p>
        <FerramentasDoMestre mesaId="demo" />
      </div>
      <hr className="my-8 border-line" />
      <ConfiguracoesDaMesaPage params={PARAMS} />
      <hr className="my-8 border-line" />
      <NotasDaMesaPage params={PARAMS} />
    </MesaSalaContext.Provider>
  );
}
