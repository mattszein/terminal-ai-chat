import { useState, useRef } from 'react';

interface Props {
  onSubmit?: (value: string) => void;
  disabled?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export default function TerminalInput({ onSubmit, disabled, inputRef: externalRef }: Props) {
  const [text, setText] = useState('');
  const [caretPos, setCaretPos] = useState(0);
  const internalRef = useRef<HTMLInputElement | null>(null);
  const inputRef = externalRef ?? internalRef;

  const handleContainerClick = () => {
    if (!disabled) inputRef.current?.focus();
  };

  const updateCaret = (e: React.SyntheticEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;
    setCaretPos(target.selectionStart || 0);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
    updateCaret(e);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && text.trim()) {
      onSubmit?.(text);
      setText("");
      setCaretPos(0);
    }
  };

  return (
    <div
      onClick={handleContainerClick}
      className="flex items-center font-mono cursor-text overflow-hidden"
    >
      <span className="text-green-600 select-none mr-2">~</span>
      <span className="text-blue-400 select-none mr-2">{'>'}</span>

      <div className="relative flex-1 flex items-center">
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={handleChange}
          onClick={updateCaret}
          onKeyUp={updateCaret}
          onKeyDown={handleKeyDown}
          onFocus={updateCaret}
          disabled={disabled}
          className="w-full bg-transparent caret-transparent outline-none border-none z-10 disabled:opacity-50"
          autoComplete="off"
          spellCheck="false"
          autoFocus
        />

        {!disabled && (
          <span
            className="absolute top-1/2 -translate-y-1/2 w-2.5 h-5 bg-green-500 animate-blink pointer-events-none z-0"
            style={{ left: `${caretPos}ch` }}
          />
        )}
      </div>
    </div>
  );
}
