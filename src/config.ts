import "dotenv/config";

export const config = {
  /** Telegram bot token from @BotFather */
  telegramToken: env("TELEGRAM_BOT_TOKEN"),

  /** OpenAI API key (standard auth) */
  openaiApiKey: process.env.OPENAI_API_KEY || "",

  /** Codex OAuth tokens (subscription auth) */
  codexAccessToken: process.env.OPENAI_CODEX_ACCESS_TOKEN || "",
  codexRefreshToken: process.env.OPENAI_CODEX_REFRESH_TOKEN || "",

  /** Which model to call */
  model: process.env.OPENAI_MODEL || "gpt-4o",

  /** System prompt */
  systemPrompt:
    process.env.SYSTEM_PROMPT ||
    "You are Flux-Claw, a helpful AI assistant on Telegram. Be concise, friendly, and useful.",

  /** Optional admin user ID */
  adminUserId: process.env.ADMIN_USER_ID
    ? Number(process.env.ADMIN_USER_ID)
    : null,

  /** Max conversation history per chat */
  maxHistory: 50,

  /** Auth server port for Codex OAuth callback */
  authPort: 1455,
} as const;

/** Whether we're using Codex OAuth vs standard API key */
export function useCodexAuth(): boolean {
  return !!config.codexAccessToken && !config.openaiApiKey;
}

function env(key: string): string {
  const val = process.env[key];
  if (!val) {
    console.error(`❌ Missing required env var: ${key}`);
    console.error(`   Copy .env.example to .env and fill it in.`);
    process.exit(1);
  }
  return val;
}
