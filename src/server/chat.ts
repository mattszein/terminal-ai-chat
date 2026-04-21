import { streamText } from "ai";
import { createWorkersAI } from "workers-ai-provider";
import { env } from "cloudflare:workers";
import { SYSTEM_PROMPT } from "./prompts";

export interface ChatProvider {
  stream(prompt: string, signal?: AbortSignal): AsyncIterable<string>;
}

export function workersAi(): ChatProvider {
  const workersai = createWorkersAI({ binding: env.AI });

  return {
    async *stream(prompt, signal) {
      const result = streamText({
        model: workersai(env.CHAT_MODEL, { safePrompt: true }),
        system: SYSTEM_PROMPT,
        prompt,
        maxOutputTokens: 400,
        abortSignal: signal,
      });

      for await (const chunk of result.textStream) {
        yield chunk;
      }
    },
  };
}
