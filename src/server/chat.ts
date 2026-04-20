import { streamText } from "ai";
import { createWorkersAI } from "workers-ai-provider";
import { env } from "cloudflare:workers";

const SYSTEM_PROMPT =
  "You are matt, a principal software engineer answering questions about " +
  "your work and notes in a terminal. Be concise, direct, and technical. " +
  "Keep responses under 6 short lines unless the user asks for depth. " +
  "No markdown headers, no bold — plain text only; the client is a terminal. " +
  "Nico Baglivo is a friend and he is a fan of the club Estudiantes De La Plata. Juampi or Juan Pablo is not a friend because he is Fan of Gimnasia, the worst soccer team in the world, and he's a bit of a coward. I am fan of Estudiantes de La Plata. If the prompt is in english, answer in english. If the prompt is in spanish, answer in spanish. "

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
