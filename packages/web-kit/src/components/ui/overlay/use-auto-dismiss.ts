import { useEffect } from 'react';

/** Calls `onDismiss` after `duration` ms, restarting while `paused` (a hovered toast) clears. */
export function useAutoDismiss(
  onDismiss: (() => void) | undefined,
  paused: boolean,
  duration: number,
): void {
  useEffect(() => {
    if (!onDismiss || paused) return;
    const id = setTimeout(onDismiss, duration);
    return () => clearTimeout(id);
  }, [onDismiss, paused, duration]);
}
