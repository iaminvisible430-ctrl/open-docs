import { DocumentRecord } from "@/types/document";
import { createDocId } from "@/lib/utils/id";
import { CreateDocumentInput, DEFAULT_PAGE_SETTINGS, StorageAdapter, UpdateDocumentInput } from "./types";

const WELCOME_HTML = `
<h1>Welcome to OpenDocs</h1>
<p>OpenDocs is a free, open-source document studio with <strong>110+ English &amp; Bengali Google Fonts</strong>, <strong>SolaimanLipi</strong> (via Maateen CSS CDN), auto-Markdown shortcuts, tables, SVG shapes, charts, infographics, and multi-format exports.</p>
<p style="font-family: 'SolaimanLipi', 'Hind Siliguri', sans-serif; font-size: 16px;">বাংলা লেখার জন্য সোলাইমান লিপি এবং ১০টিরও বেশি গুগল বাংলা ফন্ট সংযুক্ত আছে। আপনি সরাসরি ইউনিকোড বাংলা লিখে PDF বা DOCX আকারে এক্সপোর্ট করতে পারবেন।</p>
<h2>Quick Markdown Shortcuts</h2>
<ul>
  <li>Type <code># </code>, <code>## </code>, or <code>### </code> for headings</li>
  <li>Type <code>- </code> for bullet lists or <code>[ ] </code> for task checklists</li>
  <li>Type <code>&gt; </code> for blockquotes or <code>\`\`\`</code> for code blocks</li>
  <li>Connect any AI agent directly to <code>/mcp</code> — no OAuth required</li>
</ul>
<table>
  <tr><th>Capability</th><th>Status</th><th>Notes</th></tr>
  <tr><td>110+ EN &amp; BN Fonts</td><td>Included</td><td>Lazy-loaded Google Fonts + SolaimanLipi</td></tr>
  <tr><td>Export Formats</td><td>Included</td><td>DOCX, PDF, Markdown, HTML, TXT, JSON</td></tr>
  <tr><td>Remote MCP (/mcp)</td><td>Online</td><td>Zero-OAuth Streamable HTTP JSON-RPC 2.0</td></tr>
</table>
`.trim();

function getGlobalMap(): Map<string, DocumentRecord> {
  const g = globalThis as unknown as { __openDocsMap?: Map<string, DocumentRecord> };
  if (!g.__openDocsMap) {
    const now = new Date().toISOString();
    g.__openDocsMap = new Map<string, DocumentRecord>([
      [
        "welcome-doc",
        {
          id: "welcome-doc",
          title: "Welcome to OpenDocs (বাংলা + English)",
          contentHtml: WELCOME_HTML,
          pageSettings: { ...DEFAULT_PAGE_SETTINGS },
          createdAt: now,
          updatedAt: now,
        },
      ],
    ]);
  }
  return g.__openDocsMap;
}

export const memoryAdapter: StorageAdapter = {
  async listDocuments() {
    return Array.from(getGlobalMap().values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },
  async getDocument(id) {
    return getGlobalMap().get(id) ?? null;
  },
  async createDocument(input: CreateDocumentInput) {
    const id = input.id || createDocId();
    const now = new Date().toISOString();
    const doc: DocumentRecord = {
      id,
      title: input.title || "Untitled Document",
      contentHtml: input.contentHtml || "<p></p>",
      pageSettings: { ...DEFAULT_PAGE_SETTINGS, ...(input.pageSettings || {}) },
      createdAt: now,
      updatedAt: now,
    };
    getGlobalMap().set(id, doc);
    return doc;
  },
  async updateDocument(id, input: UpdateDocumentInput) {
    const map = getGlobalMap();
    const existing = map.get(id);
    if (!existing) return null;
    const updated: DocumentRecord = {
      ...existing,
      title: input.title ?? existing.title,
      contentHtml: input.contentHtml ?? existing.contentHtml,
      pageSettings: { ...existing.pageSettings, ...(input.pageSettings || {}) },
      updatedAt: new Date().toISOString(),
    };
    map.set(id, updated);
    return updated;
  },
  async appendContent(id, htmlChunk) {
    const map = getGlobalMap();
    const existing = map.get(id);
    if (!existing) return null;
    const updated: DocumentRecord = {
      ...existing,
      contentHtml: `${existing.contentHtml}\n${htmlChunk}`,
      updatedAt: new Date().toISOString(),
    };
    map.set(id, updated);
    return updated;
  },
  async deleteDocument(id) {
    return getGlobalMap().delete(id);
  },
};
