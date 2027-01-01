import { useLayoutEffect, useRef } from 'react';

/** Reads what the screen shows now, for an answer that comes after its form has left it. */
export function useCurrent<T>(value: T): () => T {
  const now = useRef(value);
  useLayoutEffect(() => {
    now.current = value;
  });
  return () => now.current;
}
