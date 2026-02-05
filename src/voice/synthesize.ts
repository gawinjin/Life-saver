/**
 * Text-to-speech synthesis using ElevenLabs API.
 */

import { ElevenLabsClient } from "elevenlabs";
import { config } from "../config.js";

let client: ElevenLabsClient;

export function initSynthesis(): void {
  client = new ElevenLabsClient({ apiKey: config.elevenlabs.apiKey });
}

/**
 * Convert text to speech audio buffer using ElevenLabs.
 */
export async function synthesizeSpeech(text: string): Promise<Buffer> {
  const audioStream = await client.textToSpeech.convert(
    config.elevenlabs.voiceId,
    {
      text,
      model_id: "eleven_multilingual_v2",
      output_format: "mp3_44100_128",
    }
  );

  // Collect the stream into a buffer
  const chunks: Uint8Array[] = [];
  for await (const chunk of audioStream) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
