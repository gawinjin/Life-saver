/**
 * Claude Code headless integration.
 * Spawns Claude CLI in headless mode with JSON output and permission-gated tools.
 */

import { spawn } from "child_process";

export interface ClaudeResponse {
  result: string;
  costUsd?: number;
  durationMs?: number;
  isError: boolean;
}

const ALLOWED_TOOLS = [
  "mcp__memory__search",
  "mcp__memory__store",
  "mcp__elevenlabs__tts",
  "mcp__twilio__call",
].join(",");

/**
 * Send a prompt to Claude Code in headless mode and get a JSON response.
 */
export async function queryClaudeHeadless(
  prompt: string,
  additionalTools?: string[]
): Promise<ClaudeResponse> {
  const tools = additionalTools
    ? [ALLOWED_TOOLS, ...additionalTools].join(",")
    : ALLOWED_TOOLS;

  const args = [
    "-p",
    prompt,
    "--output-format",
    "json",
    "--allowedTools",
    tools,
  ];

  return new Promise((resolve) => {
    const proc = spawn("claude", args, {
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 120_000,
    });

    let stdout = "";
    let stderr = "";

    proc.stdout.on("data", (data: Buffer) => {
      stdout += data.toString();
    });

    proc.stderr.on("data", (data: Buffer) => {
      stderr += data.toString();
    });

    proc.on("close", (code) => {
      if (code !== 0) {
        resolve({
          result: stderr || `Claude process exited with code ${code}`,
          isError: true,
        });
        return;
      }

      try {
        const parsed = JSON.parse(stdout);
        resolve({
          result: parsed.result ?? parsed.text ?? stdout,
          costUsd: parsed.cost_usd,
          durationMs: parsed.duration_ms,
          isError: false,
        });
      } catch {
        // If JSON parsing fails, return raw output
        resolve({
          result: stdout.trim(),
          isError: false,
        });
      }
    });

    proc.on("error", (err) => {
      resolve({
        result: `Failed to spawn Claude: ${err.message}`,
        isError: true,
      });
    });
  });
}

/**
 * Build a context-enriched prompt with recent messages and memory context.
 */
export function buildPrompt(
  userMessage: string,
  recentMessages: string[],
  memoryContext: string[]
): string {
  const parts: string[] = [];

  if (memoryContext.length > 0) {
    parts.push("## Relevant Memory Context");
    parts.push(memoryContext.join("\n\n"));
    parts.push("");
  }

  if (recentMessages.length > 0) {
    parts.push("## Recent Conversation (last 15 messages)");
    parts.push(recentMessages.join("\n"));
    parts.push("");
  }

  parts.push("## Current Message");
  parts.push(userMessage);

  return parts.join("\n");
}
