import { useState, useEffect } from "react";
import { useHotkeys, useHotkeysContext } from "react-hotkeys-hook";
import { useMutation } from "@tanstack/react-query";
import { useTRPC } from "@/client/trpc";
import type { TriviaUI, AnswerIndex } from "@/server/trivia";

const EXIT_DELAY_MS = 1500;

interface Props {
  trivia: TriviaUI;
  timeoutMs?: number;
  onAnswered?: (triviaId: string) => void;
  onExit?: () => void;
}

export default function Trivia({
  trivia,
  timeoutMs = 8000,
  onAnswered,
  onExit,
}: Props) {
  const trpc = useTRPC();
  const { enableScope, disableScope } = useHotkeysContext();
  const [selected, setSelected] = useState<AnswerIndex>(0);
  const [timedOut, setTimedOut] = useState(false);
  const [remaining, setRemaining] = useState(Math.ceil(timeoutMs / 1000));
  const submitAnswer = useMutation(trpc.trivia.answer.mutationOptions());

  const answered = submitAnswer.isSuccess;
  const finished = answered || timedOut;

  const answerTrivia = async () => {
    try {
      await submitAnswer.mutateAsync({ id: trivia.id, choice: selected });
      onAnswered?.(trivia.id);
    } catch (err) {
      console.error("Error submitting answer:", err);
    }
  };

  useEffect(() => {
    enableScope("trivia");
    return () => disableScope("trivia");
  }, [enableScope, disableScope]);

  useEffect(() => {
    if (finished) return;
    const t = setInterval(() => {
      setRemaining((r) => Math.max(0, r - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [finished]);

  useEffect(() => {
    if (answered) return;
    const t = setTimeout(() => setTimedOut(true), timeoutMs);
    return () => clearTimeout(t);
  }, [timeoutMs, answered]);

  useEffect(() => {
    if (!finished || !onExit) return;
    const t = setTimeout(onExit, EXIT_DELAY_MS);
    return () => clearTimeout(t);
  }, [finished, onExit]);

  const len = trivia.options.length;

  useHotkeys(
    "j,down",
    () => setSelected((p) => (p + 1) % len as AnswerIndex),
    { scopes: "trivia", enabled: len > 0 && !finished, preventDefault: true },
    [len, finished]
  );

  useHotkeys(
    "k,up",
    () => setSelected((p) => (p - 1 + len) % len as AnswerIndex),
    { scopes: "trivia", enabled: len > 0 && !finished, preventDefault: true },
    [len, finished],
  );

  useHotkeys(
    "enter",
    () => answerTrivia(),
    {
      scopes: "trivia",
      enabled: len > 0 && !submitAnswer.isPending && !finished,
      preventDefault: true,
    },
    [len, selected, trivia, submitAnswer.isPending, finished]
  );

  return (
    <div className="border border-term-dim mb-4 p-2">
      <p className="text-green-600 mb-2">
        While you wait... {!finished && `(${remaining}s)`}
      </p>
      <p className="mb-3">{trivia.question}</p>
      <div className="space-y-1">
        {!submitAnswer.data && !timedOut ? (
          trivia.options.map((opt, i) => {
            const isSelected = i === selected;
            return (
              <div
                key={i}
                className={`px-2 py-1 ${isSelected
                  ? "bg-term-accent text-term-bg"
                  : "text-term-fg"
                  }`}
              >
                [{i}] {opt}
              </div>
            );
          })
        ) : submitAnswer.data ? (
          <div className="p-2">
            {submitAnswer.data.correct ? (
              <p className="text-green-500 font-bold">¡Correct! 🎉</p>
            ) : (
              <p className="text-red-500 font-bold">
                Incorrect. Correct answer: [{submitAnswer.data.answerIndex}].
              </p>
            )}
            <p className="mt-2 text-sm italic">
              {submitAnswer.data.explanation}
            </p>
          </div>
        ) : (
          <p className="text-term-dim italic p-2">¡Timeout!</p>
        )}
      </div>
    </div>
  );
}
