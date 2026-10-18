import type { Metadata } from "next";
/// <reference types="react-dom/canary" />
import Script from "next/script";
import { preload } from "react-dom";
import { unstable_rethrow } from "next/navigation";
import "./globals.css";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SiteNav } from "@/components/site/SiteNav";
import { MesaSalaProvider } from "@/components/mesa/MesaSalaProvider";
import { MesaAtivaBar } from "@/components/mesa/MesaAtivaBar";
import { registrarFalha } from "@/lib/log";

export const metadata: Metadata = {
  title: "T20 Tracker",
  description: "Fichas, mesas e regras de Tormenta20 — vivas, no navegador.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Sessão lida server-side; o SiteNav (client) só recebe o e-mail.
  let userEmail: string | null = null;
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    // Contas por username (ver lib/auth/username.ts) têm email sintético —
    // mostra o username de cadastro em vez do email fake nesse caso.
    userEmail = (user?.user_metadata?.username as string | undefined) ?? user?.email ?? null;
  } catch (e) {
    // Os sinais internos do Next (rota dinâmica, redirect, notFound) viajam
    // como exceção e têm que passar. Sem isto o catch os engolia, e o build
    // registrava um falso "erro" por rota ao tentar o prerender.
    unstable_rethrow(e);
    registrarFalha("layout: usuário", e);
    userEmail = null; // Supabase indisponível → nav deslogada (degradação graciosa)
  }

  // Fonte de títulos usada já na primeira dobra: baixa junto com o CSS em vez
  // de esperar o navegador descobrir o @font-face. Via preload() e não <link>
  // no JSX — o React içava a tag e o HTML saía com o preload duplicado.
  preload("/fonts/Tormenta20x.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });

  return (
    // suppressHydrationWarning: o script inline abaixo põe data-theme="dark"
    // no <html> ANTES da hidratação (é o que evita o flash de tema claro), e
    // o React acusava o atributo divergente do HTML do servidor. Vale só para
    // os atributos deste elemento, não para a árvore.
    <html lang="pt-BR" suppressHydrationWarning>
      <body className="bg-canvas text-ink antialiased">
        <Script
          id="theme-bootstrap"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('t20-theme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}",
          }}
        />
        <SiteNav userEmail={userEmail} />
        {/* A presença da mesa vive AQUI, acima das rotas: o jogador que sai de
            /mesas/[id] pra abrir a ficha ou ler uma regra continua on-line pro
            grupo. A barra mostra isso (e o botão de sair) fora da sala. */}
        <MesaSalaProvider>
          <MesaAtivaBar />
          {children}
        </MesaSalaProvider>
      </body>
    </html>
  );
}
