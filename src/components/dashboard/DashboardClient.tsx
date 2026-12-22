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
    }
    // Always sync & merge server documents (so docs created via /mcp appear immediately)
    fetch("/api/documents", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.documents) return;
        const remoteList = data.documents as DocumentRecord[];
        const mergedMap = new Map<string, DocumentRecord>();
        for (const d of local) mergedMap.set(d.id, d);
        for (const d of remoteList) {
          const existing = mergedMap.get(d.id);
          if (!existing || d.updatedAt >= existing.updatedAt) {
            mergedMap.set(d.id, d);
            upsertLocalDoc(d);
          }
        }
        setDocs(Array.from(mergedMap.values()));
      })
      .catch(() => {
        if (local.length === 0) setDocs([]);
      });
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
    <div className="flex min-h-screen bg-[#f4f5f7]">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-200 bg-white p-5 lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 text-white">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-semibold tracking-tight text-zinc-900">OpenDocs</div>
            <div className="text-[11px] text-zinc-500">Document Studio</div>
          </div>
        </div>

        <button
          onClick={() => handleCreate("Untitled Document", "<p></p>")}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
        >
          <FilePlus2 className="h-4 w-4" />
          New Document
        </button>

        <nav className="mt-6 space-y-1 text-sm">
          <Link href="/" className="flex items-center gap-2.5 rounded-lg bg-zinc-100 px-3 py-2 font-medium text-zinc-900">
            <FolderOpen className="h-4 w-4" />
            All Documents
          </Link>
          <Link href="/mcp-hub" className="flex items-center justify-between rounded-lg px-3 py-2 font-medium text-zinc-600 hover:bg-zinc-100">
            <span className="flex items-center gap-2.5">
              <Plug className="h-4 w-4 text-emerald-600" />
              MCP Hub
            </span>
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">PKCE</span>
          </Link>
        </nav>

        <div className="mt-auto rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs text-zinc-600">
          <div className="font-semibold text-zinc-900">OAuth 2.0 + PKCE</div>
          <p className="mt-1 leading-relaxed text-zinc-500">
            Connect Gemini Custom MCP to <code className="rounded bg-white px-1 py-0.5 border border-zinc-200">/mcp</code>.
          </p>
          <Link href="/mcp-hub" className="mt-3 inline-block font-medium text-blue-600 hover:underline">
            Open MCP Hub →
          </Link>
        </div>
      </aside>

      <div className="flex-1">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white/95 px-6 py-3 backdrop-blur">
          <div className="relative flex-1 max-w-lg">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search documents, reports, বাংলা notes..."
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-600 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/mcp-hub"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <Plug className="h-3.5 w-3.5 text-emerald-600" />
              MCP Hub
            </Link>
            <button
              onClick={() => handleCreate("Untitled Document", "<p></p>")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 lg:hidden"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              New
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-8 px-6 py-8">
          <section className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                <span>Documents</span>
                <FileText className="h-4 w-4 text-zinc-400" />
              </div>
              <div className="mt-2 text-2xl font-semibold text-zinc-900">{docs.length}</div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                <span>Total Words (EN + BN)</span>
                <Sparkles className="h-4 w-4 text-zinc-400" />
              </div>
              <div className="mt-2 text-2xl font-semibold text-zinc-900">{totalWords.toLocaleString()}</div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                <span>Loaded Font Registry</span>
                <Type className="h-4 w-4 text-zinc-400" />
              </div>
              <div className="mt-2 text-2xl font-semibold text-zinc-900">{ALL_FONTS.length} Fonts</div>
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">Start from a template</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.name}
                  onClick={() => handleCreate(tpl.name === "Blank Document" ? "Untitled Document" : tpl.name, tpl.html)}
                  className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white text-left transition hover:border-zinc-400"
                >
                  <div className={`flex h-20 w-full flex-col justify-center gap-2 border-b p-4 ${tpl.accent}`}>
                    {tpl.lines.map((cls, i) => (
                      <div key={i} className={`h-1.5 rounded-full ${cls}`} />
                    ))}
                  </div>
                  <div className="p-3.5">
                    <div className="text-sm font-medium text-zinc-900">{tpl.name}</div>
                    <div className="mt-0.5 text-xs text-zinc-500">{tpl.subtitle}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Your documents ({filtered.length})</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSortBy((s) => (s === "updated" ? "title" : "updated"))}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
                >
                  Sort: {sortBy === "updated" ? "Last modified" : "Title (A–Z)"}
                </button>
                <div className="flex rounded-lg border border-zinc-200 bg-white p-0.5">
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`rounded p-1 ${viewMode === "grid" ? "bg-zinc-100 text-zinc-900" : "text-zinc-400"}`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setViewMode("list")}
                    className={`rounded p-1 ${viewMode === "list" ? "bg-zinc-100 text-zinc-900" : "text-zinc-400"}`}
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-12 text-center text-sm text-zinc-500">
                No documents match your search. Create one using a template above.
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((doc) => {
                  const preview = doc.contentHtml.replace(/<[^>]+>/g, " ").trim().slice(0, 95);
                  return (
                    <div
                      key={doc.id}
                      className="group flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-400"
                    >
                      <button onClick={() => router.push(`/doc/${doc.id}`)} className="text-left">
                        <div className="flex items-center gap-2 text-zinc-900">
                          <FileText className="h-4 w-4 shrink-0 text-blue-600" />
                          <span className="truncate font-medium">{doc.title}</span>
                        </div>
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                          {preview || "Empty document"}
                        </p>
                      </button>

                      <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                        <span className="text-[11px] text-zinc-400">
                          {new Date(doc.updatedAt).toLocaleDateString()}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleDuplicate(doc)}
                            className="rounded p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
                            title="Duplicate"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(doc.id)}
                            className="rounded p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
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
              <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Title</th>
                      <th className="px-4 py-2.5 font-medium">Words</th>
                      <th className="px-4 py-2.5 font-medium">Updated</th>
                      <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filtered.map((doc) => (
                      <tr key={doc.id} className="hover:bg-zinc-50">
                        <td className="px-4 py-2.5">
                          <button onClick={() => router.push(`/doc/${doc.id}`)} className="font-medium text-zinc-900 hover:text-blue-600">
                            {doc.title}
                          </button>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-zinc-500">
                          {countWords(doc.contentHtml.replace(/<[^>]+>/g, " "))}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-zinc-500">
                          {new Date(doc.updatedAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button onClick={() => handleDuplicate(doc)} className="mr-1 rounded p-1 text-zinc-400 hover:text-zinc-900">
                            <Copy className="h-4 w-4" />
                          </button>
                          <button onClick={() => handleDelete(doc.id)} className="rounded p-1 text-zinc-400 hover:text-rose-600">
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
