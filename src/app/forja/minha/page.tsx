import { Package } from "lucide-react";
import { ForjaPlaceholder } from "@/components/site/ForjaPlaceholder";

export default function MinhaForjaPage() {
  return (
    <ForjaPlaceholder
      Icon={Package}
      title="Minha Forja"
      description="Suas criações num lugar só — rascunhos, publicadas e o que a comunidade achou delas."
    />
  );
}
