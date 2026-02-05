/**
 * Semantic memory system using Supabase PostgreSQL + pgvector + OpenAI embeddings.
 * Stores messages with vector embeddings for hybrid keyword + semantic search.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import { config } from "../config.js";

export interface MemoryEntry {
  id?: string;
  user_id: number;
  role: "user" | "assistant";
  content: string;
  embedding?: number[];
  metadata?: Record<string, unknown>;
  created_at?: string;
}

export interface SearchResult {
  content: string;
  role: string;
  similarity: number;
  created_at: string;
}

let supabase: SupabaseClient;
let openai: OpenAI;

export function initMemory(): void {
  supabase = createClient(config.supabase.url, config.supabase.serviceRoleKey);
  openai = new OpenAI({ apiKey: config.openai.apiKey });
}

/**
 * Generate an embedding vector for the given text.
 */
async function generateEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: config.openai.embeddingModel,
    input: text,
    dimensions: config.openai.embeddingDimensions,
  });
  return response.data[0].embedding;
}

/**
 * Store a message with its embedding in the database.
 */
export async function storeMessage(entry: MemoryEntry): Promise<void> {
  const embedding = await generateEmbedding(entry.content);

  const { error } = await supabase.from("messages").insert({
    user_id: entry.user_id,
    role: entry.role,
    content: entry.content,
    embedding,
    metadata: entry.metadata ?? {},
  });

  if (error) {
    console.error("Failed to store message:", error.message);
    throw error;
  }
}

/**
 * Hybrid search: combines semantic similarity with keyword matching.
 * Returns the most relevant messages for the given query.
 */
export async function searchMemory(
  userId: number,
  query: string,
  limit = 10
): Promise<SearchResult[]> {
  const embedding = await generateEmbedding(query);

  // Use Supabase RPC for vector similarity search
  const { data, error } = await supabase.rpc("search_messages", {
    query_embedding: embedding,
    match_count: limit,
    filter_user_id: userId,
  });

  if (error) {
    console.error("Memory search failed:", error.message);
    return [];
  }

  return (data ?? []) as SearchResult[];
}

/**
 * Retrieve the most recent N messages for a user (chronological context).
 */
export async function getRecentMessages(
  userId: number,
  limit = 15
): Promise<MemoryEntry[]> {
  const { data, error } = await supabase
    .from("messages")
    .select("user_id, role, content, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("Failed to fetch recent messages:", error.message);
    return [];
  }

  return (data ?? []).reverse() as MemoryEntry[];
}

/**
 * Get total message count for a user.
 */
export async function getMessageCount(userId: number): Promise<number> {
  const { count, error } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (error) {
    console.error("Failed to count messages:", error.message);
    return 0;
  }

  return count ?? 0;
}
