export type PageSize = "A4" | "Letter" | "Legal";

export interface PageSettings {
  size: PageSize;
  marginMm: number;
  orientation: "portrait" | "landscape";
  lineHeight: number;
  fontFamily: string;
  fontSizePx: number;
}

export interface DocumentRecord {
  id: string;
  title: string;
  contentHtml: string;
  contentText?: string;
  pageSettings: PageSettings;
  createdAt: string;
  updatedAt: string;
}
