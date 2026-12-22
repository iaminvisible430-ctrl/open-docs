import { SOLAIMAN_LIPI_CDN } from "@/lib/fonts/registry";
import { triggerDownload } from "./toText";

export function exportToHtml(title: string, html: string, fontFamily = "Inter"): void {
  const encodedFont = encodeURIComponent(fontFamily).replace(/%20/g, "+");
  const full = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <link rel="stylesheet" href="${SOLAIMAN_LIPI_CDN}" />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${encodedFont}:wght@400;500;600;700&family=Hind+Siliguri:wght@400;500;600;700&display=swap" />
  <style>
    body { font-family: '${fontFamily}', 'SolaimanLipi', 'Hind Siliguri', sans-serif; max-width: 816px; margin: 40px auto; padding: 48px; line-height: 1.65; color: #1f2937; }
    table { border-collapse: collapse; width: 100%; margin: 16px 0; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
    th { background: #f8fafc; }
    blockquote { border-left: 4px solid #2563eb; padding-left: 16px; color: #475569; margin: 16px 0; }
    img { max-width: 100%; height: auto; border-radius: 8px; }
    code { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-family: monospace; }
  </style>
</head>
<body>${html}</body>
</html>`;
  const blob = new Blob([full], { type: "text/html;charset=utf-8" });
  triggerDownload(blob, `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "document"}.html`);
}
