"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useEditor, EditorContent } from "@tiptap/react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  BarChart3,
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
  Plug,
  Quote,
  Redo2,
  Shapes,
  Strikethrough,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";
import { createEditorExtensions } from "@/lib/editor/extensions";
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

interface Props {
  docId: string;
}

interface OutlineItem {
  level: number;
  text: string;
}

const TEXT_COLORS = ["#1f2937", "#dc2626", "#2563eb", "#059669", "#7c3aed", "#d97706"];

export default function EditorWorkspace({ docId }: Props) {
  const [title, setTitle] = useState("Untitled Document");
  const [fontFamily, setFontFamily] = useState("Inter");
  const [fontSizePx, setFontSizePx] = useState(15);
  const [lineHeight, setLineHeight] = useState(1.65);
  const [pageSize, setPageSize] = useState<PageSize>("A4");
  const [showOutline, setShowOutline] = useState(true);
  const [showExport, setShowExport] = useState(false);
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

      // Extract live document outline
      const headings: OutlineItem[] = [];
      ed.state.doc.descendants((node) => {
        if (node.type.name === "heading" && node.textContent.trim()) {
          headings.push({ level: node.attrs.level, text: node.textContent.trim() });
        }
      });
      setOutline(headings);

      const now = new Date().toISOString();
      const record: DocumentRecord = {
        id: docId,
        title,
        contentHtml: html,
        pageSettings: { ...DEFAULT_PAGE_SETTINGS, fontFamily, fontSizePx, lineHeight, size: pageSize },
        createdAt: now,
        updatedAt: now,
      };
      upsertLocalDoc(record);
      fetch(`/api/documents/${docId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, contentHtml: html, pageSettings: record.pageSettings }),
      }).catch(() => undefined);
      setTimeout(() => setSaveState("saved"), 220);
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
      if (local.pageSettings?.size) setPageSize(local.pageSettings.size);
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

  function insertShape(kind: "box" | "pill" | "callout" | "banner") {
    const snippets: Record<typeof kind, string> = {
      box: `<div style="border:2px solid #2563eb;border-radius:12px;padding:16px;background:#eff6ff;margin:12px 0;"><strong>Highlight Box</strong><p>Edit this shape content.</p></div>`,
      pill: `<p><span style="display:inline-block;padding:4px 14px;border-radius:999px;background:#dbeafe;color:#1d4ed8;font-weight:600;">Badge Label</span></p>`,
      callout: `<blockquote><strong>Tip:</strong> Key takeaway or বাংলা note here.</blockquote>`,
      banner: `<div style="padding:18px 22px;border-radius:12px;background:#0f172a;color:#ffffff;margin:12px 0;"><strong>Section Banner</strong><p style="color:#cbd5e1;">Summarize the next section cleanly.</p></div>`,
    };
    editor?.chain().focus().insertContent(snippets[kind]).run();
    setShowInsert("none");
  }

  function insertChartTable() {
    editor
      ?.chain()
      .focus()
      .insertContent(
        `<h3>Bar Chart Data (Editable)</h3><table><tr><th>Quarter</th><th>Metric</th><th>Progress</th></tr><tr><td>Q1</td><td>42</td><td>████████░░ 42%</td></tr><tr><td>Q2</td><td>68</td><td>█████████████░░ 68%</td></tr><tr><td>Q3</td><td>91</td><td>██████████████████░ 91%</td></tr></table>`
      )
      .run();
    setShowInsert("none");
  }

  function insertInfographic() {
    editor
      ?.chain()
      .focus()
      .insertContent(
        `<table><tr><th>123 Fonts</th><th>6 Exports</th><th>Zero-OAuth MCP</th></tr><tr><td>English, বাংলা &amp; SolaimanLipi via CDN</td><td>DOCX, PDF, MD, HTML, TXT, JSON</td><td>Connect AI agents directly to /mcp</td></tr></table>`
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

  const pageMaxWidth = pageSize === "A4" ? "max-w-[794px]" : pageSize === "Letter" ? "max-w-[816px]" : "max-w-[850px]";

  return (
    <div className="min-h-screen bg-[#eef2f7]">
      {/* Sticky Top Chrome */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-2 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link href="/" className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100" title="Back to Dashboard">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-64 rounded px-1.5 py-0.5 text-sm font-semibold text-slate-900 outline-none focus:bg-slate-100"
              />
              <div className="px-1.5 text-[11px] text-slate-500">
                {saveState === "saving" ? "Saving changes..." : "All changes saved"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowOutline((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${
                showOutline ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
              title="Toggle Outline Sidebar"
            >
              <PanelLeft className="h-3.5 w-3.5" />
              Outline
            </button>
            <Link
              href="/mcp-hub"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              <Plug className="h-3.5 w-3.5" />
              MCP Hub
            </Link>
            <button
              onClick={() => setShowExport(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
          </div>
        </div>

        {/* Sleek grouped formatting ribbon */}
        <div className="mt-2 flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-50 px-2 py-1.5">
          <ToolbarBtn onClick={() => editor?.chain().focus().undo().run()} title="Undo"><Undo2 className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().redo().run()} title="Redo"><Redo2 className="h-4 w-4" /></ToolbarBtn>
          <Divider />

          {/* Exact live-preview Font Picker */}
          <FontPicker value={fontFamily} onChange={applyFont} />

          <select
            value={fontSizePx}
            onChange={(e) => setFontSizePx(Number(e.target.value))}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 outline-none"
            title="Base font size"
          >
            {[12, 13, 14, 15, 16, 18, 20, 24].map((sz) => (
              <option key={sz} value={sz}>{sz}px</option>
            ))}
          </select>

          <select
            value={lineHeight}
            onChange={(e) => setLineHeight(Number(e.target.value))}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 outline-none"
            title="Line height"
          >
            <option value={1.2}>1.2×</option>
            <option value={1.5}>1.5×</option>
            <option value={1.65}>1.65×</option>
            <option value={2.0}>2.0×</option>
          </select>
          <Divider />

          <ToolbarBtn onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()} title="Heading 1"><Heading1 className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading 2"><Heading2 className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleBold().run()} title="Bold"><Bold className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleItalic().run()} title="Italic"><Italic className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleUnderline().run()} title="Underline"><UnderlineIcon className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleStrike().run()} title="Strikethrough"><Strikethrough className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleHighlight({ color: "#fef08a" }).run()} title="Highlight"><Highlighter className="h-4 w-4" /></ToolbarBtn>

          <div className="flex items-center gap-1 px-1">
            {TEXT_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => editor?.chain().focus().setColor(hex).run()}
                style={{ backgroundColor: hex }}
                className="h-4 w-4 rounded-full border border-white shadow-sm transition hover:scale-110"
                title={`Text color ${hex}`}
              />
            ))}
          </div>
          <Divider />

          <ToolbarBtn onClick={() => editor?.chain().focus().setTextAlign("left").run()} title="Align left"><AlignLeft className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().setTextAlign("center").run()} title="Align center"><AlignCenter className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().setTextAlign("right").run()} title="Align right"><AlignRight className="h-4 w-4" /></ToolbarBtn>
          <Divider />

          <ToolbarBtn onClick={() => editor?.chain().focus().toggleBulletList().run()} title="Bullet list"><List className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleOrderedList().run()} title="Numbered list"><ListOrdered className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleTaskList().run()} title="Task list"><CheckSquare className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleBlockquote().run()} title="Quote"><Quote className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleCodeBlock().run()} title="Code block"><Code className="h-4 w-4" /></ToolbarBtn>
          <Divider />

          <ToolbarBtn
            onClick={() => {
              const url = window.prompt("Enter link URL:");
              if (url) editor?.chain().focus().setLink({ href: url }).run();
            }}
            title="Insert link"
          >
            <LinkIcon className="h-4 w-4" />
          </ToolbarBtn>
          <ToolbarBtn onClick={() => fileInputRef.current?.click()} title="Upload image"><ImageIcon className="h-4 w-4" /></ToolbarBtn>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e.target.files?.[0])} />
          <ToolbarBtn onClick={() => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} title="Insert table"><TableIcon className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => setShowInsert(showInsert === "shape" ? "none" : "shape")} title="Insert shape"><Shapes className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => setShowInsert(showInsert === "chart" ? "none" : "chart")} title="Insert chart"><BarChart3 className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => setShowInsert(showInsert === "info" ? "none" : "info")} title="Insert infographic"><LayoutGrid className="h-4 w-4" /></ToolbarBtn>
        </div>

        {showInsert !== "none" && (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-xs">
            {showInsert === "shape" && (
              <>
                <span className="font-semibold text-blue-900">Shapes:</span>
                <button onClick={() => insertShape("box")} className="rounded-lg bg-white px-2.5 py-1 shadow-sm hover:bg-blue-100">Highlight Box</button>
                <button onClick={() => insertShape("pill")} className="rounded-lg bg-white px-2.5 py-1 shadow-sm hover:bg-blue-100">Badge Pill</button>
                <button onClick={() => insertShape("callout")} className="rounded-lg bg-white px-2.5 py-1 shadow-sm hover:bg-blue-100">Callout</button>
                <button onClick={() => insertShape("banner")} className="rounded-lg bg-white px-2.5 py-1 shadow-sm hover:bg-blue-100">Dark Banner</button>
              </>
            )}
            {showInsert === "chart" && (
              <>
                <span className="font-semibold text-blue-900">Charts:</span>
                <button onClick={insertChartTable} className="rounded-lg bg-white px-2.5 py-1 shadow-sm hover:bg-blue-100">Progress Bar Table</button>
              </>
            )}
            {showInsert === "info" && (
              <>
                <span className="font-semibold text-blue-900">Infographics:</span>
                <button onClick={insertInfographic} className="rounded-lg bg-white px-2.5 py-1 shadow-sm hover:bg-blue-100">3-Column KPI Grid</button>
              </>
            )}
          </div>
        )}
      </header>

      {/* Main layout: Outline Sidebar + Paginated Paper */}
      <div className="flex">
        {showOutline && (
          <aside className="no-print hidden w-60 shrink-0 border-r border-slate-200 bg-white/80 p-4 md:block">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Document Outline</div>
            {outline.length === 0 ? (
              <p className="text-xs text-slate-400">Headings (H1–H3) appear here automatically.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {outline.map((h, i) => (
                  <li
                    key={i}
                    style={{ paddingLeft: `${(h.level - 1) * 10}px` }}
                    className="truncate text-slate-600 hover:text-blue-600"
                  >
                    {h.text}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-8 border-t border-slate-200 pt-4">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Page Size</div>
              <div className="flex gap-1">
                {(["A4", "Letter", "Legal"] as PageSize[]).map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setPageSize(sz)}
                    className={`flex-1 rounded-lg py-1 text-[11px] font-medium ${
                      pageSize === sz ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        )}

        <main className="flex-1 px-4 pb-16 pt-4">
          {/* Sleek top ruler bar */}
          <div className={`no-print mx-auto mb-3 h-5 ${pageMaxWidth} rounded-md border border-slate-200 bg-white/90 px-4 editor-ruler`} />

          {/* Paper Canvas */}
          <div
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: "top center",
              fontFamily: `'${fontFamily}', 'SolaimanLipi', 'Hind Siliguri', sans-serif`,
              fontSize: `${fontSizePx}px`,
              lineHeight,
            }}
            className={`print-paper mx-auto w-full ${pageMaxWidth} rounded-xl border border-slate-200/90 bg-white px-14 py-12 shadow-paper`}
          >
            <EditorContent editor={editor} />
          </div>
        </main>
      </div>

      {/* Footer status bar */}
      <footer className="no-print fixed bottom-0 left-0 right-0 flex items-center justify-between border-t border-slate-200 bg-white/95 px-5 py-1.5 text-xs text-slate-500 backdrop-blur">
        <div className="flex items-center gap-3">
          <span>{words} words · {chars} chars</span>
          <span className="hidden sm:inline">· Page: <strong>{pageSize}</strong></span>
          <span>· Font: <strong style={{ fontFamily: `'${fontFamily}', sans-serif` }} className="text-slate-800">{fontFamily}</strong></span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setZoom((z) => Math.max(70, z - 10))} className="rounded px-2 py-0.5 hover:bg-slate-100">−</button>
          <span className="w-10 text-center font-medium">{zoom}%</span>
          <button onClick={() => setZoom((z) => Math.min(150, z + 10))} className="rounded px-2 py-0.5 hover:bg-slate-100">+</button>
        </div>
      </footer>

      {/* Export Modal */}
      {showExport && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">Export Document</h3>
            <p className="mt-1 text-xs text-slate-500">PDF uses browser print shaping so Bengali যুক্তাক্ষর &amp; SolaimanLipi render sharply.</p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button onClick={() => exportToDocx(title, editor?.getHTML() || "", fontFamily)} className="rounded-xl border border-slate-200 p-3 text-left text-sm font-medium hover:border-blue-400 hover:bg-blue-50">Word (.docx)</button>
              <button onClick={() => { setShowExport(false); setTimeout(exportToPdf, 150); }} className="rounded-xl border border-slate-200 p-3 text-left text-sm font-medium hover:border-blue-400 hover:bg-blue-50">PDF (.pdf)</button>
              <button onClick={() => exportToMarkdown(editor?.getHTML() || "", `${title}.md`)} className="rounded-xl border border-slate-200 p-3 text-left text-sm font-medium hover:border-blue-400 hover:bg-blue-50">Markdown (.md)</button>
              <button onClick={() => exportToHtml(title, editor?.getHTML() || "", fontFamily)} className="rounded-xl border border-slate-200 p-3 text-left text-sm font-medium hover:border-blue-400 hover:bg-blue-50">HTML (.html)</button>
              <button onClick={() => exportToText(editor?.getHTML() || "", `${title}.txt`)} className="rounded-xl border border-slate-200 p-3 text-left text-sm font-medium hover:border-blue-400 hover:bg-blue-50">Plain Text (.txt)</button>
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
                className="rounded-xl border border-slate-200 p-3 text-left text-sm font-medium hover:border-blue-400 hover:bg-blue-50"
              >
                JSON (.json)
              </button>
            </div>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setShowExport(false)} className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white">Close</button>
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
      className="rounded-lg p-1.5 text-slate-700 transition hover:bg-white hover:text-blue-600"
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="mx-1 h-5 w-px bg-slate-300" />;
}
