import { NextRequest, NextResponse } from "next/server";
import { MCP_TOOL_DEFINITIONS, callMcpTool } from "@/lib/mcp/tools";
import { getStorage } from "@/lib/storage";
import { getOrigin, verifySignedToken } from "@/lib/mcp/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Mcp-Session-Id, Accept",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, WWW-Authenticate",
};

interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

function unauthorizedResponse(req: Request) {
  const origin = getOrigin(req);
  return NextResponse.json(
    {
      error: "unauthorized",
      error_description: "Valid OAuth 2.0 PKCE Bearer token required.",
    },
    {
      status: 401,
      headers: {
        ...CORS_HEADERS,
        "WWW-Authenticate": `Bearer realm="open-docs-mcp", resource_metadata="${origin}/.well-known/oauth-protected-resource", scope="mcp:tools docs:read docs:write"`,
      },
    }
  );
}

function isAuthorized(req: NextRequest): boolean {
  const auth = req.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return false;
  const token = auth.slice(7).trim();
  const payload = verifySignedToken<{ typ: string }>(token);
  return Boolean(payload && payload.typ === "access");
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const origin = getOrigin(req);
  return NextResponse.json(
    {
      name: "open-docs-mcp",
      version: "1.1.0",
      protocolVersion: "2025-03-26",
      auth: "oauth2_pkce",
      pkce_methods_supported: ["S256"],
      resource_metadata: `${origin}/.well-known/oauth-protected-resource`,
      authorization_server_metadata: `${origin}/.well-known/oauth-authorization-server`,
      transport: "streamable-http",
      endpoint: `${origin}/mcp`,
      tools: MCP_TOOL_DEFINITIONS.map((t) => t.name),
    },
    { headers: CORS_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  // Enforce stateless OAuth 2.0 PKCE Bearer token so Gemini Custom MCP discovers & completes OAuth
  if (!isAuthorized(req)) {
    return unauthorizedResponse(req);
  }

  let body: JsonRpcRequest;
  try {
    body = (await req.json()) as JsonRpcRequest;
  } catch {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Invalid JSON" } },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const { id, method, params = {} } = body;
  const sessionId = req.headers.get("mcp-session-id") || "opendocs-stateless-session";
  const headers = { ...CORS_HEADERS, "Mcp-Session-Id": sessionId };

  // Handle MCP notifications (no id) per Streamable HTTP spec
  if (id === undefined) {
    return new NextResponse(null, { status: 202, headers });
  }

  try {
    if (method === "initialize") {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: "2025-03-26",
            capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
            serverInfo: { name: "open-docs-mcp", version: "1.1.0" },
          },
        },
        { headers }
      );
    }

    if (method === "ping") {
      return NextResponse.json({ jsonrpc: "2.0", id, result: {} }, { headers });
    }

    if (method === "tools/list") {
      return NextResponse.json(
        { jsonrpc: "2.0", id, result: { tools: MCP_TOOL_DEFINITIONS } },
        { headers }
      );
    }

    if (method === "tools/call") {
      const toolName = String(params.name || "");
      const toolArgs = params.arguments ?? {};
      const output = await callMcpTool(toolName, toolArgs);
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
          },
        },
        { headers }
      );
    }

    if (method === "resources/list") {
      const docs = await getStorage().listDocuments();
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: {
            resources: docs.map((d) => ({
              uri: `opendocs://documents/${d.id}`,
              name: d.title,
              mimeType: "text/html",
            })),
          },
        },
        { headers }
      );
    }

    if (method === "resources/read") {
      const uri = String(params.uri || "");
      const docId = uri.replace("opendocs://documents/", "");
      const doc = await getStorage().getDocument(docId);
      if (!doc) {
        return NextResponse.json(
          { jsonrpc: "2.0", id, error: { code: -32002, message: `Resource not found: ${uri}` } },
          { status: 404, headers }
        );
      }
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: {
            contents: [{ uri, mimeType: "text/html", text: doc.contentHtml }],
          },
        },
        { headers }
      );
    }

    return NextResponse.json(
      { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } },
      { status: 404, headers }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal MCP error";
    return NextResponse.json(
      { jsonrpc: "2.0", id, error: { code: -32603, message } },
      { status: 500, headers }
    );
  }
}

export async function DELETE() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}
