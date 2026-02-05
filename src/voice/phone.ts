/**
 * Phone call integration using Twilio.
 * Supports outbound calls with context injection from recent Telegram messages.
 */

import twilio from "twilio";
import { config } from "../config.js";
import { getRecentMessages } from "../memory/store.js";
import { queryClaudeHeadless, buildPrompt } from "../claude/headless.js";

let twilioClient: ReturnType<typeof twilio>;

export function initPhone(): void {
  twilioClient = twilio(config.twilio.accountSid, config.twilio.authToken);
}

/**
 * Initiate an outbound call to the owner.
 * Injects recent Telegram context so the AI is aware of the conversation.
 */
export async function callOwner(
  userId: number,
  reason?: string
): Promise<string> {
  // Get recent messages for context injection
  const recent = await getRecentMessages(userId, 15);
  const recentFormatted = recent.map(
    (m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`
  );

  const contextPrompt = buildPrompt(
    reason ?? "The user requested a phone call.",
    recentFormatted,
    []
  );

  // Generate a call summary/greeting via Claude
  const greeting = await queryClaudeHeadless(
    `Based on this context, generate a brief, natural greeting for starting a phone call with the user. Be warm but concise:\n\n${contextPrompt}`
  );

  const call = await twilioClient.calls.create({
    to: config.owner.phoneNumber,
    from: config.twilio.phoneNumber,
    twiml: `<Response><Say voice="alice">${escapeXml(greeting.result)}</Say><Gather input="speech" timeout="10" speechTimeout="auto"><Say voice="alice">I'm listening.</Say></Gather></Response>`,
  });

  return call.sid;
}

/**
 * Process a completed call transcript.
 * Sends the transcript through Claude for task extraction and sends a summary to Telegram.
 */
export async function processCallTranscript(
  userId: number,
  transcript: string
): Promise<string> {
  const response = await queryClaudeHeadless(
    `Process this phone call transcript. Extract any action items, decisions, or important information. Provide a concise summary:\n\n${transcript}`
  );

  return response.result;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
