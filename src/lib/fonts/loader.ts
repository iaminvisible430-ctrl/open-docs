import { findFont, SOLAIMAN_LIPI_CDN } from "./registry";

const loaded = new Set<string>();
const pending = new Set<string>();

export function ensureFontLoaded(family: string): void {
  if (typeof document === "undefined") return;
  const key = family.toLowerCase();
  if (loaded.has(key) || pending.has(key)) return;

  const meta = findFont(family);
  const link = document.createElement("link");
  link.rel = "stylesheet";

  if (meta?.source === "maateen" || key === "solaimanlipi") {
    link.href = meta?.cdnUrl || SOLAIMAN_LIPI_CDN;
  } else {
    const encoded = encodeURIComponent(meta?.family || family).replace(/%20/g, "+");
    const weights = meta?.weights?.length ? `:wght@${meta.weights.slice(0, 3).join(";")}` : "";
    link.href = `https://fonts.googleapis.com/css2?family=${encoded}${weights}&display=swap`;
  }

  pending.add(key);
  link.onload = () => {
    pending.delete(key);
    loaded.add(key);
  };
  link.onerror = () => {
    pending.delete(key);
  };
  document.head.appendChild(link);
}

/**
 * Loads multiple Google Fonts in a single compact CSS request so word-processor
 * font previews render accurately without flooding <head> with 100+ <link> tags.
 */
export function ensureFontsLoadedBatch(families: string[]): void {
  if (typeof document === "undefined") return;

  const toLoadGoogle: string[] = [];
  for (const raw of families) {
    const key = raw.toLowerCase();
    if (loaded.has(key) || pending.has(key)) continue;

    const meta = findFont(raw);
    if (meta?.source === "maateen" || key === "solaimanlipi") {
      ensureFontLoaded(raw);
      continue;
    }

    const name = meta?.family || raw;
    const encoded = encodeURIComponent(name).replace(/%20/g, "+");
    toLoadGoogle.push(`family=${encoded}:wght@400;600`);
    pending.add(key);
  }

  // Split into safe URL chunks (max 20 fonts per request)
  for (let i = 0; i < toLoadGoogle.length; i += 20) {
    const chunk = toLoadGoogle.slice(i, i + 20);
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${chunk.join("&")}&display=swap`;
    link.onload = () => {
      chunk.forEach((entry) => {
        const fam = decodeURIComponent(entry.replace("family=", "").split(":")[0].replace(/\+/g, " "));
        pending.delete(fam.toLowerCase());
        loaded.add(fam.toLowerCase());
      });
    };
    document.head.appendChild(link);
  }
}
