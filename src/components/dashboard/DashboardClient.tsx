"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Copy,
  FilePlus2,
  FileText,
  FolderOpen,
  LayoutGrid,
  List,
  Plug,
  Search,
  Sparkles,
  Trash2,
  Type,
} from "lucide-react";
import { DocumentRecord } from "@/types/document";
import { createLocalDoc, deleteLocalDoc, loadLocalDocs, upsertLocalDoc } from "@/lib/storage/localAdapter";
import { ALL_FONTS } from "@/lib/fonts/registry";
import { countWords } from "@/lib/utils/wordCount";

const TEMPLATES = [
  {
    name: "Blank Document",
    subtitle: "Clean A4 sheet",
    accent: "bg-blue-50 border-blue-200",
    lines: ["bg-slate-200 w-3/4", "bg-slate-100 w-full", "bg-slate-100 w-5/6"],
    html: "<p></p>",
  },
  {
    name: "বাংলা পত্র / প্রবন্ধ",
    subtitle: "SolaimanLipi ready",
    accent: "bg-emerald-50 border-emerald-200",
    lines: ["bg-emerald-300 w-2/3", "bg-emerald-100 w-full", "bg-emerald-100 w-4/5"],
    html: `<h1 style="font-family: 'SolaimanLipi', sans-serif;">শিরোনাম লিখুন</h1><p style="font-family: 'SolaimanLipi', sans-serif;">সোলাইমান লিপি ফন্টে সুন্দর বাংলা লেখা শুরু করুন। আপনি এখানে টেবিল, ছবি, চার্ট এবং ইনফোগ্রাফিক যুক্ত করতে পারবেন।</p>`,
  },
  {
    name: "Project Report",
    subtitle: "Headings + KPI table",
    accent: "bg-indigo-50 border-indigo-200",
    lines: ["bg-indigo-300 w-1/2", "bg-indigo-100 w-full", "bg-indigo-200 w-2/3"],
    html: `<h1>Quarterly Report</h1><p>Executive summary of key achievements and next steps.</p><table><tr><th>Milestone</th><th>Owner</th><th>Status</th></tr><tr><td>Editor Launch</td><td>OpenDocs</td><td>Complete</td></tr><tr><td>MCP Integration</td><td>AI Agents</td><td>Active</td></tr></table>`,
  },
  {
    name: "Meeting Notes",
    subtitle: "Action items checklist",
    accent: "bg-amber-50 border-amber-200",
    lines: ["bg-amber-300 w-3/5", "bg-amber-100 w-5/6", "bg-amber-100 w-full"],
    html: `<h1>Team Sync Notes</h1><p><strong>Date:</strong> Today</p><h2>Agenda</h2><ul><li>Product roadmap review</li><li>Design refinements</li></ul><h2>Action Items</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><p>Finalize export layout</p></li><li data-type="taskItem" data-checked="false"><p>Connect AI agent to /mcp</p></li></ul>`,
  },
];

