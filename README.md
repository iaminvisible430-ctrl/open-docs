# OpenDocs

A free, open-source, Google Docs–style web document editor built with **Next.js (App Router)**, **Tiptap**, **Tailwind CSS**, **Recharts**, and a **zero-OAuth remote MCP server** at `/mcp`.

## Features

- **Google Docs–class Rich Text Editor:** Headings, bold, italic, underline, strike, subscript, superscript, text/highlight colors, alignments, bullet/numbered/task lists, blockquotes, code blocks, links, horizontal rules, and auto-Markdown rendering.
- **110+ Fonts (English + Bengali + SolaimanLipi):** Dynamic lazy-loaded Google Fonts plus **SolaimanLipi** via Maateen CSS CDN (`fonts.maateen.me/solaiman-lipi/font.css`).
- **Visual Blocks & Assets:** Resizable tables, SVG shapes (rectangle, rounded box, circle, diamond, arrow, badge), interactive charts (bar, line, area, pie), infographic blocks (KPI grid, process timeline, comparison card), and image embeds.
- **Multi-Format Exports:** `.docx` (Word), print-calibrated `.pdf` (preserves Bengali conjuncts cleanly via HarfBuzz/Chromium), `.md` (GFM Markdown), standalone `.html` (includes font CDN links), `.txt`, and `.json`.
- **Zero-Auth Remote MCP Server (`/mcp`):** Stateless Streamable HTTP JSON-RPC 2.0 endpoint ready for any AI agent without OAuth.
- **Vercel Ready:** Zero-config deployment connected directly to GitHub so every commit triggers a fresh build.

## Connecting AI Agents to `/mcp`

Add this to your MCP client configuration (replace `<your-domain>` with your Vercel deployment URL):

```json
{
  "mcpServers": {
    "open-docs": {
      "url": "https://<your-domain>/mcp",
      "transport": "http"
    }
  }
}
```

### Exposed MCP Tools
- `list_documents` — List all documents
- `get_document` — Fetch a document by ID
- `create_document` — Create a new document from HTML or Markdown
- `update_document` — Replace document title/content
- `append_content` — Append HTML or Markdown to an existing document
- `delete_document` — Delete a document by ID

## Local Setup

```bash
npm install
npm run dev
```

## Optional Persistent Storage for Serverless MCP

For durable multi-session persistence across Vercel serverless cold starts, add free-tier Upstash Redis credentials in your Vercel project environment variables:

```env
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...
```

## License

MIT — free and open source for anyone.
