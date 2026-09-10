// ============================================================
// GATE DE AMBIENTE DAS ROTAS DE DESENVOLVIMENTO
// ============================================================
// `/dev/*` são playgrounds de UI: a sala com roster falso, a ficha com dados
// fixos, a paleta de componentes. Servem pra olhar layout sem dois navegadores
// logados e um Supabase de pé — e não têm nada que deva ir ao ar.
//
// O gate mora num LAYOUT, não em cada page: layout envolve a subárvore inteira,
// então uma rota nova em /dev nasce protegida. Dez cópias de um `if` no topo de
// dez arquivos protegeriam só as dez que existem hoje, e a décima primeira
// entraria em produção sem que ninguém percebesse.
//
// Server Component de propósito: a decisão precisa acontecer no servidor. Num
// client component, `process.env.NODE_ENV` é inlinado no bundle e a página
// ainda seria baixada pelo navegador antes de se esconder.

import { notFound } from "next/navigation";

export default function DevLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return <>{children}</>;
}