export default function DashboardClient() {
  const router = useRouter();
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<"updated" | "title">("updated");

  useEffect(() => {
    const local = loadLocalDocs();
    if (local.length > 0) {
      setDocs(local);
    } else {
      fetch("/api/documents")
        .then((r) => r.json())
        .then((data) => {
          const list = (data.documents || []) as DocumentRecord[];
          list.forEach(upsertLocalDoc);
          setDocs(list);
        })
        .catch(() => setDocs([]));
    }
  }, []);

  function handleCreate(title: string, html: string) {
    const doc = createLocalDoc(title, html);
    fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(doc),
    }).catch(() => undefined);
    router.push(`/doc/${doc.id}`);
  }

  function handleDuplicate(doc: DocumentRecord) {
    const copy = createLocalDoc(`${doc.title} (Copy)`, doc.contentHtml);
    setDocs((prev) => [copy, ...prev]);
    fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(copy),
    }).catch(() => undefined);
  }

  function handleDelete(id: string) {
    deleteLocalDoc(id);
    setDocs((prev) => prev.filter((d) => d.id !== id));
    fetch(`/api/documents/${id}`, { method: "DELETE" }).catch(() => undefined);
  }

  const totalWords = useMemo(
    () =>
      docs.reduce((acc, d) => {
        const plain = d.contentHtml.replace(/<[^>]+>/g, " ");
        return acc + countWords(plain);
      }, 0),
    [docs]
  );

  const filtered = useMemo(() => {
    const list = docs.filter((d) => d.title.toLowerCase().includes(query.toLowerCase()));
    return list.sort((a, b) =>
      sortBy === "title" ? a.title.localeCompare(b.title) : b.updatedAt.localeCompare(a.updatedAt)
    );
  }, [docs, query, sortBy]);

  return (
    <div className="flex min-h-screen bg-[#f4f6fa]">
      {/* Left sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-5 lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-slate-900">OpenDocs</div>
            <div className="text-[11px] text-slate-500">Pro Writing Studio</div>
          </div>
        </div>

        <button
          onClick={() => handleCreate("Untitled Document", "<p></p>")}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <FilePlus2 className="h-4 w-4" />
          New Document
        </button>

        <nav className="mt-6 space-y-1 text-sm">
          <Link href="/" className="flex items-center gap-2.5 rounded-xl bg-blue-50 px-3 py-2 font-medium text-blue-700">
            <FolderOpen className="h-4 w-4" />
            All Documents
          </Link>
          <Link href="/mcp-hub" className="flex items-center justify-between rounded-xl px-3 py-2 font-medium text-slate-600 hover:bg-slate-100">
            <span className="flex items-center gap-2.5">
              <Plug className="h-4 w-4 text-emerald-600" />
              MCP Hub
            </span>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">LIVE</span>
          </Link>
        </nav>

        <div className="mt-auto rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          <div className="font-semibold text-slate-800">Zero-OAuth MCP</div>
          <p className="mt-1 leading-relaxed text-slate-500">
            Connect any AI agent to <code className="rounded bg-white px-1 py-0.5">/mcp</code> with no sign-in required.
          </p>
          <Link href="/mcp-hub" className="mt-3 inline-block font-semibold text-blue-600 hover:underline">
            Open MCP Tester →
          </Link>
        </div>
      </aside>

      {/* Main workspace */}
      <div className="flex-1">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-6 py-3 backdrop-blur">
          <div className="relative flex-1 max-w-lg">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search documents, reports, বাংলা notes..."
              className="w-full rounded-full border border-slate-200 bg-slate-100 py-2 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/mcp-hub"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              <Plug className="h-3.5 w-3.5" />
              MCP Hub
            </Link>
            <button
              onClick={() => handleCreate("Untitled Document", "<p></p>")}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 lg:hidden"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              New
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-8 px-6 py-8">
          {/* Stats strip */}
          <section className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Documents</span>
                <FileText className="h-4 w-4 text-blue-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">{docs.length}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Words (EN + BN)</span>
                <Sparkles className="h-4 w-4 text-indigo-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">{totalWords.toLocaleString()}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Loaded Font Registry</span>
                <Type className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">{ALL_FONTS.length} Fonts</div>
            </div>
          </section>

          {/* Templates */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-700">Start from a template</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.name}
                  onClick={() => handleCreate(tpl.name === "Blank Document" ? "Untitled Document" : tpl.name, tpl.html)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md"
                >
                  <div className={`flex h-24 w-full flex-col justify-center gap-2 border-b p-4 ${tpl.accent}`}>
                    {tpl.lines.map((cls, i) => (
                      <div key={i} className={`h-2 rounded-full ${cls}`} />
                    ))}
                  </div>
                  <div className="p-4">
                    <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-600">{tpl.name}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{tpl.subtitle}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Documents list */}
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-700">Your documents ({filtered.length})</h2>
              <div className="flex items-center gap-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "updated" | "title")}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 outline-none"
                >
                  <option value="updated">Sort: Last modified</option>
                  <option value="title">Sort: Title (A–Z)</option>
                </select>
                <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`rounded-md p-1.5 ${viewMode === "grid" ? "bg-slate-100 text-blue-600" : "text-slate-400"}`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setViewMode("list")}
                    className={`rounded-md p-1.5 ${viewMode === "list" ? "bg-slate-100 text-blue-600" : "text-slate-400"}`}
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
                No documents match your search. Create one using a template above.
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((doc) => {
                  const preview = doc.contentHtml.replace(/<[^>]+>/g, " ").trim().slice(0, 95);
                  return (
                    <div
                      key={doc.id}
                      className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
                    >
                      <button onClick={() => router.push(`/doc/${doc.id}`)} className="text-left">
                        <div className="flex items-center gap-2 text-blue-600">
                          <FileText className="h-4 w-4 shrink-0" />
                          <span className="truncate font-semibold text-slate-900">{doc.title}</span>
                        </div>
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
                          {preview || "Empty document"}
                        </p>
                      </button>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                        <span className="text-[11px] text-slate-400">
                          {new Date(doc.updatedAt).toLocaleDateString()}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleDuplicate(doc)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                            title="Duplicate"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(doc.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Title</th>
                      <th className="px-4 py-3 font-medium">Words</th>
                      <th className="px-4 py-3 font-medium">Updated</th>
                      <th className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <button onClick={() => router.push(`/doc/${doc.id}`)} className="font-semibold text-slate-900 hover:text-blue-600">
                            {doc.title}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {countWords(doc.contentHtml.replace(/<[^>]+>/g, " "))}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {new Date(doc.updatedAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button onClick={() => handleDuplicate(doc)} className="mr-1 rounded p-1 text-slate-400 hover:text-blue-600">
                            <Copy className="h-4 w-4" />
                          </button>
                          <button onClick={() => handleDelete(doc.id)} className="rounded p-1 text-slate-400 hover:text-rose-600">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
