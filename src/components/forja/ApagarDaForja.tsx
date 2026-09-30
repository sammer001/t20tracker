"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { BotaoConfirmar } from "@/components/ui/BotaoConfirmar";
import { apagarDaForja } from "@/lib/forja/api";
import { registrarFalha } from "@/lib/log";

// Apagar na Forja não mexe em ficha nenhuma: quem já adicionou o poder/item
// guarda a cópia dele (ver types/forja.ts). A pergunta diz isso, para a pessoa
// não achar que está tirando o poder do herói do amigo.
export function ApagarDaForja({ id, nome }: { id: string; nome: string }) {
  const router = useRouter();
  const [erro, setErro] = useState(false);

  return (
    <div className="flex flex-col items-end gap-1">
      <BotaoConfirmar
        aria-label={`Apagar ${nome}`}
        pergunta="Apagar? Fichas que já usam ficam com a cópia delas."
        onConfirmar={async () => {
          try {
            await apagarDaForja(id);
            router.refresh();
          } catch (e) {
            registrarFalha("forja: apagar", e, { id });
            setErro(true);
          }
        }}
        className="rounded p-1.5 text-inkSoft transition-colors hover:text-alert2"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </BotaoConfirmar>
      {erro && <span className="text-xs text-alert2">Não deu pra apagar. Tente de novo.</span>}
    </div>
  );
}
