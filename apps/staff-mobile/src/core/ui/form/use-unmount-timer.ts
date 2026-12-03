import { useEffect, useRef } from 'react';

/** One pending timeout: a new start replaces it, and unmounting clears it so no late call fires. */
export function useUnmountTimer() {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const clear = () => clearTimeout(timer.current);
  const start = (run: () => void, ms: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(run, ms);
  };
  return { clear, start };
}
