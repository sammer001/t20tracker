import Link from "next/link";
import { Flame } from "lucide-react";
import { ForjaPlaceholder } from "@/components/site/ForjaPlaceholder";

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
        <Link href="/forja/criar" className="rounded-full bg-brand px-6 py-3 font-sans text-sm font-bold text-surface transition-colors hover:bg-brandDark">
          Forjar conteúdo
        </Link>
        <Link href="/forja/minha" className="rounded-full border border-line px-6 py-3 font-sans text-sm font-bold text-ink transition-colors hover:border-brand hover:text-brand">
          Minha Forja
        </Link>
      </div>
    </ForjaPlaceholder>
  );
}
