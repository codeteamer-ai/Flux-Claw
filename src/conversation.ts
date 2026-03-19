import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import type { Conversation } from "./types.js";
import { config } from "./config.js";

/** In-memory conversation store, keyed by Telegram chat ID */
const conversations = new Map<number, Conversation>();

/** Idle timeout: clear conversations after 1 hour of inactivity */
const IDLE_MS = 60 * 60 * 1000;

export function getHistory(chatId: number): ChatCompletionMessageParam[] {
  const conv = conversations.get(chatId);
  if (!conv) return [];
  if (Date.now() - conv.lastActive > IDLE_MS) {
    conversations.delete(chatId);
    return [];
  }
  return conv.messages;
}

export function addMessage(
  chatId: number,
  role: "user" | "assistant",
  content: string,
): void {
  let conv = conversations.get(chatId);
  if (!conv) {
    conv = { messages: [], lastActive: Date.now() };
    conversations.set(chatId, conv);
  }
  conv.messages.push({ role, content });
  conv.lastActive = Date.now();

  // Trim old messages, always keeping the system prompt slot free
  if (conv.messages.length > config.maxHistory) {
    conv.messages = conv.messages.slice(-config.maxHistory);
  }
}

export function clearHistory(chatId: number): void {
  conversations.delete(chatId);
}

export function getStats(): { chats: number; messages: number } {
  let messages = 0;
  for (const conv of conversations.values()) {
    messages += conv.messages.length;
  }
  return { chats: conversations.size, messages };
}
