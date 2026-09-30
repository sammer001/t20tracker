import type { NextConfig } from "next";

// As páginas de ficha moravam em /personagens e passaram para /herois (o app
// chama o personagem de "herói" na interface). Os endereços antigos continuam
// valendo: favoritos, links compartilhados e buscas caem na página nova. O
// redirecionamento preserva a query string (ex.: /personagens/criar?mesa=…).
const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/personagens", destination: "/herois", permanent: true },
      { source: "/personagens/:caminho*", destination: "/herois/:caminho*", permanent: true },
    ];
  },
};

export default nextConfig;
