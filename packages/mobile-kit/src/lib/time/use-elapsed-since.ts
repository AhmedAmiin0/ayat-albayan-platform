import { deviceNowMs } from '@ab/client-core';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** How often a live clock on screen moves: its text shows whole minutes. */
export const LIVE_TICK_MS = 15_000;

/**
 * The UI time shown since a read arrived (TanStack's dataUpdatedAt, device ms), ticking each
 * `intervalMs` and at once back in the foreground (a background timer is paused): a server read's
 * «now» plus this is the screen's «now» (rule 22). A UI timer only; 0 until the first read.
 */
export function useElapsedSince(readAtMs: number, intervalMs = LIVE_TICK_MS): number {
  const [nowMs, setNowMs] = useState(deviceNowMs);
  useEffect(() => {
    const tick = () => setNowMs(deviceNowMs());
    const id = setInterval(tick, intervalMs);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [intervalMs]);
  return readAtMs > 0 ? Math.max(0, nowMs - readAtMs) : 0;
}
