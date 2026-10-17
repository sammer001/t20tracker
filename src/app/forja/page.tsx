import Link from "next/link";
import { Flame } from "lucide-react";
import { ForjaPlaceholder } from "@/components/site/ForjaPlaceholder";
import { botaoPrimario, botaoSecundario } from "@/components/ui/estilos";

// A vitrine pública (explorar, avaliar, copiar) é uma fase própria — pede
// moderação. Criar e guardar as próprias criações já funciona.
export default function ForjaPage() {
  return (
    <ForjaPlaceholder
      Icon={Flame}
      title="Explorar a Forja"
      description="Raças, classes, poderes e itens criados pela comunidade — avaliados, versionados e prontos para entrar na sua mesa."
    >
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/forja/criar" className={botaoPrimario}>
          Forjar conteúdo
        </Link>
        <Link href="/forja/minha" className={botaoSecundario}>
          Minha Forja
        </Link>
      </div>
    </ForjaPlaceholder>
  );
}
