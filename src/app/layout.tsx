import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tormenta20 — Criação de Personagem",
  description: "Crie e gerencie seus personagens de Tormenta20",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-canvas text-ink antialiased">
        <header className="flex items-center justify-between border-b border-surface px-4 py-2">
          <a href="/" className="font-semibold">Tormenta20</a>
          <a href="/mesas" className="rounded bg-brand px-3 py-1 text-sm">Mesas</a>
        </header>
        {children}
      </body>
    </html>
  );
}
