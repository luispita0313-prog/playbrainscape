import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { getLeapSuggestions, normalizeLeapAnswer } from "../lib/leapNormalize";
import { getLeapAnswerMatch } from "../lib/leapScoring";

interface LeapAnswerInputProps {
  roundIndex: number;
  prompt: string;
  candidates: string[];
  disabled?: boolean;
  onSubmitAnswer: (raw: string, normalized: string) => void;
  onInputChange?: () => void;
}

export default function LeapAnswerInput({
  roundIndex,
  prompt,
  candidates,
  disabled = false,
  onSubmitAnswer,
  onInputChange,
}: LeapAnswerInputProps) {
  const [value, setValue] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = `leap-input-${roundIndex}`;
  const suggestionsId = `leap-suggestions-${roundIndex}`;
  const suggestions = useMemo(() => getLeapSuggestions(value, candidates, 4), [value, candidates]);
  const activeSuggestionIndex = suggestions.length ? Math.min(activeIndex, suggestions.length - 1) : 0;
  const answerMatch = useMemo(
    () => value.trim() ? getLeapAnswerMatch(roundIndex, value) : null,
    [roundIndex, value]
  );
  const normalizedPreview = answerMatch?.normalizedAnswer ?? normalizeLeapAnswer(value);

  function submit(rawValue: string) {
    const trimmed = rawValue.trim();
    if (!trimmed || disabled) return;
    const normalized = getLeapAnswerMatch(roundIndex, trimmed).normalizedAnswer;
    if (!normalized) return;
    onSubmitAnswer(trimmed, normalized);
    setValue("");
    setActiveIndex(0);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (suggestions.length > 0 && event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % suggestions.length);
      return;
    }
    if (suggestions.length > 0 && event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + suggestions.length) % suggestions.length);
      return;
    }
    if (suggestions.length > 0 && event.key === "Tab") {
      event.preventDefault();
      setValue(suggestions[activeSuggestionIndex].label);
      onInputChange?.();
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      submit(value);
    }
  }

  return (
    <div className="leap-answer-input">
      <label htmlFor={inputId} className="leap-answer-label">{prompt}</label>
      <div className="answer-row">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          value={value}
          disabled={disabled}
          onChange={(event) => {
            setValue(event.target.value);
            setActiveIndex(0);
            onInputChange?.();
          }}
          onKeyDown={handleKeyDown}
          placeholder="Type your answer (e.g., African wild dog)..."
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={suggestions.length > 0}
          aria-controls={suggestions.length ? suggestionsId : undefined}
          aria-activedescendant={suggestions.length ? `${suggestionsId}-${activeSuggestionIndex}` : undefined}
          aria-describedby={value.trim() ? `leap-normalized-${roundIndex}` : undefined}
        />
        <button
          type="button"
          className="leap-answer-submit"
          disabled={disabled || !value.trim() || !normalizedPreview}
          onClick={() => submit(value)}
        >
          Lock In
        </button>
      </div>

      {value.trim().length > 0 && (
        <div id={`leap-normalized-${roundIndex}`} className="leap-normalized-preview" aria-live="polite">
          <span>
            Pooled as: <strong>{normalizedPreview || "—"}</strong>
          </span>
          {suggestions.length > 0 && <span>Use arrows to browse · Tab to complete</span>}
        </div>
      )}

      {suggestions.length > 0 && (
        <div id={suggestionsId} className="leap-suggestion-list" role="listbox" aria-label="Answer suggestions">
          {suggestions.map((suggestion, index) => (
            <button
              id={`${suggestionsId}-${index}`}
              key={suggestion.canonical}
              type="button"
              role="option"
              aria-selected={index === activeSuggestionIndex}
              disabled={disabled}
              onClick={() => {
                setValue(suggestion.label);
                setActiveIndex(index);
                onInputChange?.();
                inputRef.current?.focus();
              }}
              className={`leap-suggestion${index === activeSuggestionIndex ? " is-active" : ""}`}
            >
              {suggestion.label}
              {suggestion.matchedAlias ? ` (≈ ${suggestion.matchedAlias})` : ""}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
