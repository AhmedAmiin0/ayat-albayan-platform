import { useEffect, useRef } from 'react';

/** A form that opened by itself (a new `turn`) takes the focus, with its page back at the top. */
export function useOpenedForm(turn: number) {
  const top = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (turn === 0) return;
    top.current?.scrollIntoView?.({ block: 'start' });
    heading.current?.focus({ preventScroll: true });
  }, [turn]);
  return { top, heading };
}
