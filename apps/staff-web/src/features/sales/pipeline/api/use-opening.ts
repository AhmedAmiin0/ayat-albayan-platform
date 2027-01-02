import { useRef, useState } from 'react';

/**
 * One dialog that may open many times. Each opening has its number, so a write answered after
 * its dialog closed (and another opened) can tell it is no longer open: `isOpen(n)`.
 */
export function useOpening<T>() {
  const [open, setOpen] = useState<{ value: T; n: number } | null>(null);
  const opened = useRef(0);
  const openOn = useRef<number | null>(null);
  const show = (value: T | null) => {
    opened.current += 1;
    const next = value === null ? null : { value, n: opened.current };
    openOn.current = next?.n ?? null;
    setOpen(next);
  };
  return {
    value: open?.value ?? null,
    n: open?.n ?? 0,
    show,
    isOpen: (n: number): boolean => openOn.current === n,
  };
}
