export type LineKind =
  | "system"
  | "prompt"
  | "output"
  | "error"
  | "ascii";

export interface LineData {
  id: number;
  kind: LineKind;
  text: string;
  streaming?: boolean;
}

export function lineClass(kind: LineKind): string {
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

export function Line(line: LineData) {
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
