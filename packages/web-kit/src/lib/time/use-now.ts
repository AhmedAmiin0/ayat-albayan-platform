import { measuredServerNow, watchServerClock } from '@ab/client-core';
import { useEffect, useState } from 'react';

/**
 * The server's «now» (docs/57 R16), re-read every `intervalMs`, when an answer corrects the clock
 * and when the tab is shown again since background timers are throttled.
 */
export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(measuredServerNow);
  useEffect(() => {
    const tick = () => setNow(measuredServerNow());
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    const id = setInterval(tick, intervalMs);
    const unwatch = watchServerClock(tick);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      unwatch();
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [intervalMs]);
  return now;
}
