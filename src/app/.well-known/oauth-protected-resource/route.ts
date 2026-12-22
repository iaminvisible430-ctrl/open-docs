import { NextResponse } from "next/server";
import { OAUTH_CORS_HEADERS, getOrigin } from "@/lib/mcp/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: OAUTH_CORS_HEADERS });
}

export async function GET(req: Request) {
  const origin = getOrigin(req);
  return NextResponse.json(
    {
      resource: `${origin}/mcp`,
      authorization_servers: [origin],
      bearer_methods_supported: ["header"],
      scopes_supported: ["mcp:tools", "docs:read", "docs:write"],
      resource_name: "OpenDocs MCP Server",
      resource_documentation: `${origin}/mcp-hub`,
    },
    { headers: OAUTH_CORS_HEADERS }
  );
}
