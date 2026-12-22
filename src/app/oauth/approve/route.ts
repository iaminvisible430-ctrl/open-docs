import { NextRequest, NextResponse } from "next/server";
import { OAUTH_CORS_HEADERS, createSignedToken } from "@/lib/mcp/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: OAUTH_CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const {
    client_id = "",
    redirect_uri = "",
    code_challenge = "",
    code_challenge_method = "S256",
    state = "",
    scope = "mcp:tools docs:read docs:write",
  } = body;

  if (!redirect_uri || !code_challenge) {
    return NextResponse.json(
      { error: "invalid_request", error_description: "Missing redirect_uri or code_challenge" },
      { status: 400, headers: OAUTH_CORS_HEADERS }
    );
  }

  if (code_challenge_method !== "S256") {
    return NextResponse.json(
      { error: "invalid_request", error_description: "Only S256 PKCE code_challenge_method is supported" },
      { status: 400, headers: OAUTH_CORS_HEADERS }
    );
  }

  // Stateless HMAC-signed authorization code (5-minute TTL)
  const code = createSignedToken(
    {
      typ: "auth_code",
      client_id,
      redirect_uri,
      code_challenge,
      code_challenge_method,
      scope,
    },
    300
  );

  const url = new URL(redirect_uri);
  url.searchParams.set("code", code);
  if (state) url.searchParams.set("state", state);

  return NextResponse.json({ redirect_url: url.toString() }, { headers: OAUTH_CORS_HEADERS });
}
