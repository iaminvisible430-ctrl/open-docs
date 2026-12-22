import { isKvConfigured, kvAdapter } from "./kvAdapter";
import { memoryAdapter } from "./memoryStore";
import { StorageAdapter } from "./types";

/**
 * Automatically uses persistent Upstash Redis / Vercel KV REST when either
 * UPSTASH_REDIS_REST_URL/TOKEN or KV_REST_API_URL/TOKEN are configured.
 * Falls back to in-memory storage for zero-config local previews.
 */
export function getStorage(): StorageAdapter {
  return isKvConfigured() ? kvAdapter : memoryAdapter;
}
