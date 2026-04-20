import { initTRPC, TRPCError } from "@trpc/server";
import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import superjson from "superjson";
import { z } from "zod";
import { assertTrivia, pickTrivia } from "./trivia";
import { workersAi } from "./chat";

export interface TrpcContext {
}

export function createContext(opts: FetchCreateContextFnOptions): TrpcContext {
  return {};
}

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
  sse: {
    ping: { enabled: true, intervalMs: 3000 },
    maxDurationMs: 5 * 60 * 1000,
    client: { reconnectAfterInactivityMs: 5000 },
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

/* ------------------------------- routes ------------------------------- */

export const appRouter = router({
  trivia: router({
    get: publicProcedure
      .input(z.object({ seen: z.array(z.string()).max(50).optional() }).optional())
      .query(({ input }) => {
        const q = pickTrivia(input?.seen ?? []);
        return {
          id: q.id,
          question: q.question,
          options: q.options,
        };
      }),

    answer: publicProcedure
      .input(z.object({ id: z.string(), choice: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]) }))
      .mutation(({ input }) => {
        const q = assertTrivia({ id: input.id, answerIndex: input.choice });
        if (!q) throw new TRPCError({ code: "NOT_FOUND" });
        return {
          id: q.id,
          correct: q.answerIndex === input.choice,
          answerIndex: q.answerIndex,
          explanation: q.explanation,
        };
      }),
  }),

  chat: router({
    ask: publicProcedure
      .input(z.object({ prompt: z.string().trim().min(1).max(500) }))
      .subscription(async function* ({ input, signal }) {
        const provider = workersAi();
        for await (const chunk of provider.stream(input.prompt, signal)) {
          yield { chunk };
        }
      }),
  }),

});

export type AppRouter = typeof appRouter;
