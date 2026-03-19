import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { config, useCodexAuth } from "./config.js";

let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (client) return client;

  if (useCodexAuth()) {
    // Codex OAuth: use the access token as bearer, hit the Codex API base
    client = new OpenAI({
      apiKey: config.codexAccessToken,
      baseURL: "https://api.openai.com/v1",
      defaultHeaders: {
        Authorization: `Bearer ${config.codexAccessToken}`,
      },
    });
  } else {
    // Standard API key auth
    client = new OpenAI({
      apiKey: config.openaiApiKey,
    });
  }
  return client;
}

/** Reset client (e.g. after token refresh) */
export function resetClient(): void {
  client = null;
}

/** Send conversation to OpenAI and stream the response */
export async function chat(
  history: ChatCompletionMessageParam[],
): Promise<string> {
  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: config.systemPrompt },
    ...history,
  ];

  const ai = getClient();

  const response = await ai.chat.completions.create({
    model: config.model,
    messages,
    max_tokens: 4096,
    temperature: 0.7,
  });

  return response.choices[0]?.message?.content ?? "(no response)";
}

/** Stream chat response, calling onChunk for each piece of text */
export async function chatStream(
  history: ChatCompletionMessageParam[],
  onChunk: (text: string) => void,
): Promise<string> {
  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: config.systemPrompt },
    ...history,
  ];

  const ai = getClient();

  const stream = await ai.chat.completions.create({
    model: config.model,
    messages,
    max_tokens: 4096,
    temperature: 0.7,
    stream: true,
  });

  let full = "";
  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content;
    if (delta) {
      full += delta;
      onChunk(delta);
    }
  }

  return full || "(no response)";
}
