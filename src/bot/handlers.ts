/**
 * Telegram bot message handlers.
 * Routes text, voice, image, and file messages through the processing pipeline.
 */

import type { Context } from "grammy";
import { queryClaudeHeadless, buildPrompt } from "../claude/headless.js";
import { storeMessage } from "../memory/store.js";
import { buildMemoryContext } from "../memory/search.js";
import { transcribeAudio } from "../voice/transcribe.js";
import { synthesizeSpeech } from "../voice/synthesize.js";
import { callOwner, processCallTranscript } from "../voice/phone.js";

/**
 * Handle incoming text messages.
 */
export async function handleTextMessage(ctx: Context): Promise<void> {
  const text = ctx.message?.text;
  const userId = ctx.from!.id;

  if (!text) return;

  // Check for special commands
  if (text.toLowerCase().startsWith("call me")) {
    await handleCallRequest(ctx, userId, text);
    return;
  }

  await processAndRespond(ctx, userId, text);
}

/**
 * Handle incoming voice messages.
 * Transcribes audio, processes through Claude, optionally returns voice reply.
 */
export async function handleVoiceMessage(ctx: Context): Promise<void> {
  const voice = ctx.message?.voice;
  const userId = ctx.from!.id;

  if (!voice) return;

  await ctx.reply("🎧 Transcribing your voice message...");

  try {
    // Download voice file from Telegram
    const file = await ctx.api.getFile(voice.file_id);
    const url = `https://api.telegram.org/file/bot${ctx.api.token}/${file.file_path}`;
    const response = await fetch(url);
    const audioBuffer = Buffer.from(await response.arrayBuffer());

    // Transcribe
    const transcription = await transcribeAudio(audioBuffer);
    await ctx.reply(`📝 Transcription: ${transcription}`);

    // Process through Claude and respond
    await processAndRespond(ctx, userId, transcription, true);
  } catch (error) {
    console.error("Voice processing error:", error);
    await ctx.reply("Failed to process voice message. Please try again.");
  }
}

/**
 * Handle incoming photos/images.
 */
export async function handlePhotoMessage(ctx: Context): Promise<void> {
  const photos = ctx.message?.photo;
  const caption = ctx.message?.caption ?? "Describe this image.";
  const userId = ctx.from!.id;

  if (!photos || photos.length === 0) return;

  // Get the highest resolution photo
  const photo = photos[photos.length - 1];
  const file = await ctx.api.getFile(photo.file_id);
  const url = `https://api.telegram.org/file/bot${ctx.api.token}/${file.file_path}`;

  const prompt = `[User sent an image: ${url}]\n\nUser message: ${caption}`;
  await processAndRespond(ctx, userId, prompt);
}

/**
 * Handle incoming documents/files.
 */
export async function handleDocumentMessage(ctx: Context): Promise<void> {
  const doc = ctx.message?.document;
  const caption = ctx.message?.caption ?? "Analyze this file.";
  const userId = ctx.from!.id;

  if (!doc) return;

  const file = await ctx.api.getFile(doc.file_id);
  const url = `https://api.telegram.org/file/bot${ctx.api.token}/${file.file_path}`;

  const prompt = `[User sent a file: ${doc.file_name} (${doc.mime_type}), URL: ${url}]\n\nUser message: ${caption}`;
  await processAndRespond(ctx, userId, prompt);
}

/**
 * Core processing pipeline: memory retrieval → Claude query → store response → reply.
 */
async function processAndRespond(
  ctx: Context,
  userId: number,
  userMessage: string,
  voiceReply = false
): Promise<void> {
  try {
    // Store the user's message
    await storeMessage({
      user_id: userId,
      role: "user",
      content: userMessage,
    });

    // Build context from memory
    const memory = await buildMemoryContext(userId, userMessage);

    // Build enriched prompt and query Claude
    const enrichedPrompt = buildPrompt(
      userMessage,
      memory.recentMessages,
      memory.semanticResults
    );

    const response = await queryClaudeHeadless(enrichedPrompt);

    if (response.isError) {
      await ctx.reply(`Error: ${response.result}`);
      return;
    }

    // Store the assistant's response
    await storeMessage({
      user_id: userId,
      role: "assistant",
      content: response.result,
    });

    // Send text response
    await ctx.reply(response.result, { parse_mode: "Markdown" });

    // Optionally send voice reply
    if (voiceReply) {
      try {
        const audioBuffer = await synthesizeSpeech(response.result);
        await ctx.replyWithVoice(new Blob([audioBuffer]) as never);
      } catch (ttsError) {
        console.error("TTS failed, text reply already sent:", ttsError);
      }
    }
  } catch (error) {
    console.error("Processing error:", error);
    await ctx.reply("Something went wrong. Please try again.");
  }
}

/**
 * Handle "call me" command — initiates outbound phone call.
 */
async function handleCallRequest(
  ctx: Context,
  userId: number,
  text: string
): Promise<void> {
  try {
    await ctx.reply("📞 Initiating call...");
    const callSid = await callOwner(userId, text);
    await ctx.reply(`Call initiated (SID: ${callSid}). Pick up your phone!`);
  } catch (error) {
    console.error("Call initiation failed:", error);
    await ctx.reply("Failed to initiate call. Check Twilio configuration.");
  }
}
