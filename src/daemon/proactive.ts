/**
 * Proactive check-in daemon.
 * Periodically queries Claude to generate check-in messages for users.
 * Designed to run as a launchd service on macOS for 24/7 operation.
 */

import { Bot } from "grammy";
import { config } from "../config.js";
import { queryClaudeHeadless } from "../claude/headless.js";
import { getRecentMessages, getMessageCount } from "../memory/store.js";
import { initMemory } from "../memory/store.js";

const CHECKIN_INTERVAL_MS = config.daemon.checkinIntervalMinutes * 60 * 1000;

async function generateCheckin(userId: number): Promise<string | null> {
  const recent = await getRecentMessages(userId, 10);
  const messageCount = await getMessageCount(userId);

  if (recent.length === 0) {
    return null; // No conversation history, skip check-in
  }

  const lastMessage = recent[recent.length - 1];
  const lastTime = lastMessage.created_at
    ? new Date(lastMessage.created_at)
    : new Date();
  const hoursSinceLastMessage =
    (Date.now() - lastTime.getTime()) / (1000 * 60 * 60);

  // Only check in if there's been some activity but not too recent
  if (hoursSinceLastMessage < 0.5 || hoursSinceLastMessage > 48) {
    return null;
  }

  const recentFormatted = recent.map(
    (m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`
  );

  const prompt = `You are a helpful AI assistant that proactively checks in with the user. Based on the recent conversation history below, generate a brief, natural check-in message. This could be:
- A follow-up on something they mentioned
- A reminder about a task they discussed
- A gentle "how's it going?" if it's been a while
- An update or helpful tip related to their recent topics

Recent conversation:
${recentFormatted.join("\n")}

Hours since last message: ${hoursSinceLastMessage.toFixed(1)}
Total messages in history: ${messageCount}

Generate ONLY the check-in message, nothing else. Keep it brief and natural.`;

  const response = await queryClaudeHeadless(prompt);
  return response.isError ? null : response.result;
}

async function runCheckinCycle(bot: Bot): Promise<void> {
  console.log(`[${new Date().toISOString()}] Running proactive check-in...`);

  for (const userId of config.telegram.allowedUserIds) {
    try {
      const message = await generateCheckin(userId);
      if (message) {
        await bot.api.sendMessage(userId, message);
        console.log(`Sent check-in to user ${userId}`);
      }
    } catch (error) {
      console.error(`Check-in failed for user ${userId}:`, error);
    }
  }
}

/**
 * Start the proactive check-in daemon.
 * Runs continuously on a timer.
 */
async function main(): Promise<void> {
  console.log("Starting proactive check-in daemon...");
  console.log(`Check-in interval: ${config.daemon.checkinIntervalMinutes} minutes`);

  initMemory();

  const bot = new Bot(config.telegram.botToken);

  // Run immediately, then on interval
  await runCheckinCycle(bot);

  setInterval(() => {
    runCheckinCycle(bot).catch(console.error);
  }, CHECKIN_INTERVAL_MS);

  console.log("Daemon running. Press Ctrl+C to stop.");
}

main().catch(console.error);
