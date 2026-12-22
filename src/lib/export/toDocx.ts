import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { triggerDownload } from "./toText";

export async function exportToDocx(title: string, html: string, fontFamily = "Inter"): Promise<void> {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(html, "text/html");
  const children: Paragraph[] = [];

  parsed.body.childNodes.forEach((node) => {
    const el = node as HTMLElement;
    const text = (node.textContent || "").trim();
    if (!text) return;

    const tag = el.tagName?.toLowerCase();
    if (tag === "h1") {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          children: [new TextRun({ text, font: fontFamily, bold: true, size: 40 })],
        })
      );
    } else if (tag === "h2") {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text, font: fontFamily, bold: true, size: 32 })],
        })
      );
    } else if (tag === "h3") {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          children: [new TextRun({ text, font: fontFamily, bold: true, size: 26 })],
        })
      );
    } else {
      children.push(
        new Paragraph({
          children: [new TextRun({ text, font: fontFamily, size: 24 })],
          spacing: { after: 120 },
        })
      );
    }
  });

  if (children.length === 0) {
    children.push(new Paragraph({ children: [new TextRun({ text: " ", font: fontFamily })] }));
  }

  const doc = new Document({
    title,
    sections: [{ properties: {}, children }],
  });

  const blob = await Packer.toBlob(doc);
  const safeName = title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "document";
  triggerDownload(blob, `${safeName}.docx`);
}
