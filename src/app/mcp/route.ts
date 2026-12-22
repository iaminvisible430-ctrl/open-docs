import { NextRequest, NextResponse } from "next/server";
import { MCP_TOOL_DEFINITIONS, callMcpTool } from "@/lib/mcp/tools";
import { getStorage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Mcp-Session-Id, Accept",
};

interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  return NextResponse.json(
    {
      name: "open-docs-mcp",
      version: "1.0.0",
      protocolVersion: "2025-03-26",
      auth: "none",
      transport: "streamable-http",
      endpoint: "/mcp",
      tools: MCP_TOOL_DEFINITIONS.map((t) => t.name),
    },
    { headers: CORS_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  let body: JsonRpcRequest;
  try {
    body = (await req.json()) as JsonRpcRequest;
  } catch {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Invalid JSON" } },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const { id = null, method, params = {} } = body;

  try {
    if (method === "initialize") {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: "2025-03-26",
            capabilities: { tools: {}, resources: {} },
            serverInfo: { name: "open-docs-mcp", version: "1.0.0" },
          },
        },
        { headers: CORS_HEADERS }
      );
    }

    if (method === "ping") {
      return NextResponse.json({ jsonrpc: "2.0", id, result: {} }, { headers: CORS_HEADERS });
    }

    if (method === "tools/list") {
      return NextResponse.json(
        { jsonrpc: "2.0", id, result: { tools: MCP_TOOL_DEFINITIONS } },
        { headers: CORS_HEADERS }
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
        { headers: CORS_HEADERS }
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
        { headers: CORS_HEADERS }
      );
    }

    if (method === "resources/read") {
      const uri = String(params.uri || "");
      const docId = uri.replace("opendocs://documents/", "");
      const doc = await getStorage().getDocument(docId);
      if (!doc) {
        return NextResponse.json(
          { jsonrpc: "2.0", id, error: { code: -32002, message: `Resource not found: ${uri}` } },
          { status: 404, headers: CORS_HEADERS }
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
        { headers: CORS_HEADERS }
      );
    }

    return NextResponse.json(
      { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } },
      { status: 404, headers: CORS_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal MCP error";
    return NextResponse.json(
      { jsonrpc: "2.0", id, error: { code: -32603, message } },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

export async function DELETE() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}
