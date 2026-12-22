import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenDocs — Document Studio",
  description:
    "Open-source word processor with 120+ English & Bengali fonts (including SolaimanLipi), live KaTeX LaTeX math equations, Markdown shortcuts, DOCX/PDF export, and zero-OAuth /mcp.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.css"
          crossOrigin="anonymous"
        />
      </head>
      <body className="antialiased min-h-screen bg-[#f4f5f7] text-[#18181b]">{children}</body>
    </html>
  );
}
