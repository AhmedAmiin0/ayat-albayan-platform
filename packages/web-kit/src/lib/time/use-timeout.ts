import { useEffect } from 'react';

/** Calls `run` once `ms` after the last change of `run` or `ms`; a null `ms` or no `run` pauses. */
export function useTimeout(run: (() => void) | undefined, ms: number | null): void {
  useEffect(() => {
    if (!run || ms === null) return;
    const id = setTimeout(run, ms);
    return () => clearTimeout(id);
  }, [run, ms]);
}
