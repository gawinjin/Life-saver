/**
 * Life-saver: Secure 24/7 AI Assistant powered by Claude Code.
 *
 * Architecture: Telegram → Bun Relay (grammy) → Claude Code (headless) → MCP Tools → Response
 *
 * Security: local-only, zero public ports, permission-gated execution,
 * user ID restriction, environment-based credential management.
 */

import { Bot } from "grammy";
import { config } from "./config.js";
import { authMiddleware, rateLimitMiddleware } from "./bot/middleware.js";
import {
  handleTextMessage,
  handleVoiceMessage,
  handlePhotoMessage,
  handleDocumentMessage,
} from "./bot/handlers.js";
import { initMemory } from "./memory/store.js";
import { initTranscription } from "./voice/transcribe.js";
import { initSynthesis } from "./voice/synthesize.js";
import { initPhone } from "./voice/phone.js";

async function main(): Promise<void> {
  console.log("╔══════════════════════════════════════════╗");
  console.log("║   Life-saver: Always-On AI Assistant     ║");
  console.log("║   Secure · Private · Local-only          ║");
  console.log("╚══════════════════════════════════════════╝");
  console.log("");

  // Initialize subsystems
  console.log("Initializing subsystems...");
  initMemory();
  initTranscription();
  initSynthesis();
  initPhone();
  console.log("  ✓ Memory system (Supabase + pgvector)");
  console.log("  ✓ Voice transcription (Gemini)");
  console.log("  ✓ Speech synthesis (ElevenLabs)");
  console.log("  ✓ Phone integration (Twilio)");

  // Initialize Telegram bot
  const bot = new Bot(config.telegram.botToken);

  // Security middleware — applied to ALL incoming updates
  bot.use(authMiddleware);
  bot.use(rateLimitMiddleware);

  // Message handlers
  bot.on("message:text", handleTextMessage);
  bot.on("message:voice", handleVoiceMessage);
  bot.on("message:photo", handlePhotoMessage);
  bot.on("message:document", handleDocumentMessage);

  // Error handler
  bot.catch((err) => {
    console.error("Bot error:", err.message);
  });

  // Start polling (local-only, no webhooks, no public ports)
  console.log("");
  console.log(`Authorized users: ${config.telegram.allowedUserIds.join(", ")}`);
  console.log("Starting Telegram bot (long polling)...");
  console.log("Bot is running. Press Ctrl+C to stop.");

  bot.start();
}

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\nShutting down gracefully...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("\nReceived SIGTERM, shutting down...");
  process.exit(0);
});

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
