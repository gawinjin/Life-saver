# Life-saver: Your Personal 24/7 AI Assistant

A secure, always-on AI assistant that lives in your Telegram. Talk to Claude anytime via text, voice messages, or even phone calls — all running privately on your own computer.

## What You Get

- **Text chat** — Send messages to Claude via Telegram
- **Voice messages** — Send voice notes, get spoken replies back
- **Phone calls** — Say "call me" and Claude calls your phone for a conversation
- **Memory** — Claude remembers your past conversations and context
- **Proactive check-ins** — Claude messages you every 30 minutes (optional)
- **Multi-modal** — Send photos and documents for analysis

## What You Need

Before starting, make sure you have:

| Requirement | How to Get It |
|-------------|---------------|
| **Mac or Linux computer** | Must stay on 24/7 for always-on operation |
| **Bun** | Install from [bun.sh](https://bun.sh): `curl -fsSL https://bun.sh/install \| bash` |
| **Claude Code** | Install from [claude.ai/code](https://claude.ai/code) |
| **Telegram account** | Download Telegram app on your phone |

### Required Accounts (all have free tiers)

1. **Supabase** — Free database: [supabase.com](https://supabase.com)
2. **OpenAI** — For memory embeddings: [platform.openai.com](https://platform.openai.com)
3. **Google AI Studio** — Free Gemini API for voice transcription: [aistudio.google.com](https://aistudio.google.com)
4. **ElevenLabs** — Voice synthesis (optional): [elevenlabs.io](https://elevenlabs.io)
5. **Twilio** — Phone calls (optional): [twilio.com](https://twilio.com)

---

## Setup Guide

### Step 1: Create Your Telegram Bot

1. Open Telegram and search for **@BotFather**
2. Send `/newbot`
3. Choose a name (e.g., "My Life-saver")
4. Choose a username (must end in `bot`, e.g., `my_lifesaver_bot`)
5. **Copy the token** — you'll need it later (looks like `123456789:ABCdefGHI...`)

### Step 2: Find Your Telegram User ID

1. In Telegram, search for **@userinfobot**
2. Send any message
3. **Copy your user ID** — a number like `123456789`

### Step 3: Set Up Supabase Database

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Click "New Project"
3. Name it "lifesaver" and set a database password
4. Wait for the project to be created
5. Go to **Settings → API** and copy:
   - Project URL (looks like `https://xxxxx.supabase.co`)
   - `anon` public key
   - `service_role` secret key

6. Go to **SQL Editor** and run this command to enable vector search:
   ```sql
   create extension if not exists vector;
   ```

### Step 4: Get Your API Keys

**OpenAI (required for memory):**
1. Go to [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Create a new API key and copy it

**Gemini (required for voice transcription):**
1. Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Create an API key and copy it

**ElevenLabs (optional, for voice replies):**
1. Go to [elevenlabs.io](https://elevenlabs.io) and create account
2. Go to Profile → API Keys and copy your key

**Twilio (optional, for phone calls):**
1. Go to [twilio.com](https://twilio.com) and create account
2. Get a phone number from the console
3. Copy your Account SID, Auth Token, and phone number

### Step 5: Configure the Project

1. Open Terminal and navigate to the project folder:
   ```bash
   cd Life-saver
   ```

2. Copy the example config file:
   ```bash
   cp .env.example .env
   ```

3. Open `.env` in a text editor and fill in your values:
   ```bash
   # Required - Telegram
   TELEGRAM_BOT_TOKEN=your_bot_token_from_botfather
   ALLOWED_USER_IDS=your_telegram_user_id

   # Required - Database
   SUPABASE_URL=https://xxxxx.supabase.co
   SUPABASE_ANON_KEY=your_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

   # Required - Memory
   OPENAI_API_KEY=sk-xxxxx

   # Required - Voice Transcription
   GEMINI_API_KEY=your_gemini_key

   # Optional - Voice Replies
   ELEVENLABS_API_KEY=your_elevenlabs_key

   # Optional - Phone Calls
   TWILIO_ACCOUNT_SID=your_sid
   TWILIO_AUTH_TOKEN=your_token
   TWILIO_PHONE_NUMBER=+1234567890
   OWNER_PHONE_NUMBER=+1234567890
   ```

### Step 6: Install and Run

1. Install dependencies:
   ```bash
   bun install
   ```

2. Set up the database tables:
   ```bash
   bun run db:setup
   ```

3. Start the assistant:
   ```bash
   bun run start
   ```

You should see:
```
╔══════════════════════════════════════════╗
║   Life-saver: Always-On AI Assistant     ║
║   Secure · Private · Local-only          ║
╚══════════════════════════════════════════╝

Initializing subsystems...
  ✓ Memory system (Supabase + pgvector)
  ✓ Voice transcription (Gemini)
  ✓ Speech synthesis (ElevenLabs)
  ✓ Phone integration (Twilio)

Bot is running. Press Ctrl+C to stop.
```

### Step 7: Test It

1. Open Telegram
2. Find your bot by its username
3. Send "Hello!"
4. You should get a response from Claude

---

## How to Use

### Text Messages
Just type anything to your bot. Claude will respond with helpful answers, code, explanations, and more.

### Voice Messages
Hold the microphone button in Telegram and speak. Claude will:
1. Transcribe your message
2. Process it with full conversation context
3. Reply with text (or voice if ElevenLabs is configured)

### Phone Calls
Send "call me" to your bot. Claude will:
1. Call your phone number via Twilio
2. Have a real-time conversation with you
3. Send a summary to Telegram when done

### Photos and Documents
Send any image or file. Claude can analyze photos, read documents, and help with their contents.

### Special Commands
- `call me` — Initiates a phone call
- Just chat normally — Claude remembers context from past conversations

---

## Running 24/7 (Mac)

To keep Life-saver running even after you close Terminal:

### Option A: Simple (Screen)
```bash
# Start a new screen session
screen -S lifesaver

# Run the bot
bun run start

# Detach: Press Ctrl+A, then D
# Reattach later: screen -r lifesaver
```

### Option B: System Service (launchd)

1. Edit the plist file to set your project path:
   ```bash
   nano src/daemon/launchd.plist
   ```
   Change `/path/to/Life-saver` to your actual path

2. Copy to LaunchAgents:
   ```bash
   cp src/daemon/launchd.plist ~/Library/LaunchAgents/ai.lifesaver.plist
   ```

3. Load the service:
   ```bash
   launchctl load ~/Library/LaunchAgents/ai.lifesaver.plist
   ```

Now Life-saver starts automatically when you log in.

**To stop:**
```bash
launchctl unload ~/Library/LaunchAgents/ai.lifesaver.plist
```

---

## Troubleshooting

### "Bot not responding"
- Check that the bot is running in Terminal
- Verify your `TELEGRAM_BOT_TOKEN` is correct
- Make sure your user ID is in `ALLOWED_USER_IDS`

### "Unauthorized access attempt" in logs
- Your Telegram user ID isn't in the allowed list
- Double-check the ID with @userinfobot

### "Missing required environment variable"
- You forgot to fill in a value in `.env`
- Check that `.env` exists (not just `.env.example`)

### Voice messages not working
- Check your `GEMINI_API_KEY` is valid
- Make sure you have API quota remaining

### Phone calls not working
- Verify all Twilio credentials
- Check that your Twilio account has balance
- Confirm `OWNER_PHONE_NUMBER` includes country code (+1 for US)

### Database errors
- Run `bun run db:setup` again
- Check Supabase dashboard for any issues
- Verify your Supabase keys are correct

---

## Cost Breakdown

| Service | Cost |
|---------|------|
| Claude (via Claude Code) | Included in Claude Max ($20/mo) or pay-per-use |
| Supabase | Free tier (500MB database) |
| OpenAI Embeddings | ~$0.13 per 1M tokens |
| Gemini | Free tier (generous limits) |
| ElevenLabs | Free tier (10K chars/mo) or $5/mo |
| Twilio | ~$0.02/min for calls |

**Typical monthly cost: $0-25** (depending on usage)

---

## Security Notes

This assistant is designed with security in mind:

- **No public ports** — Only connects outbound to Telegram
- **User ID restriction** — Only you can use your bot
- **Local processing** — Everything runs on your computer
- **No cloud storage of conversations** — Memory is in your own Supabase
- **Rate limiting** — Prevents abuse even if credentials leak

Keep your `.env` file secret. Never commit it to Git.

---

## Getting Help

- Check the [Claude Code documentation](https://docs.anthropic.com/claude-code)
- Review error messages in Terminal
- Make sure all API keys are valid and have quota

Enjoy your personal AI assistant!
