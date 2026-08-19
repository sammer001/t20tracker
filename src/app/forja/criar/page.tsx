import { Wrench } from "lucide-react";
import { ForjaPlaceholder } from "@/components/site/ForjaPlaceholder";

export default function ForjarConteudoPage() {
  return (
    <ForjaPlaceholder
      Icon={Wrench}
      title="Forjar Conteúdo"
      description="Um editor guiado pelo mesmo motor de regras da ficha: você descreve a ideia, o sistema garante que ela funcione em jogo."
    />
  );
}
