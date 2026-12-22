# Contributing to OpenDocs

OpenDocs is free, open source, and MIT licensed.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The remote MCP endpoint is available at `http://localhost:3000/mcp`.

## Pull Request Checklist

1. Run `npm run typecheck` and `npm run build` before opening a PR.
2. Keep font additions in `src/lib/fonts/registry.ts` with proper `script` tags (`latin` or `bengali`).
3. Ensure any new MCP tool validates input with Zod inside `src/lib/mcp/schemas.ts`.
