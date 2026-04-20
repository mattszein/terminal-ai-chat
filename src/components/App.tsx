import { QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { HotkeysProvider } from "react-hotkeys-hook";
import { makeTrpcClient, queryClient, TRPCProvider } from "@/client/trpc";
import { TerminalShell } from '@/components/terminal/TerminalShell';

export default function App() {
  const [trpcClient] = useState(() => makeTrpcClient());

  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        <HotkeysProvider initiallyActiveScopes={["*"]}>
          <TerminalShell />
        </HotkeysProvider>
      </TRPCProvider>
    </QueryClientProvider>
  );
}
