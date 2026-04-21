import { useCallback, useEffect, useRef, useState } from "react";
import TerminalInput from "@/components/terminal/TerminalInput";
import Trivia from "@/components/terminal/Trivia";
import { Line, type LineData } from "@/components/terminal/Line";
import { BOOT_LINES } from "@/components/terminal/boot";
import filter from "@/client/filter";
import { useTRPCClient } from "@/client/trpc";
import type { TriviaUI } from "@/server/trivia";

interface Props {
  lines?: LineData[];
  input?: string;
  caret?: boolean;
}

type TerminalMode = "idle" | "loading";

const TRIVIA_GRACE_MS = 3000;

export function TerminalShell({
  lines = BOOT_LINES,
}: Props) {
  const trpcClient = useTRPCClient();
  const [mode, setMode] = useState<TerminalMode>("idle");
  const [triviaOpen, setTriviaOpen] = useState(false);
  const [currentLines, setCurrentLines] = useState<LineData[]>(lines);
  const [displayedTrivia, setDisplayedTrivia] = useState<TriviaUI | null>(null);
  const [nextTrivia, setNextTrivia] = useState<TriviaUI | null>(null);
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const unsubRef = useRef<(() => void) | null>(null);
  const graceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fetchingTriviaRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [currentLines, triviaOpen, displayedTrivia]);

  useEffect(() => {
    if (mode === "idle" && !triviaOpen) inputRef.current?.focus();
  }, [mode, triviaOpen]);

  function handleShellMouseUp() {
    if (triviaOpen) return;
    const selection = window.getSelection();
    if (selection && selection.toString().length > 0) return;
    inputRef.current?.focus();
  }

  const loadNextTrivia = useCallback(
    async (seen: string[]) => {
      if (fetchingTriviaRef.current) return;
      fetchingTriviaRef.current = true;
      try {
        const data = await trpcClient.trivia.get.query({ seen });
        setNextTrivia(data);
      } catch (err) {
        console.error("failed to preload trivia", err);
      } finally {
        fetchingTriviaRef.current = false;
      }
    },
    [trpcClient]
  );

  useEffect(() => {
    void loadNextTrivia([]);
  }, [loadNextTrivia]);

  useEffect(() => {
    return () => {
      unsubRef.current?.();
      if (graceTimerRef.current) clearTimeout(graceTimerRef.current);
    };
  }, []);

  function appendLine(line: Omit<LineData, "id">): number {
    const id = Date.now() + Math.random();
    setCurrentLines((prev) => [...prev, { ...line, id }]);
    return id;
  }

  function updateLine(id: number, patch: Partial<LineData>) {
    setCurrentLines((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...patch } : l))
    );
  }

  function finishStream() {
    graceTimerRef.current = setTimeout(() => {
      setTriviaOpen(false);
      setMode("idle");
    }, TRIVIA_GRACE_MS);
  }

  function startAiStream(prompt: string) {
    const streamId = appendLine({ kind: "output", text: "", streaming: true });

    setMode("loading");
    if (nextTrivia) {
      setDisplayedTrivia(nextTrivia);
      setNextTrivia(null);
      setTriviaOpen(true);
    }

    const sub = trpcClient.chat.ask.subscribe(
      { prompt },
      {
        onData: ({ chunk }) => {
          setCurrentLines((prev) =>
            prev.map((l) =>
              l.id === streamId ? { ...l, text: l.text + chunk } : l
            )
          );
        },
        onError: (err) => {
          updateLine(streamId, {
            kind: "error",
            text: `[error] ${err.message}`,
            streaming: false,
          });
          finishStream();
        },
        onComplete: () => {
          updateLine(streamId, { streaming: false });
          finishStream();
        },
      }
    );
    unsubRef.current = () => sub.unsubscribe();
  }

  function handleCommand(input: string) {
    const result = filter(input);
    appendLine({ kind: "prompt", text: input });

    if (result.kind === "local") {
      appendLine({
        kind: result.pre ? "ascii" : "output",
        text: result.text,
      });
      return;
    }

    startAiStream(result.prompt);
  }

  return (
    <div
      ref={scrollRef}
      onMouseUp={handleShellMouseUp}
      className="relative h-dvh w-full overflow-y-auto bg-term-bg text-term-fg font-mono p-2 selection:bg-term-accent selection:text-term-bg text-lg"
    >
      <div className="relative z-0 max-w-4xl">
        <div className="whitespace-pre-wrap wrap-break-words">
          {currentLines.map((line) => (
            <Line key={line.id} {...line} />
          ))}
        </div>
        {triviaOpen && displayedTrivia ? (
          <Trivia
            trivia={displayedTrivia}
            timeoutMs={8000}
            onAnswered={(id) => {
              const newSeen = [...seenIds, id];
              setSeenIds(newSeen);
              void loadNextTrivia(newSeen);
            }}
            onExit={() => {
              setTriviaOpen(false);
              setDisplayedTrivia(null);
              if (!nextTrivia) void loadNextTrivia(seenIds);
            }}
          />
        ) : (
          <TerminalInput
            onSubmit={handleCommand}
            disabled={mode === "loading"}
            inputRef={inputRef}
          />
        )}
      </div>
    </div>
  );
}
