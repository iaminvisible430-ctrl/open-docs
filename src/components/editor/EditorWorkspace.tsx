"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useEditor, EditorContent } from "@tiptap/react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  CheckSquare,
  Code,
  Download,
  FileText,
  Heading1,
  Heading2,
  Highlighter,
  Image as ImageIcon,
  Italic,
  LayoutGrid,
  Link as LinkIcon,
  List,
  ListOrdered,
  PanelLeft,
  Quote,
  Redo2,
  Shapes,
  Sigma,
  Sparkles,
  Strikethrough,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo2,
  BarChart3,
} from "lucide-react";
import { createEditorExtensions } from "@/lib/editor/extensions";
import { convertDelimitersToMathHtml } from "@/lib/editor/mathExtension";
import { ensureFontLoaded } from "@/lib/fonts/loader";
import { exportToDocx } from "@/lib/export/toDocx";
import { exportToHtml } from "@/lib/export/toHtml";
import { exportToMarkdown } from "@/lib/export/toMarkdown";
import { exportToPdf } from "@/lib/export/toPdf";
import { exportToText } from "@/lib/export/toText";
import { loadLocalDocs, upsertLocalDoc } from "@/lib/storage/localAdapter";
import { DEFAULT_PAGE_SETTINGS } from "@/lib/storage/types";
import { countCharacters, countWords } from "@/lib/utils/wordCount";
import { DocumentRecord, PageSize } from "@/types/document";
import FontPicker from "./FontPicker";
import EquationModal from "./EquationModal";
import { CustomPageDimensions, FontSizePicker, LineHeightPicker, PageSetupPicker } from "./CustomPickers";

interface Props {
  docId: string;
}

interface OutlineItem {
  level: number;
  text: string;
}

const TEXT_COLORS = ["#18181b", "#52525b", "#dc2626", "#2563eb", "#059669", "#7c3aed", "#d97706"];

