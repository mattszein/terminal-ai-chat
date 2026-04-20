import type { APIRoute } from "astro";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter, createContext } from "@/server/trpc";

export const prerender = false;

// CORS: permissive for now so the terminal can be embedded as an iframe
// widget from any site. Lock down to an allowlist before any sensitive data
// flows through the API (right now there's none — chat is anonymous).
function corsHeaders(origin: string | null): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": origin ?? "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, x-trpc-source",
    "Access-Control-Max-Age": "86400",
    // SSE responses should not be cached by intermediaries
    Vary: "Origin",
  };
}

const handler: APIRoute = async ({ request }) => {
  const origin = request.headers.get("Origin");

  // Preflight
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }

  const response = await fetchRequestHandler({
    endpoint: "/api/trpc",
    req: request,
    router: appRouter,
    createContext,
    onError({ error, path }) {
      console.error(`[trpc] ${path ?? "<no-path>"} :: ${error.message}`);
    },
  });

  // Merge CORS onto the tRPC response (including SSE streams)
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(corsHeaders(origin))) headers.set(k, v);

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

export const GET = handler;
export const POST = handler;
export const OPTIONS = handler;
