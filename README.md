# ⚡ Flux-Claw

**OpenClaw, simplified.** A lightweight Telegram AI chatbot with OpenAI integration and Codex OAuth support.

While [OpenClaw](https://github.com/openclaw/openclaw) is a massive 310k+ star project supporting 12+ channels, plugins, memory systems, and native apps — Flux-Claw does one thing well: **Telegram + AI chat** in ~400 lines of TypeScript.

## Features

- **Telegram bot** via [grammY](https://grammy.dev/) with group chat support
- **OpenAI GPT** chat with streaming responses
- **Codex OAuth** — use your ChatGPT Plus/Pro subscription (no per-token billing)
- **Conversation memory** — per-chat history with auto-cleanup
- **Live streaming** — responses update in real-time as the AI types

## Quick Start

```bash
# Install dependencies
npm install

# Copy and fill in your config
cp .env.example .env
# Edit .env with your TELEGRAM_BOT_TOKEN and OPENAI_API_KEY

# Run in development mode
npm run dev
```

## Codex OAuth Setup

Use your ChatGPT subscription instead of paying per-token:

```bash
npm run auth
```

This opens a browser to authorize with OpenAI, then saves tokens to `.env` and sets the model to `gpt-5.4-codex`.

## Commands

| Command  | Description               |
| -------- | ------------------------- |
| `/start` | Welcome message           |
| `/clear` | Reset conversation        |
| `/model` | Show current AI model     |
| `/stats` | Bot statistics            |
| `/help`  | Show available commands   |

## Architecture

```
src/
├── index.ts          Entry point
├── bot.ts            Telegram bot (grammY)
├── ai.ts             OpenAI client & streaming
├── auth.ts           Codex OAuth PKCE flow
├── config.ts         Environment config
├── conversation.ts   Per-chat message history
└── types.ts          TypeScript types
```

## How It Compares to OpenClaw

| Feature              | OpenClaw           | Flux-Claw        |
| -------------------- | ------------------ | ---------------- |
| Channels             | 12+                | Telegram only    |
| Lines of code        | ~200k+             | ~400             |
| Plugins              | 13k+ in ClawHub    | None (yet)       |
| Memory               | Vector + keyword   | In-memory        |
| LLM providers        | 5+                 | OpenAI           |
| Codex OAuth          | ✅                 | ✅               |
| Streaming responses  | ✅                 | ✅               |
| Group chat support   | ✅                 | ✅               |
| Self-hosted          | ✅                 | ✅               |

## License

MIT
