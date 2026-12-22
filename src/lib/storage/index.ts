import { memoryAdapter } from "./memoryStore";
import { StorageAdapter } from "./types";

// Uses zero-config global memory store on serverless; swap with Upstash Redis REST adapter
// when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are configured.
export function getStorage(): StorageAdapter {
  return memoryAdapter;
}
