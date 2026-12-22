import { DocumentRecord } from "@/types/document";
import { createDocId } from "@/lib/utils/id";
import { DEFAULT_PAGE_SETTINGS } from "./types";

const STORAGE_KEY = "opendocs_local_documents_v1";

export function loadLocalDocs(): DocumentRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as DocumentRecord[];
  } catch {
    return [];
  }
}

export function saveLocalDocs(docs: DocumentRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
  } catch {
    // Ignore quota exceeded
  }
}

export function upsertLocalDoc(doc: DocumentRecord): void {
  const docs = loadLocalDocs();
  const idx = docs.findIndex((d) => d.id === doc.id);
  if (idx >= 0) docs[idx] = doc;
  else docs.unshift(doc);
  saveLocalDocs(docs);
}

export function createLocalDoc(title = "Untitled Document", contentHtml = "<p></p>"): DocumentRecord {
  const now = new Date().toISOString();
  const doc: DocumentRecord = {
    id: createDocId(),
    title,
    contentHtml,
    pageSettings: { ...DEFAULT_PAGE_SETTINGS },
    createdAt: now,
    updatedAt: now,
  };
  upsertLocalDoc(doc);
  return doc;
}

export function deleteLocalDoc(id: string): void {
  saveLocalDocs(loadLocalDocs().filter((d) => d.id !== id));
}