export default function EditorWorkspace({ docId }: Props) {
  const [title, setTitle] = useState("Untitled Document");
  const [fontFamily, setFontFamily] = useState("Inter");
  const [fontSizePx, setFontSizePx] = useState(15);
  const [lineHeight, setLineHeight] = useState(1.6);
  const [pageSetup, setPageSetup] = useState<CustomPageDimensions>({
    name: "A4",
    widthMm: 210,
    heightMm: 297,
    marginMm: 22,
  });
  const [showOutline, setShowOutline] = useState(true);
  const [showExport, setShowExport] = useState(false);
  const [showEquation, setShowEquation] = useState(false);
  const [showInsert, setShowInsert] = useState<"none" | "shape" | "chart" | "info">("none");
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const [zoom, setZoom] = useState(100);
  const [outline, setOutline] = useState<OutlineItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: createEditorExtensions(),
    content: "<p></p>",
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      setSaveState("saving");
      const html = ed.getHTML();

      const headings: OutlineItem[] = [];
      ed.state.doc.descendants((node) => {
        if (node.type.name === "heading" && node.textContent.trim()) {
          headings.push({ level: node.attrs.level, text: node.textContent.trim() });
        }
      });
      setOutline(headings);

      const now = new Date().toISOString();
      const normalizedSize = (["A4", "Letter", "Legal"].includes(pageSetup.name) ? pageSetup.name : "A4") as PageSize;
      const record: DocumentRecord = {
        id: docId,
        title,
        contentHtml: html,
        pageSettings: { ...DEFAULT_PAGE_SETTINGS, fontFamily, fontSizePx, lineHeight, size: normalizedSize, marginMm: pageSetup.marginMm },
        createdAt: now,
        updatedAt: now,
      };
      upsertLocalDoc(record);
      fetch(`/api/documents/${docId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, contentHtml: html, pageSettings: record.pageSettings }),
      }).catch(() => undefined);
      setTimeout(() => setSaveState("saved"), 200);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const local = loadLocalDocs().find((d) => d.id === docId);
    if (local) {
      setTitle(local.title);
      const fam = local.pageSettings?.fontFamily || "Inter";
      setFontFamily(fam);
      ensureFontLoaded(fam);
      if (local.pageSettings?.fontSizePx) setFontSizePx(local.pageSettings.fontSizePx);
      if (local.pageSettings?.lineHeight) setLineHeight(local.pageSettings.lineHeight);
      editor.commands.setContent(local.contentHtml, false);
      return;
    }
    fetch(`/api/documents/${docId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.document) {
          setTitle(data.document.title);
          const fam = data.document.pageSettings?.fontFamily || "Inter";
          setFontFamily(fam);
          ensureFontLoaded(fam);
          editor.commands.setContent(data.document.contentHtml, false);
        }
      })
      .catch(() => undefined);
  }, [docId, editor]);

  const plainText = editor?.getText() || "";
  const words = useMemo(() => countWords(plainText), [plainText]);
  const chars = useMemo(() => countCharacters(plainText), [plainText]);

  function applyFont(family: string) {
    ensureFontLoaded(family);
    setFontFamily(family);
    editor?.chain().focus().setFontFamily(family).run();
  }

  function insertEquation(latex: string, displayMode: boolean) {
    if (!editor) return;
    if (displayMode) {
      editor.chain().focus().insertContent({ type: "mathBlock", attrs: { latex } }).run();
    } else {
      editor.chain().focus().insertContent({ type: "mathInline", attrs: { latex } }).run();
    }
  }

  function autoRenderAllLatexInDoc() {
    if (!editor) return;
    const html = editor.getHTML();
    const converted = convertDelimitersToMathHtml(html);
    if (converted !== html) {
      editor.commands.setContent(converted, true);
    }
  }

  function insertShape(kind: "box" | "pill" | "callout" | "banner") {
    const snippets: Record<typeof kind, string> = {
      box: `<div style="border:1.5px solid #2563eb;border-radius:8px;padding:14px 16px;background:#f8fafc;margin:12px 0;"><strong>Callout Box</strong><p>Add supporting notes here.</p></div>`,
      pill: `<p><span style="display:inline-block;padding:2px 10px;border-radius:999px;background:#f1f5f9;color:#0f172a;font-size:12px;font-weight:600;border:1px solid #cbd5e1;">STATUS</span></p>`,
      callout: `<blockquote><strong>Note:</strong> Important takeaway or বাংলা annotation.</blockquote>`,
      banner: `<div style="padding:16px 20px;border-radius:8px;background:#18181b;color:#ffffff;margin:12px 0;"><strong>Section Header</strong><p style="color:#d4d4d8;">Concise executive overview.</p></div>`,
    };
    editor?.chain().focus().insertContent(snippets[kind]).run();
    setShowInsert("none");
  }

  function insertChartTable() {
    editor
      ?.chain()
      .focus()
      .insertContent(
        `<h3>Data Summary</h3><table><tr><th>Period</th><th>Value</th><th>Distribution</th></tr><tr><td>Q1</td><td>42</td><td>████████░░ 42%</td></tr><tr><td>Q2</td><td>68</td><td>█████████████░░ 68%</td></tr><tr><td>Q3</td><td>91</td><td>██████████████████░ 91%</td></tr></table>`
      )
      .run();
    setShowInsert("none");
  }

  function insertInfographic() {
    editor
      ?.chain()
      .focus()
      .insertContent(
        `<table><tr><th>123 Fonts</th><th>KaTeX Math</th><th>Zero-OAuth MCP</th></tr><tr><td>English, বাংলা &amp; SolaimanLipi</td><td>Inline &amp; Block LaTeX rendering</td><td>Direct AI agent endpoint /mcp</td></tr></table>`
      )
      .run();
    setShowInsert("none");
  }

  function handleImageUpload(file: File | undefined) {
    if (!file || !editor) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        editor.chain().focus().setImage({ src: reader.result }).run();
      }
    };
    reader.readAsDataURL(file);
  }

  const pageWidthPx = Math.round((pageSetup.widthMm / 25.4) * 96);
  const pageMinHeightPx = Math.round((pageSetup.heightMm / 25.4) * 96);
  const paddingPx = Math.round((pageSetup.marginMm / 25.4) * 96);

  return (
    <div className="min-h-screen bg-[#f1f3f5]">
      {/* Professional desktop-style top header */}
      <header className="no-print sticky top-0 z-30 border-b border-zinc-200 bg-white">
        {/* Title & menu row */}
        <div className="flex items-center justify-between border-b border-zinc-100 px-3 py-1.5">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-100"
              title="Back to Documents"
            >
              <FileText className="h-5 w-5 text-blue-600" />
            </Link>
            <div>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-60 rounded border border-transparent px-1.5 py-0.5 text-sm font-medium text-zinc-900 outline-none hover:border-zinc-200 focus:border-blue-600 focus:bg-white"
              />
              <div className="flex items-center gap-2 px-1.5 text-[11px] text-zinc-500">
                <button onClick={() => setShowExport(true)} className="hover:text-zinc-900">File</button>
                <button onClick={() => setShowEquation(true)} className="hover:text-zinc-900">Insert Equation</button>
                <button onClick={autoRenderAllLatexInDoc} className="hover:text-zinc-900">Render LaTeX</button>
                <Link href="/mcp-hub" className="hover:text-zinc-900">MCP</Link>
                <span className="text-zinc-300">·</span>
                <span>{saveState === "saving" ? "Saving..." : "Saved"}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowOutline((v) => !v)}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium ${
                showOutline ? "border-zinc-300 bg-zinc-100 text-zinc-900" : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              <PanelLeft className="h-3.5 w-3.5" />
              Outline
            </button>
            <PageSetupPicker value={pageSetup} onChange={setPageSetup} />
            <button
              onClick={() => setShowExport(true)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md bg-zinc-900 px-3 text-xs font-medium text-white hover:bg-zinc-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
          </div>
        </div>

        {/* Crisp single-line formatting ribbon */}
        <div className="flex flex-wrap items-center gap-1 bg-[#f8f9fa] px-3 py-1.5">
          <ToolbarBtn onClick={() => editor?.chain().focus().undo().run()} title="Undo (Ctrl+Z)"><Undo2 className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().redo().run()} title="Redo (Ctrl+Y)"><Redo2 className="h-3.5 w-3.5" /></ToolbarBtn>
          <Divider />

          <FontPicker value={fontFamily} onChange={applyFont} />
          <FontSizePicker value={fontSizePx} onChange={setFontSizePx} />
          <LineHeightPicker value={lineHeight} onChange={setLineHeight} />
          <Divider />

          <ToolbarBtn onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()} title="Heading 1"><Heading1 className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading 2"><Heading2 className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleBold().run()} title="Bold (Ctrl+B)"><Bold className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleItalic().run()} title="Italic (Ctrl+I)"><Italic className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleUnderline().run()} title="Underline (Ctrl+U)"><UnderlineIcon className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleStrike().run()} title="Strikethrough"><Strikethrough className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleHighlight({ color: "#fef08a" }).run()} title="Highlight"><Highlighter className="h-3.5 w-3.5" /></ToolbarBtn>

          <div className="flex items-center gap-1 px-1">
            {TEXT_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => editor?.chain().focus().setColor(hex).run()}
                style={{ backgroundColor: hex }}
                className="h-3.5 w-3.5 rounded-sm border border-black/15 transition hover:scale-110"
                title={`Color ${hex}`}
              />
            ))}
          </div>
          <Divider />

          <ToolbarBtn onClick={() => editor?.chain().focus().setTextAlign("left").run()} title="Align left"><AlignLeft className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().setTextAlign("center").run()} title="Align center"><AlignCenter className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().setTextAlign("right").run()} title="Align right"><AlignRight className="h-3.5 w-3.5" /></ToolbarBtn>
          <Divider />

          <ToolbarBtn onClick={() => editor?.chain().focus().toggleBulletList().run()} title="Bullet list"><List className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleOrderedList().run()} title="Numbered list"><ListOrdered className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleTaskList().run()} title="Checklist"><CheckSquare className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleBlockquote().run()} title="Blockquote"><Quote className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleCodeBlock().run()} title="Code block"><Code className="h-3.5 w-3.5" /></ToolbarBtn>
          <Divider />

          {/* Dedicated Equation controls */}
          <button
            type="button"
            onClick={() => setShowEquation(true)}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
            title="Insert LaTeX Equation"
          >
            <Sigma className="h-3.5 w-3.5 text-blue-600" />
            <span>Equation</span>
          </button>
          <button
            type="button"
            onClick={autoRenderAllLatexInDoc}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            title="Convert all $...$ and $$...$$ LaTeX in document into real rendered math"
          >
            <Sparkles className="h-3 w-3 text-emerald-600" />
            <span>Auto-Math</span>
          </button>
          <Divider />

          <ToolbarBtn
            onClick={() => {
              const url = window.prompt("Enter link URL:");
              if (url) editor?.chain().focus().setLink({ href: url }).run();
            }}
            title="Insert link"
          >
            <LinkIcon className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <ToolbarBtn onClick={() => fileInputRef.current?.click()} title="Insert image"><ImageIcon className="h-3.5 w-3.5" /></ToolbarBtn>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e.target.files?.[0])} />
          <ToolbarBtn onClick={() => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} title="Insert table"><TableIcon className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => setShowInsert(showInsert === "shape" ? "none" : "shape")} title="Insert shape"><Shapes className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => setShowInsert(showInsert === "chart" ? "none" : "chart")} title="Insert chart"><BarChart3 className="h-3.5 w-3.5" /></ToolbarBtn>
          <ToolbarBtn onClick={() => setShowInsert(showInsert === "info" ? "none" : "info")} title="Insert infographic"><LayoutGrid className="h-3.5 w-3.5" /></ToolbarBtn>
        </div>

        {showInsert !== "none" && (
          <div className="flex flex-wrap items-center gap-2 border-t border-zinc-200 bg-white px-4 py-1.5 text-xs">
            {showInsert === "shape" && (
              <>
                <span className="font-medium text-zinc-500">Insert shape:</span>
                <button onClick={() => insertShape("box")} className="rounded border border-zinc-200 px-2 py-0.5 hover:bg-zinc-100">Box</button>
                <button onClick={() => insertShape("pill")} className="rounded border border-zinc-200 px-2 py-0.5 hover:bg-zinc-100">Badge</button>
                <button onClick={() => insertShape("callout")} className="rounded border border-zinc-200 px-2 py-0.5 hover:bg-zinc-100">Callout</button>
                <button onClick={() => insertShape("banner")} className="rounded border border-zinc-200 px-2 py-0.5 hover:bg-zinc-100">Banner</button>
              </>
            )}
            {showInsert === "chart" && (
              <>
                <span className="font-medium text-zinc-500">Insert chart:</span>
                <button onClick={insertChartTable} className="rounded border border-zinc-200 px-2 py-0.5 hover:bg-zinc-100">Progress Table</button>
              </>
            )}
            {showInsert === "info" && (
              <>
                <span className="font-medium text-zinc-500">Insert infographic:</span>
                <button onClick={insertInfographic} className="rounded border border-zinc-200 px-2 py-0.5 hover:bg-zinc-100">3-Column KPI Grid</button>
              </>
            )}
          </div>
        )}
      </header>

      {/* Workspace Body */}
      <div className="flex">
        {showOutline && (
          <aside className="no-print hidden w-56 shrink-0 border-r border-zinc-200 bg-[#fafafa] p-4 md:block">
            <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Outline
            </div>
            {outline.length === 0 ? (
              <p className="text-xs leading-relaxed text-zinc-400">
                Add headings (H1–H3) to build a live document outline.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {outline.map((h, i) => (
                  <li
                    key={i}
                    style={{ paddingLeft: `${(h.level - 1) * 10}px` }}
                    className="truncate rounded px-1.5 py-0.5 text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-900"
                  >
                    {h.text}
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}

        <main className="flex-1 overflow-x-auto px-6 pb-20 pt-5">
          {/* Ruler */}
          <div
            style={{ width: `${pageWidthPx}px` }}
            className="no-print editor-ruler mx-auto mb-3 h-4 rounded-sm border border-zinc-200 bg-white"
          />

          {/* Realistic Page Canvas */}
          <div
            style={{
              width: `${pageWidthPx}px`,
              minHeight: `${pageMinHeightPx}px`,
              padding: `${paddingPx}px`,
              transform: `scale(${zoom / 100})`,
              transformOrigin: "top center",
              fontFamily: `'${fontFamily}', 'SolaimanLipi', 'Hind Siliguri', sans-serif`,
              fontSize: `${fontSizePx}px`,
              lineHeight,
            }}
            className="print-paper mx-auto border border-zinc-300/80 bg-white shadow-[0_1px_4px_rgba(0,0,0,0.06),0_12px_32px_rgba(0,0,0,0.04)]"
          >
            <EditorContent editor={editor} />
          </div>
        </main>
      </div>

      {/* Subtle status bar */}
      <footer className="no-print fixed bottom-0 left-0 right-0 flex items-center justify-between border-t border-zinc-200 bg-white px-4 py-1 text-[11px] text-zinc-500">
        <div className="flex items-center gap-3">
          <span>{words} words</span>
          <span>{chars} characters</span>
          <span className="hidden sm:inline">
            {pageSetup.name} ({pageSetup.widthMm}×{pageSetup.heightMm} mm)
          </span>
          <span className="hidden sm:inline">Font: <strong className="font-medium text-zinc-800">{fontFamily}</strong></span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setZoom((z) => Math.max(60, z - 10))} className="rounded px-1.5 hover:bg-zinc-100">−</button>
          <span className="w-10 text-center font-medium text-zinc-700">{zoom}%</span>
          <button onClick={() => setZoom((z) => Math.min(180, z + 10))} className="rounded px-1.5 hover:bg-zinc-100">+</button>
        </div>
      </footer>

      {/* Equation Composer Modal */}
      <EquationModal open={showEquation} onClose={() => setShowEquation(false)} onInsert={insertEquation} />

      {/* Export Modal */}
      {showExport && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-2xl">
            <h3 className="text-sm font-semibold text-zinc-900">Export Document</h3>
            <p className="mt-1 text-xs text-zinc-500">
              PDF uses native print shaping so both KaTeX equations and Bengali যুক্তাক্ষর render accurately.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={() => exportToDocx(title, editor?.getHTML() || "", fontFamily)} className="rounded-lg border border-zinc-200 p-3 text-left text-xs font-medium hover:border-zinc-400 hover:bg-zinc-50">Word (.docx)</button>
              <button onClick={() => { setShowExport(false); setTimeout(exportToPdf, 150); }} className="rounded-lg border border-zinc-200 p-3 text-left text-xs font-medium hover:border-zinc-400 hover:bg-zinc-50">PDF (.pdf)</button>
              <button onClick={() => exportToMarkdown(editor?.getHTML() || "", `${title}.md`)} className="rounded-lg border border-zinc-200 p-3 text-left text-xs font-medium hover:border-zinc-400 hover:bg-zinc-50">Markdown (.md)</button>
              <button onClick={() => exportToHtml(title, editor?.getHTML() || "", fontFamily)} className="rounded-lg border border-zinc-200 p-3 text-left text-xs font-medium hover:border-zinc-400 hover:bg-zinc-50">HTML (.html)</button>
              <button onClick={() => exportToText(editor?.getHTML() || "", `${title}.txt`)} className="rounded-lg border border-zinc-200 p-3 text-left text-xs font-medium hover:border-zinc-400 hover:bg-zinc-50">Plain Text (.txt)</button>
              <button
                onClick={() => {
                  const blob = new Blob([JSON.stringify({ id: docId, title, contentHtml: editor?.getHTML() }, null, 2)], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `${title}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="rounded-lg border border-zinc-200 p-3 text-left text-xs font-medium hover:border-zinc-400 hover:bg-zinc-50"
              >
                JSON (.json)
              </button>
            </div>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setShowExport(false)} className="rounded-md bg-zinc-900 px-4 py-1.5 text-xs font-medium text-white">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ToolbarBtn({ onClick, title, children }: { onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-700 transition hover:bg-zinc-200/80 hover:text-zinc-950"
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="mx-1 h-4 w-px bg-zinc-300" />;
}
