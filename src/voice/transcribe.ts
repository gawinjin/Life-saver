/**
 * Voice transcription using Google Gemini API.
 * Supports multilingual audio transcription.
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import { config } from "../config.js";

let genAI: GoogleGenerativeAI;

export function initTranscription(): void {
  genAI = new GoogleGenerativeAI(config.gemini.apiKey);
}

/**
 * Transcribe audio data to text using Gemini.
 */
export async function transcribeAudio(
  audioBuffer: Buffer,
  mimeType = "audio/ogg"
): Promise<string> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

  const audioBase64 = audioBuffer.toString("base64");

  const result = await model.generateContent([
    {
      inlineData: {
        mimeType,
        data: audioBase64,
      },
    },
    {
      text: "Transcribe this audio message accurately. Return only the transcription text, nothing else. If the audio is in a language other than English, transcribe in the original language and provide an English translation on the next line prefixed with [EN]:",
    },
  ]);

  const response = result.response;
  return response.text().trim();
}
