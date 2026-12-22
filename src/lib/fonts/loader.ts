import { findFont, SOLAIMAN_LIPI_CDN } from "./registry";

const loaded = new Set<string>();

export function ensureFontLoaded(family: string): void {
  if (typeof document === "undefined") return;
  const key = family.toLowerCase();
  if (loaded.has(key)) return;

  const meta = findFont(family);
  const link = document.createElement("link");
  link.rel = "stylesheet";

  if (meta?.source === "maateen" || key === "solaimanlipi") {
    link.href = meta?.cdnUrl || SOLAIMAN_LIPI_CDN;
  } else {
    const encoded = encodeURIComponent(meta?.family || family).replace(/%20/g, "+");
    const weights = meta?.weights?.length ? `:wght@${meta.weights.join(";")}` : "";
    link.href = `https://fonts.googleapis.com/css2?family=${encoded}${weights}&display=swap`;
  }

  document.head.appendChild(link);
  loaded.add(key);
}
