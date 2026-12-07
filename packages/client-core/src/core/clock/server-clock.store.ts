import { createStore } from 'zustand/vanilla';
import { deviceNowMs } from './device-clock.timer';
import type { ServerClockState } from './server-clock.types';
import { offsetFrom } from './server-offset';

// The Date header rounds to whole seconds and each answer has its own trip time: only a real
// skew moves the offset, or every answer would shift «now» and re-key the reads built on it.
const SKEW_MS = 60_000;

export const serverClock = createStore<ServerClockState>(() => ({ offsetMs: 0 }));

/** Takes the server time an answer carried, read at `receivedAtMs` on this device. */
export function learnServerTime(dateHeader: string | null, receivedAtMs: number): void {
  const current = serverClock.getState().offsetMs;
  const next = offsetFrom(dateHeader, receivedAtMs) ?? current;
  if (Math.abs(next - current) < SKEW_MS) return;
  serverClock.setState({ offsetMs: next });
}

/** The server's time at the device time `localMs` (docs/57 R16). */
export function serverNow(localMs: number): Date {
  return new Date(localMs + serverClock.getState().offsetMs);
}

/** The server's time now, read when a handler or a mutation runs rather than at render. */
export function currentServerNow(): Date {
  return serverNow(deviceNowMs());
}
