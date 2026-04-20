export type AnswerIndex = 0 | 1 | 2 | 3;

export interface TriviaQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  answerIndex: AnswerIndex;
  explanation: string;
}

export type TriviaUI = Omit<TriviaQuestion, "answerIndex" | "explanation">;
export type TriviaAnswer = Pick<TriviaQuestion, "id" | "answerIndex">;
export type TriviaResult = Pick<TriviaQuestion, "id" | "answerIndex" | "explanation">;

const POOL: TriviaQuestion[] = [
  {
    id: "t1",
    question: "Which system call creates a new process in unix?",
    options: ["exec()", "fork()", "clone()", "spawn()"],
    answerIndex: 1,
    explanation: "fork() duplicates the calling process. exec() replaces the image.",
  },
  {
    id: "t2",
    question: "Default port for postgres?",
    options: ["3306", "5432", "6379", "27017"],
    answerIndex: 1,
    explanation: "5432. 3306=mysql, 6379=redis, 27017=mongo.",
  },
  {
    id: "t3",
    question: "In vim, `diw` does what?",
    options: [
      "delete inside word",
      "delete entire window",
      "decrement integer",
      "duplicate inside writeback",
    ],
    answerIndex: 0,
    explanation: "d = delete, i = inner text object, w = word.",
  },
  {
    id: "t4",
    question: "Which HTTP status means 'I'm a teapot'?",
    options: ["402", "418", "451", "499"],
    answerIndex: 1,
    explanation: "418 — from RFC 2324, the HTCPCP protocol joke.",
  },
  {
    id: "t5",
    question: "Rails: which method skips callbacks on save?",
    options: ["save!(validate: false)", "save(validate: false)", "update_columns", "write_attribute"],
    answerIndex: 2,
    explanation: "update_columns bypasses validations AND callbacks. save(validate: false) only skips validations.",
  },
  {
    id: "t6",
    question: "Which is NOT a Rust ownership rule?",
    options: [
      "Each value has one owner",
      "Values are dropped when the owner leaves scope",
      "Multiple mutable references are allowed if they are in different scopes",
      "You can have one mutable OR many immutable references",
    ],
    answerIndex: 2,
    explanation: "At any given time, you can have either one mutable or many immutable references — never simultaneously.",
  },
  {
    id: "t7",
    question: "Cloudflare Workers: what's the CPU limit on the free plan per request?",
    options: ["10ms", "50ms", "30 seconds (wall clock)", "10 minutes"],
    answerIndex: 0,
    explanation: "10ms of CPU time on free. Paid bumps it up; wall-clock is separate.",
  },
  {
    id: "t8",
    question: "In TypeScript, what does `satisfies` do?",
    options: [
      "Asserts a value is of a type, no inference",
      "Checks a value matches a type while preserving its narrow literal type",
      "Runtime type check",
      "Alias for `as`",
    ],
    answerIndex: 1,
    explanation: "Unlike `as` or a type annotation, `satisfies` validates without widening.",
  },
];

export function pickTrivia(seenIds: string[] = []): TriviaUI {
  const pool = POOL.filter((q) => !seenIds.includes(q.id));
  const source = pool.length > 0 ? pool : POOL;
  return source[Math.floor(Math.random() * source.length)]!;
}

export function assertTrivia({ ...props }: TriviaAnswer): TriviaResult | undefined {
  const trivia = POOL.find((q) => q.id === props.id);
  if (!trivia) return undefined;
  return {
    id: trivia.id,
    answerIndex: trivia.answerIndex,
    explanation: trivia.explanation,
  };
}
