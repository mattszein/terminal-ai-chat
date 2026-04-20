import { useCallback, useEffect, useRef, useState } from "react";
import TerminalInput from "@/components/terminal/TerminalInput";
import Trivia from "@/components/terminal/Trivia";
import filter from "@/client/filter";
import { useTRPCClient } from "@/client/trpc";
import type { TriviaUI } from "@/server/trivia";

export type LineKind =
  | "system"
  | "prompt"
  | "output"
  | "error"
  | "ascii";

interface Line {
  id: number;
  kind: LineKind;
  text: string;
  streaming?: boolean;
}

export const BOOT_LINES: Line[] = [
  { id: 1, kind: "system", text: "matt.sh — v0.1.0" },
  { id: 2, kind: "system", text: "type `man` or ask anything." },
  { id: 3, kind: "output", text: "" },
  { id: 4, kind: "output", text: "Hey, i'm matt. how can i help you?" },
];

interface Props {
  lines?: Line[];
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
  const [currentLines, setCurrentLines] = useState<Line[]>(lines);
  const [displayedTrivia, setDisplayedTrivia] = useState<TriviaUI | null>(null);
  const [nextTrivia, setNextTrivia] = useState<TriviaUI | null>(null);
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const unsubRef = useRef<(() => void) | null>(null);
  const graceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fetchingTriviaRef = useRef(false);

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

  function appendLine(line: Omit<Line, "id">): number {
    const id = Date.now() + Math.random();
    setCurrentLines((prev) => [...prev, { ...line, id }]);
    return id;
  }

  function updateLine(id: number, patch: Partial<Line>) {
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
    <div className="relative h-dvh w-full overflow-y-auto bg-term-bg text-term-fg font-mono p-4 md:p-6 selection:bg-term-accent selection:text-term-bg text-lg">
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
          />
        )}
      </div>
    </div>
  );
}

export function Line(line: Line) {
  if (line.kind === "ascii") {
    return (
      <pre className="text-term-fg whitespace-pre text-xs md:text-sm leading-tight">
        {line.text}
      </pre>
    );
  }

  return (
    <div className={lineClass(line.kind)}>
      {line.kind === "prompt" ? (
        <p>
          <span className="text-blue-400 select-none mr-2">{">"}</span>
          <span>{line.text}</span>
        </p>
      ) : (
        <p>{line.text}</p>
      )}
    </div>
  );
}

export function lineClass(kind: Line["kind"]): string {
  switch (kind) {
    case "system":
      return "text-term-dim";
    case "prompt":
      return "text-term-fg";
    case "error":
      return "text-term-red";
    case "ascii":
    case "output":
    default:
      return "text-term-fg";
  }
}
