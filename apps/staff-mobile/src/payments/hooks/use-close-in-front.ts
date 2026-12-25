import { useEffect, useEffectEvent } from 'react';
import { useScreenFocused } from '@ab/mobile-kit';

/**
 * Closes a finished screen while it is the one in front. Back acts on the screen in front, so one
 * that finishes behind another waits until the person is on it again.
 */
export function useCloseInFront(finished: boolean, onClose: () => void): void {
  const focused = useScreenFocused();
  const close = useEffectEvent(onClose);
  useEffect(() => {
    if (finished && focused) close();
  }, [finished, focused]);
}
