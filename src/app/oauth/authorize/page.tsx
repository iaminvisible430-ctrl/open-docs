"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, FileText, ShieldCheck } from "lucide-react";

function AuthorizeContent() {
  const params = useSearchParams();
  const clientId = params.get("client_id") || "MCP Client";
  const redirectUri = params.get("redirect_uri") || "";
  const codeChallenge = params.get("code_challenge") || "";
  const codeChallengeMethod = params.get("code_challenge_method") || "S256";
  const state = params.get("state") || "";
  const scope = params.get("scope") || "mcp:tools docs:read docs:write";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleApprove() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/oauth/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: clientId,
          redirect_uri: redirectUri,
          code_challenge: codeChallenge,
          code_challenge_method: codeChallengeMethod,
          state,
          scope,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error_description || "Authorization failed.");
        setLoading(false);
        return;
      }
      window.location.href = data.redirect_url;
    } catch {
      setError("Network error while approving request.");
      setLoading(false);
    }
  }

  function handleDeny() {
    if (!redirectUri) return;
    const url = new URL(redirectUri);
    url.searchParams.set("error", "access_denied");
    if (state) url.searchParams.set("state", state);
    window.location.href = url.toString();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f4f5f7] p-4">
      <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-xl">
        <div className="flex items-center gap-3 border-b border-zinc-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 text-white">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-zinc-900">Authorize OpenDocs MCP</h1>
            <p className="text-xs text-zinc-500">OAuth 2.0 + PKCE (S256) · Stateless</p>
          </div>
        </div>

        <div className="mt-4 space-y-3 text-sm text-zinc-700">
          <p>
            An AI client (<strong className="font-mono text-xs text-zinc-900">{clientId}</strong>) is requesting access to your OpenDocs MCP server.
          </p>

          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs">
            <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-zinc-800">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Requested Permissions
            </div>
            <ul className="space-y-1 text-zinc-600">
              {scope.split(/\s+/).filter(Boolean).map((s) => (
                <li key={s} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="font-mono">{s}</span>
                </li>
              ))}
            </ul>
          </div>

          {!redirectUri || !codeChallenge ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Missing required PKCE parameters (<code className="font-mono">redirect_uri</code> and <code className="font-mono">code_challenge</code>). Initiate this flow from Gemini Custom MCP or another MCP OAuth 2.0 client.
            </div>
          ) : (
            <div className="truncate text-[11px] text-zinc-400">
              Redirect: <span className="font-mono">{redirectUri}</span>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleDeny}
            className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading || !redirectUri || !codeChallenge}
            onClick={handleApprove}
            className="rounded-md bg-zinc-900 px-5 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-40"
          >
            {loading ? "Authorizing..." : "Authorize Access"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function OAuthAuthorizePage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-xs text-zinc-500">Loading authorization...</div>}>
      <AuthorizeContent />
    </Suspense>
  );
}
