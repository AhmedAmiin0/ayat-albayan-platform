import { useEffect, useRef, type RefObject } from 'react';

/** After a save the first row with a reason comes into sight; it may be under the save bar. */
export function useFirstReason(round: number): RefObject<HTMLTableElement | null> {
  const table = useRef<HTMLTableElement>(null);
  useEffect(() => {
    if (round === 0) return;
    const reason = table.current?.querySelector('[role="alert"]');
    // jsdom has no scrollIntoView.
    if (typeof reason?.scrollIntoView === 'function') reason.scrollIntoView({ block: 'center' });
  }, [round]);
  return table;
}
