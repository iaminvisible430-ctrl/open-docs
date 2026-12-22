import { DocumentRecord, PageSettings } from "@/types/document";

export const DEFAULT_PAGE_SETTINGS: PageSettings = {
  size: "A4",
  marginMm: 22,
  orientation: "portrait",
  lineHeight: 1.65,
  fontFamily: "Inter",
  fontSizePx: 15,
};

export interface CreateDocumentInput {
  id?: string;
  title: string;
  contentHtml?: string;
  pageSettings?: Partial<PageSettings>;
}

export interface UpdateDocumentInput {
  title?: string;
  contentHtml?: string;
  pageSettings?: Partial<PageSettings>;
}

export interface StorageAdapter {
  listDocuments(): Promise<DocumentRecord[]>;
  getDocument(id: string): Promise<DocumentRecord | null>;
  createDocument(input: CreateDocumentInput): Promise<DocumentRecord>;
  updateDocument(id: string, input: UpdateDocumentInput): Promise<DocumentRecord | null>;
  appendContent(id: string, htmlChunk: string): Promise<DocumentRecord | null>;
  deleteDocument(id: string): Promise<boolean>;
}
