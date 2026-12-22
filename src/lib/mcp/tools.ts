import { getStorage } from "@/lib/storage";
import {
  AppendContentSchema,
  CreateDocumentSchema,
  DeleteDocumentSchema,
  GetDocumentSchema,
  UpdateDocumentSchema,
  simpleMarkdownToHtml,
} from "./schemas";

export const MCP_TOOL_DEFINITIONS = [
  {
    name: "list_documents",
    description: "List all documents available in OpenDocs.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_document",
    description: "Fetch a single OpenDocs document by its ID.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "Document ID" } },
      required: ["id"],
    },
  },
  {
    name: "create_document",
    description: "Create a new document in OpenDocs using HTML or Markdown.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Document title" },
        contentHtml: { type: "string", description: "Optional HTML content" },
        markdown: { type: "string", description: "Optional Markdown content" },
      },
      required: ["title"],
    },
  },
  {
    name: "update_document",
    description: "Update an existing OpenDocs document's title or content.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        title: { type: "string" },
        contentHtml: { type: "string" },
        markdown: { type: "string" },
      },
      required: ["id"],
    },
  },
  {
    name: "append_content",
    description: "Append HTML or Markdown content to an existing OpenDocs document.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        contentHtml: { type: "string" },
        markdown: { type: "string" },
      },
      required: ["id"],
    },
  },
  {
    name: "delete_document",
    description: "Delete a document from OpenDocs by ID.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    },
  },
];

export async function callMcpTool(name: string, args: unknown) {
  const storage = getStorage();

  switch (name) {
    case "list_documents": {
      const docs = await storage.listDocuments();
      return docs.map((d) => ({ id: d.id, title: d.title, updatedAt: d.updatedAt }));
    }
    case "get_document": {
      const { id } = GetDocumentSchema.parse(args);
      const doc = await storage.getDocument(id);
      if (!doc) throw new Error(`Document not found: ${id}`);
      return doc;
    }
    case "create_document": {
      const input = CreateDocumentSchema.parse(args);
      const html = input.contentHtml ?? (input.markdown ? simpleMarkdownToHtml(input.markdown) : "<p></p>");
      return storage.createDocument({ title: input.title, contentHtml: html });
    }
    case "update_document": {
      const input = UpdateDocumentSchema.parse(args);
      const html = input.contentHtml ?? (input.markdown ? simpleMarkdownToHtml(input.markdown) : undefined);
      const doc = await storage.updateDocument(input.id, { title: input.title, contentHtml: html });
      if (!doc) throw new Error(`Document not found: ${input.id}`);
      return doc;
    }
    case "append_content": {
      const input = AppendContentSchema.parse(args);
      const html = input.contentHtml ?? (input.markdown ? simpleMarkdownToHtml(input.markdown) : "");
      const doc = await storage.appendContent(input.id, html);
      if (!doc) throw new Error(`Document not found: ${input.id}`);
      return doc;
    }
    case "delete_document": {
      const { id } = DeleteDocumentSchema.parse(args);
      const deleted = await storage.deleteDocument(id);
      return { id, deleted };
    }
    default:
      throw new Error(`Unknown MCP tool: ${name}`);
  }
}
