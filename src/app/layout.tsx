import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "T20 Tracker",
  description: "Fichas, mesas e regras de Tormenta20 — vivas, no navegador.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-canvas text-ink antialiased">
        {/* Tema antes do paint: lê localStorage e marca o <html>. Inline e
            síncrono de propósito — elimina o flash claro→escuro. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('t20-theme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}",
          }}
        />
        <header className="flex items-center justify-between border-b border-surface px-4 py-2">
          <a href="/" className="font-semibold">Tormenta20</a>
          <a href="/mesas" className="rounded bg-brand px-3 py-1 text-sm">Mesas</a>
        </header>
        {children}
      </body>
    </html>
  );
}
