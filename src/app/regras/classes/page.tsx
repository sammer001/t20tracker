import { Catalogo } from "@/components/site/Catalogo";
import { CabecalhoDePagina } from "@/components/ui/CabecalhoDePagina";
import { pagina } from "@/components/ui/estilos";
import { allClassCards } from "@/lib/site/catalogCards";

export default function ClassesPage() {
  const cards = allClassCards();
  return (
    <main className={pagina}>
      <CabecalhoDePagina
        voltar={{ href: "/regras", rotulo: "Regras" }}
        sobretitulo="Regras · Classes"
        titulo="Quem você vai ser em Arton"
        descricao={`${cards.length} classes: as do Livro Básico e as variantes de Heróis de Arton, com PV, PM e perícias de cada uma.`}
      />
      <Catalogo cards={cards} />
    </main>
  );
}
