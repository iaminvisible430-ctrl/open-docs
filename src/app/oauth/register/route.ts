import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { OAUTH_CORS_HEADERS } from "@/lib/mcp/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: OAUTH_CORS_HEADERS });
}

// RFC 7591 Stateless Dynamic Client Registration (no database required)
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const clientId = `opendocs_${crypto.randomBytes(12).toString("hex")}`;

  return NextResponse.json(
    {
      client_id: clientId,
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: body.client_name || "MCP Client",
      redirect_uris: Array.isArray(body.redirect_uris) ? body.redirect_uris : [],
      grant_types: Array.isArray(body.grant_types) ? body.grant_types : ["authorization_code", "refresh_token"],
      response_types: Array.isArray(body.response_types) ? body.response_types : ["code"],
      token_endpoint_auth_method: body.token_endpoint_auth_method || "none",
      scope: body.scope || "mcp:tools docs:read docs:write",
    },
    { status: 201, headers: OAUTH_CORS_HEADERS }
  );
}
