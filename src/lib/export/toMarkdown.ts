import TurndownService from "turndown";
import { triggerDownload } from "./toText";

export function htmlToMarkdown(html: string): string {
  const service = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced" });
  return service.turndown(html);
}

export function exportToMarkdown(html: string, filename = "document.md"): void {
  const md = htmlToMarkdown(html);
  const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
  triggerDownload(blob, filename);
}
