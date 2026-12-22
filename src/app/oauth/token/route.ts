import { NextRequest, NextResponse } from "next/server";
import { OAUTH_CORS_HEADERS, createSignedToken, verifyPkceS256, verifySignedToken } from "@/lib/mcp/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: OAUTH_CORS_HEADERS });
}

async function parseTokenBody(req: NextRequest): Promise<Record<string, string>> {
  const ct = req.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    const json = await req.json().catch(() => ({}));
    return Object.fromEntries(Object.entries(json).map(([k, v]) => [k, String(v ?? "")]));
  }
  const text = await req.text();
  const params = new URLSearchParams(text);
  return Object.fromEntries(params.entries());
}

export async function POST(req: NextRequest) {
  const params = await parseTokenBody(req);
  const grantType = params.grant_type || "authorization_code";

  if (grantType === "authorization_code") {
    const { code = "", code_verifier = "", redirect_uri = "" } = params;
    if (!code || !code_verifier) {
      return NextResponse.json(
        { error: "invalid_request", error_description: "code and code_verifier are required" },
        { status: 400, headers: OAUTH_CORS_HEADERS }
      );
    }

    const payload = verifySignedToken<{
      typ: string;
      client_id: string;
      redirect_uri: string;
      code_challenge: string;
      scope: string;
    }>(code);

    if (!payload || payload.typ !== "auth_code") {
      return NextResponse.json(
        { error: "invalid_grant", error_description: "Authorization code is invalid or expired" },
        { status: 400, headers: OAUTH_CORS_HEADERS }
      );
    }

    if (redirect_uri && payload.redirect_uri !== redirect_uri) {
      return NextResponse.json(
        { error: "invalid_grant", error_description: "redirect_uri mismatch" },
        { status: 400, headers: OAUTH_CORS_HEADERS }
      );
    }

    if (!verifyPkceS256(code_verifier, payload.code_challenge)) {
      return NextResponse.json(
        { error: "invalid_grant", error_description: "PKCE S256 verification failed" },
        { status: 400, headers: OAUTH_CORS_HEADERS }
      );
    }

    const scope = payload.scope || "mcp:tools docs:read docs:write";
    const accessToken = createSignedToken({ typ: "access", client_id: payload.client_id, scope }, 86400);
    const refreshToken = createSignedToken({ typ: "refresh", client_id: payload.client_id, scope }, 86400 * 30);

    return NextResponse.json(
      {
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: 86400,
        refresh_token: refreshToken,
        scope,
      },
      { headers: { ...OAUTH_CORS_HEADERS, "Cache-Control": "no-store" } }
    );
  }

  if (grantType === "refresh_token") {
    const { refresh_token = "" } = params;
    const payload = verifySignedToken<{ typ: string; client_id: string; scope: string }>(refresh_token);
    if (!payload || payload.typ !== "refresh") {
      return NextResponse.json(
        { error: "invalid_grant", error_description: "Invalid or expired refresh_token" },
        { status: 400, headers: OAUTH_CORS_HEADERS }
      );
    }
    const accessToken = createSignedToken({ typ: "access", client_id: payload.client_id, scope: payload.scope }, 86400);
    return NextResponse.json(
      {
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: 86400,
        refresh_token,
        scope: payload.scope,
      },
      { headers: { ...OAUTH_CORS_HEADERS, "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    { error: "unsupported_grant_type", error_description: `Unsupported grant_type: ${grantType}` },
    { status: 400, headers: OAUTH_CORS_HEADERS }
  );
}
