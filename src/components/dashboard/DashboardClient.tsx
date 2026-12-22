"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FilePlus2, FileText, Trash2, Plug, Sparkles, Search } from "lucide-react";
import { DocumentRecord } from "@/types/document";
import { createLocalDoc, deleteLocalDoc, loadLocalDocs, upsertLocalDoc } from "@/lib/storage/localAdapter";

const TEMPLATES = [
  {
    name: "Blank Document",
    subtitle: "Clean A4 sheet",
    html: "<p></p>",
  },
  {
    name: "বাংলা পত্র / প্রবন্ধ",
    subtitle: "SolaimanLipi ready",
    html: `<h1 style="font-family: 'SolaimanLipi', sans-serif;">শিরোনাম লিখুন</h1><p style="font-family: 'SolaimanLipi', sans-serif;">সোলাইমান লিপি ফন্টে সুন্দর বাংলা লেখা শুরু করুন। আপনি এখানে টেবিল, ছবি, চার্ট এবং ইনফোগ্রাফিক যুক্ত করতে পারবেন।</p>`,
  },
  {
    name: "Project Report",
    subtitle: "Headings + table",
    html: `<h1>Quarterly Report</h1><p>Executive summary of key achievements and next steps.</p><table><tr><th>Milestone</th><th>Owner</th><th>Status</th></tr><tr><td>Editor Launch</td><td>OpenDocs</td><td>Complete</td></tr><tr><td>MCP Integration</td><td>AI Agents</td><td>Active</td></tr></table>`,
  },
];

export default function DashboardClient() {
  const router = useRouter();
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [query, setQuery] = useState("");
  const [showMcp, setShowMcp] = useState(false);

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

  function handleDelete(id: string) {
    deleteLocalDoc(id);
    setDocs((prev) => prev.filter((d) => d.id !== id));
    fetch(`/api/documents/${id}`, { method: "DELETE" }).catch(() => undefined);
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "https://your-app.vercel.app";
  const filtered = docs.filter((d) => d.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-6 py-3 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold leading-none text-slate-900">OpenDocs</h1>
            <p className="text-xs text-slate-500">110+ EN &amp; BN Fonts · SolaimanLipi · MCP</p>
          </div>
        </div>

        <div className="hidden max-w-md flex-1 px-6 md:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search documents..."
              className="w-full rounded-full border border-slate-200 bg-slate-100 py-2 pl-9 pr-4 text-sm outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>
        </div>

        <button
          onClick={() => setShowMcp(true)}
          className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
        >
          <Plug className="h-3.5 w-3.5" />
          <span>/mcp Online (No OAuth)</span>
        </button>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <section className="mb-10">
          <div className="mb-4 flex items-center gap-2 text-sm font-medium text-slate-600">
            <Sparkles className="h-4 w-4 text-blue-600" />
            Start a new document
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {TEMPLATES.map((tpl) => (
              <button
                key={tpl.name}
                onClick={() => handleCreate(tpl.name === "Blank Document" ? "Untitled Document" : tpl.name, tpl.html)}
                className="group flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white">
                  <FilePlus2 className="h-5 w-5" />
                </div>
                <div className="font-semibold text-slate-900">{tpl.name}</div>
                <div className="mt-1 text-xs text-slate-500">{tpl.subtitle}</div>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-sm font-medium text-slate-600">Recent documents</h2>
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-10 text-center text-sm text-slate-500">
              No documents found. Pick a template above to create your first document.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((doc) => (
                <div
                  key={doc.id}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
                >
                  <button onClick={() => router.push(`/doc/${doc.id}`)} className="text-left">
                    <div className="mb-2 flex items-center gap-2 text-blue-600">
                      <FileText className="h-4 w-4 shrink-0" />
                      <span className="truncate font-semibold text-slate-900">{doc.title}</span>
                    </div>
                    <p className="line-clamp-2 text-xs text-slate-500">
                      Updated {new Date(doc.updatedAt).toLocaleString()}
                    </p>
                  </button>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <button
                      onClick={() => router.push(`/doc/${doc.id}`)}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      Open editor
                    </button>
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete document"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {showMcp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">Remote MCP Server (No OAuth)</h3>
            <p className="mt-1 text-sm text-slate-600">
              Connect any AI agent directly to your OpenDocs endpoint:
            </p>
            <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-emerald-300">
{JSON.stringify(
  {
    mcpServers: {
      "open-docs": {
        url: `${origin}/mcp`,
        transport: "http",
      },
    },
  },
  null,
  2
)}
            </pre>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => navigator.clipboard?.writeText(`${origin}/mcp`)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Copy /mcp URL
              </button>
              <button
                onClick={() => setShowMcp(false)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
