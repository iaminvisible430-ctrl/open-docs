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
import { ALL_FONTS, BENGALI_FONTS, ENGLISH_FONTS } from "@/lib/fonts/registry";
import { ensureFontLoaded } from "@/lib/fonts/loader";
import { exportToDocx } from "@/lib/export/toDocx";
import { exportToHtml } from "@/lib/export/toHtml";
import { exportToMarkdown } from "@/lib/export/toMarkdown";
import { exportToPdf } from "@/lib/export/toPdf";
import { exportToText } from "@/lib/export/toText";
import { loadLocalDocs, upsertLocalDoc } from "@/lib/storage/localAdapter";
import { DEFAULT_PAGE_SETTINGS } from "@/lib/storage/types";
import { countCharacters, countWords } from "@/lib/utils/wordCount";
import { DocumentRecord } from "@/types/document";

interface Props {
  docId: string;
}

export default function EditorWorkspace({ docId }: Props) {
  const [title, setTitle] = useState("Untitled Document");
  const [fontFamily, setFontFamily] = useState("Inter");
  const [fontSearch, setFontSearch] = useState("");
  const [showFonts, setShowFonts] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showMcp, setShowMcp] = useState(false);
  const [showInsert, setShowInsert] = useState<"none" | "shape" | "chart" | "info">("none");
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const [zoom, setZoom] = useState(100);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: createEditorExtensions(),
    content: "<p></p>",
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      setSaveState("saving");
      const html = ed.getHTML();
      const now = new Date().toISOString();
      const record: DocumentRecord = {
        id: docId,
        title,
        contentHtml: html,
        pageSettings: { ...DEFAULT_PAGE_SETTINGS, fontFamily },
        createdAt: now,
        updatedAt: now,
      };
      upsertLocalDoc(record);
      fetch(`/api/documents/${docId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, contentHtml: html, pageSettings: record.pageSettings }),
      }).catch(() => undefined);
      setTimeout(() => setSaveState("saved"), 250);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const local = loadLocalDocs().find((d) => d.id === docId);
    if (local) {
      setTitle(local.title);
      setFontFamily(local.pageSettings?.fontFamily || "Inter");
      ensureFontLoaded(local.pageSettings?.fontFamily || "Inter");
      editor.commands.setContent(local.contentHtml, false);
      return;
    }
    fetch(`/api/documents/${docId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.document) {
          setTitle(data.document.title);
          setFontFamily(data.document.pageSettings?.fontFamily || "Inter");
          editor.commands.setContent(data.document.contentHtml, false);
        }
      })
      .catch(() => undefined);
  }, [docId, editor]);

  const plainText = editor?.getText() || "";
  const words = useMemo(() => countWords(plainText), [plainText]);
  const chars = useMemo(() => countCharacters(plainText), [plainText]);

  const filteredFonts = useMemo(() => {
    const q = fontSearch.trim().toLowerCase();
    if (!q) return ALL_FONTS;
    return ALL_FONTS.filter((f) => f.label.toLowerCase().includes(q) || f.category.includes(q) || f.script.includes(q));
  }, [fontSearch]);

  function applyFont(family: string) {
    ensureFontLoaded(family);
    setFontFamily(family);
    editor?.chain().focus().setFontFamily(family).run();
    setShowFonts(false);
  }

  function insertShape(kind: "box" | "pill" | "callout" | "banner") {
    const snippets: Record<typeof kind, string> = {
      box: `<div style="border:2px solid #2563eb;border-radius:12px;padding:16px;background:#eff6ff;margin:12px 0;"><strong>Highlight Box</strong><p>Edit this shape content.</p></div>`,
      pill: `<p><span style="display:inline-block;padding:4px 14px;border-radius:999px;background:#dbeafe;color:#1d4ed8;font-weight:600;">Badge Label</span></p>`,
      callout: `<blockquote><strong>Tip:</strong> Key takeaway or Bengali note here.</blockquote>`,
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
        `<table><tr><th>110+ Fonts</th><th>6 Exports</th><th>Zero-OAuth MCP</th></tr><tr><td>English, বাংলা &amp; SolaimanLipi via CDN</td><td>DOCX, PDF, MD, HTML, TXT, JSON</td><td>Connect AI agents directly to /mcp</td></tr></table>`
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

  const origin = typeof window !== "undefined" ? window.location.origin : "https://your-app.vercel.app";

  return (
    <div className="min-h-screen bg-canvas">
      {/* Top header */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100" title="Back to Dashboard">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-64 rounded px-1.5 py-0.5 text-sm font-semibold text-slate-900 outline-none focus:bg-slate-100"
              />
              <div className="px-1.5 text-[11px] text-slate-500">
                {saveState === "saving" ? "Saving..." : "Saved locally & synced"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowMcp(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
            >
              <Plug className="h-3.5 w-3.5" />
              MCP
            </button>
            <button
              onClick={() => setShowExport(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-blue-700"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
          </div>
        </div>

        {/* Rich formatting toolbar */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 px-2 py-1.5">
          <ToolbarBtn onClick={() => editor?.chain().focus().undo().run()} title="Undo"><Undo2 className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().redo().run()} title="Redo"><Redo2 className="h-4 w-4" /></ToolbarBtn>
          <Divider />

          {/* Font picker */}
          <div className="relative">
            <button
              onClick={() => setShowFonts((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <span className="max-w-[120px] truncate">{fontFamily}</span>
              <span className="text-[10px] text-slate-400">({ALL_FONTS.length})</span>
            </button>
            {showFonts && (
              <div className="absolute left-0 top-9 z-40 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                <input
                  value={fontSearch}
                  onChange={(e) => setFontSearch(e.target.value)}
                  placeholder={`Search ${ENGLISH_FONTS.length} EN + ${BENGALI_FONTS.length} BN fonts...`}
                  className="mb-2 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                />
                <div className="max-h-72 overflow-y-auto">
                  {filteredFonts.map((f) => (
                    <button
                      key={f.family}
                      onMouseEnter={() => ensureFontLoaded(f.family)}
                      onClick={() => applyFont(f.family)}
                      style={{ fontFamily: `'${f.family}', sans-serif` }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-blue-50"
                    >
                      <span>{f.label}</span>
                      <span className="text-[10px] uppercase text-slate-400">{f.script === "bengali" ? "BN" : f.category}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Divider />

          <ToolbarBtn onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()} title="Heading 1"><Heading1 className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading 2"><Heading2 className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleBold().run()} title="Bold"><Bold className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleItalic().run()} title="Italic"><Italic className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleUnderline().run()} title="Underline"><UnderlineIcon className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleStrike().run()} title="Strikethrough"><Strikethrough className="h-4 w-4" /></ToolbarBtn>
          <ToolbarBtn onClick={() => editor?.chain().focus().toggleHighlight({ color: "#fef08a" }).run()} title="Highlight"><Highlighter className="h-4 w-4" /></ToolbarBtn>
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
                <span className="font-medium text-blue-900">Insert Shape:</span>
                <button onClick={() => insertShape("box")} className="rounded-lg bg-white px-2.5 py-1 shadow-sm hover:bg-blue-100">Highlight Box</button>
                <button onClick={() => insertShape("pill")} className="rounded-lg bg-white px-2.5 py-1 shadow-sm hover:bg-blue-100">Badge Pill</button>
                <button onClick={() => insertShape("callout")} className="rounded-lg bg-white px-2.5 py-1 shadow-sm hover:bg-blue-100">Callout</button>
                <button onClick={() => insertShape("banner")} className="rounded-lg bg-white px-2.5 py-1 shadow-sm hover:bg-blue-100">Dark Banner</button>
              </>
            )}
            {showInsert === "chart" && (
              <>
                <span className="font-medium text-blue-900">Insert Chart:</span>
                <button onClick={insertChartTable} className="rounded-lg bg-white px-2.5 py-1 shadow-sm hover:bg-blue-100">Progress Bar Table</button>
              </>
            )}
            {showInsert === "info" && (
              <>
                <span className="font-medium text-blue-900">Insert Infographic:</span>
                <button onClick={insertInfographic} className="rounded-lg bg-white px-2.5 py-1 shadow-sm hover:bg-blue-100">3-Column KPI Grid</button>
              </>
            )}
          </div>
        )}
      </header>

      {/* Paginated paper canvas */}
      <main className="mx-auto flex justify-center px-4 py-8">
        <div
          style={{
            transform: `scale(${zoom / 100})`,
            transformOrigin: "top center",
            fontFamily: `'${fontFamily}', 'SolaimanLipi', 'Hind Siliguri', sans-serif`,
          }}
          className="print-paper w-full max-w-[816px] rounded-xl border border-slate-200 bg-white px-14 py-12 shadow-paper"
        >
          <EditorContent editor={editor} />
        </div>
      </main>

      {/* Footer status bar */}
      <footer className="no-print fixed bottom-0 left-0 right-0 flex items-center justify-between border-t border-slate-200 bg-white/95 px-5 py-1.5 text-xs text-slate-500 backdrop-blur">
        <div>
          {words} words · {chars} chars · Font: <span className="font-medium text-slate-700">{fontFamily}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setZoom((z) => Math.max(70, z - 10))} className="rounded px-2 py-0.5 hover:bg-slate-100">−</button>
          <span>{zoom}%</span>
          <button onClick={() => setZoom((z) => Math.min(150, z + 10))} className="rounded px-2 py-0.5 hover:bg-slate-100">+</button>
        </div>
      </footer>

      {/* Export modal */}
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

      {/* MCP modal */}
      {showMcp && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">Zero-Auth Remote MCP Endpoint</h3>
            <p className="mt-1 text-xs text-slate-500">Accessible by any AI agent without OAuth.</p>
            <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-emerald-300">
{JSON.stringify({ mcpServers: { "open-docs": { url: `${origin}/mcp`, transport: "http" } } }, null, 2)}
            </pre>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => navigator.clipboard?.writeText(`${origin}/mcp`)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50">Copy URL</button>
              <button onClick={() => setShowMcp(false)} className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-medium text-white">Close</button>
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
