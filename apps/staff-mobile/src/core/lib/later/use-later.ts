import { useEffect, useRef } from 'react';

/** Runs a step `ms` later; a screen left within the wait runs nothing (no write from a gone view). */
export function useLater(ms: number) {
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (pending.current) clearTimeout(pending.current);
    },
    [],
  );
  return (step: () => void) => {
    if (pending.current) clearTimeout(pending.current);
    pending.current = setTimeout(step, ms);
  };
}
