import { useEffect, useRef, type RefObject } from 'react';

function show(reason: HTMLElement): void {
  // jsdom has no scrollIntoView.
  if (typeof reason.scrollIntoView === 'function') reason.scrollIntoView({ block: 'center' });
  if (document.activeElement !== document.body) return;
  reason.tabIndex = -1;
  reason.focus({ preventScroll: true });
}

/**
 * After a save the first row with a reason comes into sight, since it may be under the save bar,
 * and takes the focus that went with the button that was pressed; whoever went on to something
 * else meanwhile is left there.
 */
export function useFirstReason(round: number): RefObject<HTMLTableElement | null> {
  const table = useRef<HTMLTableElement>(null);
  useEffect(() => {
    if (round === 0) return;
    const reason = table.current?.querySelector<HTMLElement>('[role="alert"]');
    if (reason) show(reason);
  }, [round]);
  return table;
}
