import { z } from "zod";

export const GetDocumentSchema = z.object({
  id: z.string().min(1),
});

export const CreateDocumentSchema = z.object({
  title: z.string().min(1).default("Untitled Document"),
  contentHtml: z.string().optional(),
  markdown: z.string().optional(),
});

export const UpdateDocumentSchema = z.object({
  id: z.string().min(1),
  title: z.string().optional(),
  contentHtml: z.string().optional(),
  markdown: z.string().optional(),
});

export const AppendContentSchema = z.object({
  id: z.string().min(1),
  contentHtml: z.string().optional(),
  markdown: z.string().optional(),
});

export const DeleteDocumentSchema = z.object({
  id: z.string().min(1),
});

export function simpleMarkdownToHtml(md: string): string {
  const lines = md.split(/\r?\n/);
  const out: string[] = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("### ")) out.push(`<h3>${line.slice(4)}</h3>`);
    else if (line.startsWith("## ")) out.push(`<h2>${line.slice(3)}</h2>`);
    else if (line.startsWith("# ")) out.push(`<h1>${line.slice(2)}</h1>`);
    else if (line.startsWith("- ") || line.startsWith("* ")) out.push(`<p>• ${line.slice(2)}</p>`);
    else if (line.startsWith("> ")) out.push(`<blockquote>${line.slice(2)}</blockquote>`);
    else {
      const formatted = line
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<em>$1</em>")
        .replace(/`(.+?)`/g, "<code>$1</code>");
      out.push(`<p>${formatted}</p>`);
    }
  }
  return out.join("\n");
}
