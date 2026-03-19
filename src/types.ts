import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

/** Per-chat conversation state */
export interface Conversation {
  messages: ChatCompletionMessageParam[];
  lastActive: number;
}

/** Stored Codex OAuth credentials */
export interface CodexCredentials {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  accountId?: string;
}
