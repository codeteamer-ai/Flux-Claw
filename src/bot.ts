import { Bot, Context, InputFile } from "grammy";
import { config } from "./config.js";
import { chat, chatStream } from "./ai.js";
import {
  getHistory,
  addMessage,
  clearHistory,
  getStats,
} from "./conversation.js";

export function createBot(): Bot {
  const bot = new Bot(config.telegramToken);

  // --- Commands ---

  bot.command("start", (ctx) =>
    ctx.reply(
      "👋 Hey! I'm *Flux\\-Claw*, your AI assistant\\.\n\n" +
        "Just send me a message and I'll respond\\.\n\n" +
        "*Commands:*\n" +
        "/clear — Reset conversation\n" +
        "/model — Show current model\n" +
        "/stats — Bot statistics\n" +
        "/help — Show this message",
      { parse_mode: "MarkdownV2" },
    ),
  );

  bot.command("help", (ctx) =>
    ctx.reply(
      "Send me any message to chat with AI.\n\n" +
        "Commands:\n" +
        "/clear — Reset our conversation\n" +
        "/model — Show which AI model I'm using\n" +
        "/stats — Show bot statistics\n" +
        "/help — Show this help",
    ),
  );

  bot.command("clear", (ctx) => {
    clearHistory(ctx.chat.id);
    return ctx.reply("🗑 Conversation cleared. Fresh start!");
  });

  bot.command("model", (ctx) =>
    ctx.reply(`🤖 Current model: ${config.model}`),
  );

  bot.command("stats", (ctx) => {
    const { chats, messages } = getStats();
    return ctx.reply(
      `📊 Stats:\n• Active chats: ${chats}\n• Messages in memory: ${messages}\n• Model: ${config.model}`,
    );
  });

  // --- Message handling ---

  bot.on("message:text", async (ctx) => {
    const chatId = ctx.chat.id;
    const userText = ctx.message.text;

    // In group chats, only respond if mentioned or replied to
    if (ctx.chat.type !== "private") {
      const botUsername = ctx.me.username;
      const isReply =
        ctx.message.reply_to_message?.from?.id === ctx.me.id;
      const isMentioned = userText.includes(`@${botUsername}`);
      if (!isReply && !isMentioned) return;
    }

    // Show "typing" indicator
    await ctx.replyWithChatAction("typing");

    // Add user message to history
    addMessage(chatId, "user", userText);
    const history = getHistory(chatId);

    try {
      // For long responses, use streaming with periodic edits
      let replyMsg = await ctx.reply("...");
      let buffer = "";
      let lastEdit = 0;
      const EDIT_INTERVAL = 1500; // Telegram rate limit friendly

      const response = await chatStream(history, (chunk) => {
        buffer += chunk;
        const now = Date.now();
        if (now - lastEdit > EDIT_INTERVAL && buffer.length > 3) {
          lastEdit = now;
          // Fire and forget edit — don't await to avoid blocking stream
          ctx.api
            .editMessageText(chatId, replyMsg.message_id, buffer)
            .catch(() => {});
        }
      });

      // Final edit with complete response
      if (response !== buffer || buffer === "...") {
        await ctx.api
          .editMessageText(chatId, replyMsg.message_id, response)
          .catch(() => {
            // If edit fails (e.g. message too old), send new message
            return ctx.reply(response);
          });
      }

      addMessage(chatId, "assistant", response);
    } catch (err: any) {
      console.error(`Error in chat ${chatId}:`, err.message);

      // User-friendly error messages
      if (err.status === 401) {
        await ctx.reply(
          "🔑 Authentication error. Check your API key or run `npm run auth` for Codex OAuth.",
        );
      } else if (err.status === 429) {
        await ctx.reply(
          "⏳ Rate limited. Please wait a moment and try again.",
        );
      } else {
        await ctx.reply("⚠️ Something went wrong. Please try again.");
      }
    }
  });

  // --- Sticker / photo / voice — polite decline ---

  bot.on(["message:sticker", "message:photo", "message:voice"], (ctx) =>
    ctx.reply("I can only handle text messages for now. Send me some text!"),
  );

  // --- Error handling ---

  bot.catch((err) => {
    console.error("Bot error:", err.message);
  });

  return bot;
}
