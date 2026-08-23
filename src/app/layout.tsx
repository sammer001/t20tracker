import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SiteNav } from "@/components/site/SiteNav";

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
  } catch {
    userEmail = null; // Supabase indisponível → nav deslogada (degradação graciosa)
  }

  return (
    <html lang="pt-BR">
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
        {children}
      </body>
    </html>
  );
}
