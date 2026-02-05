/**
 * High-level memory search that combines recent context with semantic search
 * and formats results for injection into Claude prompts.
 */

import {
  searchMemory,
  getRecentMessages,
  type MemoryEntry,
  type SearchResult,
} from "./store.js";

export interface MemoryContext {
  recentMessages: string[];
  semanticResults: string[];
}

/**
 * Build a full memory context for a user query.
 * Retrieves recent chronological messages and semantically similar past messages.
 */
export async function buildMemoryContext(
  userId: number,
  query: string
): Promise<MemoryContext> {
  // Fetch recent messages and semantic search results in parallel
  const [recent, semantic] = await Promise.all([
    getRecentMessages(userId, 15),
    searchMemory(userId, query, 10),
  ]);

  const recentMessages = formatRecentMessages(recent);
  const semanticResults = formatSemanticResults(semantic);

  return { recentMessages, semanticResults };
}

function formatRecentMessages(messages: MemoryEntry[]): string[] {
  return messages.map((m) => {
    const time = m.created_at
      ? new Date(m.created_at).toLocaleString()
      : "unknown";
    const prefix = m.role === "user" ? "User" : "Assistant";
    return `[${time}] ${prefix}: ${m.content}`;
  });
}

function formatSemanticResults(results: SearchResult[]): string[] {
  return results.map((r) => {
    const time = new Date(r.created_at).toLocaleString();
    const prefix = r.role === "user" ? "User" : "Assistant";
    const score = (r.similarity * 100).toFixed(1);
    return `[${time}] (${score}% match) ${prefix}: ${r.content}`;
  });
}
