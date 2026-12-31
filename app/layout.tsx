import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Solidity School AI Tutor — Powered by ts-agent-school',
  description:
    'Interactive AI mentor for Aniket-Engg/solidity-school built from first principles in TypeScript with Zod tool routing and Agentic RAG.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-slate-900 text-zinc-100 antialiased selection:bg-emerald-500/30">
        {children}
      </body>
    </html>
  );
}
