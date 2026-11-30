import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vetia · Clínica Veterinária",
  description:
    "Sistema de gestão de clínica veterinária — agenda, atendimento, estoque e pagamentos sobre Next.js e MySQL.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
