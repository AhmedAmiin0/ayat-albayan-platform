import { deviceNowMs } from '@ab/client-core';
import { useEffect, useState } from 'react';

/** How often a live clock on screen moves: its text shows whole minutes. */
export const LIVE_TICK_MS = 15_000;

/**
 * The UI time shown since a read arrived (TanStack's dataUpdatedAt, device ms), ticking each
 * `intervalMs`: a server read's «now» plus this is the screen's «now» (rule 22). A UI timer only;
 * 0 until the first read.
 */
export function useElapsedSince(readAtMs: number, intervalMs = LIVE_TICK_MS): number {
  const [nowMs, setNowMs] = useState(deviceNowMs);
  useEffect(() => {
    const id = setInterval(() => setNowMs(deviceNowMs()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return readAtMs > 0 ? Math.max(0, nowMs - readAtMs) : 0;
}
