import { type RefObject, useEffect, useRef } from 'react';

const inDialog = (target: Element) =>
  target.closest('[role="dialog"], [role="alertdialog"]') !== null;

function pressedAway(home: HTMLElement | null | undefined, target: EventTarget | null): boolean {
  if (!(target instanceof Element) || !home) return false;
  return !home.contains(target) && !inDialog(target);
}

/** Presses in the composer or in a portalled management dialog do not close it. */
export function useOutsideClose(ref: RefObject<HTMLElement | null>, onClose: () => void): void {
  const latest = useRef(onClose);
  useEffect(() => {
    latest.current = onClose;
  });
  useEffect(() => {
    const away = (e: PointerEvent) => {
      const home = ref.current?.closest('form') ?? ref.current;
      if (pressedAway(home, e.target)) latest.current();
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [ref]);
}
