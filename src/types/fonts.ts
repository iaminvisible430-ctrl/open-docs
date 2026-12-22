export type FontScript = "latin" | "bengali";
export type FontSource = "google" | "maateen";

export interface FontDefinition {
  family: string;
  label: string;
  category: "sans-serif" | "serif" | "display" | "monospace" | "handwriting";
  script: FontScript;
  source: FontSource;
  weights?: number[];
  cdnUrl?: string;
}
