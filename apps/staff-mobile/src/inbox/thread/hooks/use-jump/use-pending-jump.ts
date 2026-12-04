import { useEffect, useEffectEvent, useReducer, useRef } from 'react';

/** The original found on an older page: gone to once that page renders (a render is forced). */
export function usePendingJump(
  rows: readonly { id: string }[],
  go: (index: number, id: string) => void,
) {
  const pending = useRef<string | null>(null);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const reach = useEffectEvent(() => {
    const id = pending.current;
    const index = id ? rows.findIndex((r) => r.id === id) : -1;
    if (!id || index < 0) return;
    pending.current = null;
    go(index, id);
  });
  useEffect(() => reach(), [rows]);
  const wait = (id: string) => {
    pending.current = id;
    rerender();
  };
  const clear = () => {
    pending.current = null;
  };
  return { wait, clear };
}
