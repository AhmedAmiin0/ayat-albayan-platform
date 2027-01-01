import { useEffect } from 'react';

/** Runs `run` once, `ms` after it is first given; another `run` starts the wait over. */
export function useRunAfter(run: () => void, ms: number): void {
  useEffect(() => {
    const timer = setTimeout(run, ms);
    return () => clearTimeout(timer);
  }, [run, ms]);
}
