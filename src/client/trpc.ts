import { QueryClient } from "@tanstack/react-query";
import {
  createTRPCClient,
  httpBatchStreamLink,
  httpSubscriptionLink,
  splitLink,
} from "@trpc/client";
import { createTRPCContext } from "@trpc/tanstack-react-query";
import superjson from "superjson";
import type { AppRouter } from "@/server/trpc";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: false,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});

export const { TRPCProvider, useTRPC, useTRPCClient } =
  createTRPCContext<AppRouter>();


export function makeTrpcClient(apiBase = "/api/trpc") {
  return createTRPCClient<AppRouter>({
    links: [
      splitLink({
        condition: (op) => op.type === "subscription",
        true: httpSubscriptionLink({
          url: apiBase,
          transformer: superjson,
          // Default EventSource sends credentials only same-origin; for
          // cross-origin iframe embedding we'd set `withCredentials: true`
          // here AND allowlist the origin in the server's CORS config.
        }),
        false: httpBatchStreamLink({
          url: apiBase,
          transformer: superjson,
        }),
      }),
    ],
  });
}
