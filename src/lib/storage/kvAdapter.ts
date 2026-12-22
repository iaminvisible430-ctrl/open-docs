import { DocumentRecord } from "@/types/document";
import { createDocId } from "@/lib/utils/id";
import { CreateDocumentInput, DEFAULT_PAGE_SETTINGS, StorageAdapter, UpdateDocumentInput } from "./types";

const HASH_KEY = "opendocs:documents:v1";

function getConfig() {
  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "").replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  return { url, token };
}

export function isKvConfigured(): boolean {
  const { url, token } = getConfig();
  return Boolean(url && token);
}

async function redisCommand<T = unknown>(args: string[]): Promise<T> {
  const { url, token } = getConfig();
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`KV request failed (${res.status})`);
  }
  const data = (await res.json()) as { result: T; error?: string };
  if (data.error) throw new Error(data.error);
  return data.result;
}

export const kvAdapter: StorageAdapter = {
  async listDocuments() {
    const raw = await redisCommand<string[] | null>(["HVALS", HASH_KEY]);
    if (!Array.isArray(raw)) return [];
    const docs: DocumentRecord[] = [];
    for (const entry of raw) {
      try {
        docs.push(JSON.parse(entry) as DocumentRecord);
      } catch {
        // skip corrupted row
      }
    }
    return docs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async getDocument(id) {
    const raw = await redisCommand<string | null>(["HGET", HASH_KEY, id]);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as DocumentRecord;
    } catch {
      return null;
    }
  },

  async createDocument(input: CreateDocumentInput) {
    const id = input.id || createDocId();
    const now = new Date().toISOString();
    const doc: DocumentRecord = {
      id,
      title: input.title || "Untitled Document",
      contentHtml: input.contentHtml || "<p></p>",
      pageSettings: { ...DEFAULT_PAGE_SETTINGS, ...(input.pageSettings || {}) },
      createdAt: now,
      updatedAt: now,
    };
    await redisCommand(["HSET", HASH_KEY, id, JSON.stringify(doc)]);
    return doc;
  },

  async updateDocument(id, input: UpdateDocumentInput) {
    const existing = await kvAdapter.getDocument(id);
    if (!existing) return null;
    const updated: DocumentRecord = {
      ...existing,
      title: input.title ?? existing.title,
      contentHtml: input.contentHtml ?? existing.contentHtml,
      pageSettings: { ...existing.pageSettings, ...(input.pageSettings || {}) },
      updatedAt: new Date().toISOString(),
    };
    await redisCommand(["HSET", HASH_KEY, id, JSON.stringify(updated)]);
    return updated;
  },

  async appendContent(id, htmlChunk) {
    const existing = await kvAdapter.getDocument(id);
    if (!existing) return null;
    const updated: DocumentRecord = {
      ...existing,
      contentHtml: `${existing.contentHtml}\n${htmlChunk}`,
      updatedAt: new Date().toISOString(),
    };
    await redisCommand(["HSET", HASH_KEY, id, JSON.stringify(updated)]);
    return updated;
  },

  async deleteDocument(id) {
    const count = await redisCommand<number>(["HDEL", HASH_KEY, id]);
    return count > 0;
  },
};
