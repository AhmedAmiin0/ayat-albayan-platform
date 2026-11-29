import { useLayoutEffect, useRef, type RefObject } from 'react';

/** The box's ref: it grows with its text up to `maxPx`, also where `field-sizing` is missing. */
export function useAutoGrow(text: string, maxPx: number): RefObject<HTMLTextAreaElement | null> {
  const area = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, maxPx)}px`;
  }, [text, maxPx]);
  return area;
}
