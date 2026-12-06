import { currentServerNow } from '@ab/client-core';
import { useEffect, useState } from 'react';

/**
 * The server's «now» (docs/57 R16), re-read every `intervalMs` and when the tab is shown again
 * since background timers are throttled.
 */
export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(currentServerNow);
  useEffect(() => {
    const tick = () => setNow(currentServerNow());
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    const id = setInterval(tick, intervalMs);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [intervalMs]);
  return now;
}
