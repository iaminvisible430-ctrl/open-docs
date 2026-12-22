import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenDocs — Open-Source Rich Text Studio & MCP Server",
  description:
    "Google Docs–style web editor with 110+ English & Bengali Google Fonts, SolaimanLipi, Markdown, tables, shapes, charts, infographics, DOCX/PDF export, and zero-OAuth /mcp.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-canvas text-ink">{children}</body>
    </html>
  );
}
