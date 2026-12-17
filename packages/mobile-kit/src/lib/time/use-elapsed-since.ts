import { deviceNowMs } from '@ab/client-core';
import { useTicker } from './use-ticker';

/** How often a live clock on screen moves: its text shows whole minutes. */
export const LIVE_TICK_MS = 15_000;

/**
 * The UI time shown since a read arrived (TanStack's dataUpdatedAt, device ms), ticking each
 * `intervalMs` and at once back in the foreground: a server read's «now» plus this is the
 * screen's «now» (rule 22). A UI timer only; 0 until the first read.
 */
export function useElapsedSince(readAtMs: number, intervalMs = LIVE_TICK_MS): number {
  const nowMs = useTicker(deviceNowMs, intervalMs);
  return readAtMs > 0 ? Math.max(0, nowMs - readAtMs) : 0;
}
