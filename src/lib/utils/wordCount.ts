export function countWords(text: string): number {
  const cleaned = text.replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function countCharacters(text: string): number {
  return text.replace(/\s+/g, "").length;
}
