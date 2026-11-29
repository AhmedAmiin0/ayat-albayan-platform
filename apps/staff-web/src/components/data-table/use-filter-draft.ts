import { useEffect, useRef, useState } from 'react';

export const FILTER_DEBOUNCE_MS = 300;

/** The typed draft of a text filter: debounced, never replaced by its own echo. */
export function useFilterDraft(value: string, onChange: (value: string) => void) {
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  const [sent, setSent] = useState(value);
  if (seen !== value) {
    setSeen(value);
    if (value !== sent) {
      setSent(value);
      setDraft(value);
    }
  }
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const send = (next: string) => {
    clearTimeout(timer.current);
    timer.current = undefined;
    setSent(next.trim());
    onChange(next.trim());
  };
  const change = (next: string) => {
    setDraft(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => send(next), FILTER_DEBOUNCE_MS);
  };
  const flush = () => {
    if (timer.current !== undefined) send(draft);
  };
  const apply = () => {
    if (draft.trim() !== sent) send(draft);
  };
  return { draft, change, flush, apply };
}
