"use client";

// ============================================================
// Playground da tela do mestre antigo (apenas DEV)
// ============================================================
// A tela bloqueante que aparece depois da transferência de cargo. A lista de
// personagens vem de /api/characters, então aqui ela cai no estado vazio —
// que é justamente um dos casos que interessa ver.
// Rota: /dev/mesa-transferencia — pode ser apagada quando não precisar mais.

import { EscolhaDePersonagem } from "@/components/mesa/EscolhaDePersonagem";

export default function DevTransferenciaPage() {
  return (
    <div className="flex flex-col gap-6 py-8">
      <p className="mx-auto max-w-lg px-8 text-sm text-inkSoft">
        É o que o mestre antigo vê ao abrir a sala depois de passar o cargo: escolher um
        personagem que já tem, criar um, ou entrar como espectador.
      </p>
      <EscolhaDePersonagem
        mesaId="00000000-0000-0000-0000-000000000000"
        nomeDaMesa="A Maldição de Vectorius"
        onEscolher={() => {}}
        onAssistir={() => {}}
      />
    </div>
  );
}
