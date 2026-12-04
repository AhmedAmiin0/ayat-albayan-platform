import { useEffect, useRef, useState } from 'react';

/** How long the original stays lit after a jump to it (ms). */
export const LIT_MS = 1600;

/** The row lit after a jump: one at a time, unlit after LIT_MS. */
export function useLit() {
  const [lit, setLit] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const light = (id: string) => {
    setLit(id);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLit(null), LIT_MS);
  };
  return { lit, light };
}
