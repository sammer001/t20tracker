import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tormenta20 — Criação de Personagem",
  description: "Crie e gerencie seus personagens de Tormenta20",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-canvas text-ink antialiased">{children}</body>
    </html>
  );
}
