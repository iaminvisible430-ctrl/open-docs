"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Check,
  Copy,
  FileText,
  Play,
  Plug,
  ShieldOff,
  Terminal,
  Wrench,
} from "lucide-react";

const TOOL_REFERENCE = [
  { name: "list_documents", desc: "List all documents stored in OpenDocs.", args: "{}" },
  { name: "get_document", desc: "Fetch a single document by ID.", args: `{ "id": "welcome-doc" }` },
  {
    name: "create_document",
    desc: "Create a new document using Markdown or HTML.",
    args: `{ "title": "AI Draft", "markdown": "# Hello from AI\\n\\nCreated via /mcp." }`,
  },
  {
    name: "append_content",
    desc: "Append Markdown or HTML to an existing document.",
    args: `{ "id": "welcome-doc", "markdown": "## Added Note\\n\\nAppended via MCP." }`,
  },
  {
    name: "delete_document",
    desc: "Delete a document by ID.",
    args: `{ "id": "welcome-doc" }`,
  },
];

export default function McpHubPage() {
  const [origin, setOrigin] = useState("https://open-docs-maitechtasnim-oss-projects.vercel.app");
  const [status, setStatus] = useState<{ ok: boolean; latencyMs?: number; tools?: string[]; error?: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [selectedTool, setSelectedTool] = useState("list_documents");
  const [argsText, setArgsText] = useState("{}");
  const [resultText, setResultText] = useState("");
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
    checkHealth();
  }, []);

  async function checkHealth() {
    const start = performance.now();
    try {
      const res = await fetch("/mcp");
      const data = await res.json();
      setStatus({
        ok: res.ok,
        latencyMs: Math.round(performance.now() - start),
        tools: data.tools || [],
      });
    } catch (err) {
      setStatus({
        ok: false,
        error: err instanceof Error ? err.message : "Failed to reach /mcp",
      });
    }
  }

  function copyText(key: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  }

  async function runTool() {
    setRunning(true);
    setResultText("");
    try {
      const parsedArgs = JSON.parse(argsText || "{}");
      const res = await fetch("/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "tools/call",
          params: { name: selectedTool, arguments: parsedArgs },
        }),
      });
      const json = await res.json();
      setResultText(JSON.stringify(json, null, 2));
    } catch (err) {
      setResultText(err instanceof Error ? err.message : "Execution error");
    } finally {
      setRunning(false);
    }
  }

  const endpoint = `${origin}/mcp`;
  const clientConfig = JSON.stringify(
    {
      mcpServers: {
        "open-docs": {
          url: endpoint,
          transport: "http",
        },
      },
    },
    null,
    2
  );

  const curlExample = `curl -X POST ${endpoint} \\
  -H "Content-Type: application/json" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 px-6 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Plug className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight text-slate-900">OpenDocs MCP Hub</h1>
              <p className="text-xs text-slate-500">Remote Streamable HTTP MCP · Zero OAuth</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={checkHealth}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Activity className="h-3.5 w-3.5 text-emerald-600" />
              {status?.ok ? `Online · ${status.latencyMs}ms` : "Check Status"}
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              <FileText className="h-3.5 w-3.5" />
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        {/* Hero info strip */}
        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              <Activity className="h-4 w-4" />
              Server Status
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {status?.ok ? "Online" : status === null ? "Checking..." : "Offline"}
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Protocol 2025-03-26 · {status?.tools?.length ?? 6} tools exposed
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <ShieldOff className="h-4 w-4 text-blue-600" />
              Authentication
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">None (No OAuth)</div>
            <p className="mt-1 text-xs text-slate-500">
              Public CORS enabled for direct AI agent access.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Terminal className="h-4 w-4 text-indigo-600" />
              Endpoint URL
            </div>
            <div className="mt-2 truncate font-mono text-sm font-semibold text-slate-900">{endpoint}</div>
            <button
              onClick={() => copyText("url", endpoint)}
              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              {copied === "url" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied === "url" ? "Copied URL" : "Copy endpoint"}
            </button>
          </div>
        </section>

        {/* Client configs */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">AI Client Configuration (JSON)</h2>
              <button
                onClick={() => copyText("cfg", clientConfig)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                {copied === "cfg" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied === "cfg" ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-emerald-300">
              {clientConfig}
            </pre>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Quick cURL Test</h2>
              <button
                onClick={() => copyText("curl", curlExample)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                {copied === "curl" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied === "curl" ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-sky-300">
              {curlExample}
            </pre>
          </div>
        </section>

        {/* Interactive tool tester */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Wrench className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-900">Interactive Live MCP Tool Tester</h2>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Select Tool</label>
                <select
                  value={selectedTool}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSelectedTool(next);
                    const ref = TOOL_REFERENCE.find((t) => t.name === next);
                    if (ref) setArgsText(ref.args);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium outline-none focus:border-blue-500"
                >
                  {TOOL_REFERENCE.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name} — {t.desc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Arguments (JSON)</label>
                <textarea
                  rows={5}
                  value={argsText}
                  onChange={(e) => setArgsText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-950 p-3 font-mono text-xs text-emerald-300 outline-none focus:border-blue-500"
                />
              </div>

              <button
                onClick={runTool}
                disabled={running}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" />
                {running ? "Calling /mcp..." : "Run Tool"}
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Live JSON-RPC Response</label>
              <pre className="h-[220px] overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-xs text-slate-200">
                {resultText || "// Click 'Run Tool' to test your live /mcp endpoint"}
              </pre>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
