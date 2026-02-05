/**
 * Centralized configuration loaded from environment variables.
 * All secrets stay in env vars — never hardcoded.
 */

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnv(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

export const config = {
  telegram: {
    botToken: requireEnv("TELEGRAM_BOT_TOKEN"),
    allowedUserIds: requireEnv("ALLOWED_USER_IDS")
      .split(",")
      .map((id) => Number(id.trim())),
  },

  supabase: {
    url: requireEnv("SUPABASE_URL"),
    anonKey: requireEnv("SUPABASE_ANON_KEY"),
    serviceRoleKey: requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
  },

  openai: {
    apiKey: requireEnv("OPENAI_API_KEY"),
    embeddingModel: "text-embedding-3-large",
    embeddingDimensions: 1536,
  },

  gemini: {
    apiKey: requireEnv("GEMINI_API_KEY"),
  },

  elevenlabs: {
    apiKey: requireEnv("ELEVENLABS_API_KEY"),
    voiceId: optionalEnv("ELEVENLABS_VOICE_ID", "21m00Tcm4TlvDq8ikWAM"),
  },

  twilio: {
    accountSid: requireEnv("TWILIO_ACCOUNT_SID"),
    authToken: requireEnv("TWILIO_AUTH_TOKEN"),
    phoneNumber: requireEnv("TWILIO_PHONE_NUMBER"),
  },

  owner: {
    phoneNumber: requireEnv("OWNER_PHONE_NUMBER"),
  },

  daemon: {
    checkinIntervalMinutes: Number(
      optionalEnv("CHECKIN_INTERVAL_MINUTES", "30")
    ),
  },
} as const;
