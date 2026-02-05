/**
 * Database setup script for Supabase.
 * Creates the messages table with pgvector extension and search function.
 * Run once: bun run db:setup
 */

import { createClient } from "@supabase/supabase-js";
import { config } from "../config.js";

const SETUP_SQL = `
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create messages table with vector column
CREATE TABLE IF NOT EXISTS messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id BIGINT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  embedding VECTOR(1536),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages (user_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_embedding ON messages
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Hybrid search function: vector similarity + user filtering
CREATE OR REPLACE FUNCTION search_messages(
  query_embedding VECTOR(1536),
  match_count INT DEFAULT 10,
  filter_user_id BIGINT DEFAULT NULL
)
RETURNS TABLE (
  content TEXT,
  role TEXT,
  similarity FLOAT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    m.content,
    m.role,
    1 - (m.embedding <=> query_embedding) AS similarity,
    m.created_at
  FROM messages m
  WHERE
    (filter_user_id IS NULL OR m.user_id = filter_user_id)
    AND m.embedding IS NOT NULL
  ORDER BY m.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- Row Level Security
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Policy: users can only access their own messages
CREATE POLICY IF NOT EXISTS "Users access own messages"
  ON messages
  FOR ALL
  USING (user_id = current_setting('app.current_user_id', TRUE)::BIGINT);

-- Service role bypasses RLS for the bot backend
CREATE POLICY IF NOT EXISTS "Service role full access"
  ON messages
  FOR ALL
  TO service_role
  USING (TRUE)
  WITH CHECK (TRUE);
`;

async function main(): Promise<void> {
  console.log("Setting up database...");

  const supabase = createClient(
    config.supabase.url,
    config.supabase.serviceRoleKey
  );

  // Execute SQL statements one by one
  const statements = SETUP_SQL.split(";")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  for (const statement of statements) {
    const { error } = await supabase.rpc("exec_sql", {
      sql: statement + ";",
    });

    if (error) {
      // Try direct approach for extensions and functions
      console.warn(`Note: ${error.message}`);
      console.log(`Statement may need to be run directly in Supabase SQL editor.`);
    }
  }

  console.log("Database setup complete.");
  console.log("");
  console.log("If any statements failed, run the following SQL in the Supabase SQL Editor:");
  console.log("---");
  console.log(SETUP_SQL);
}

main().catch(console.error);
