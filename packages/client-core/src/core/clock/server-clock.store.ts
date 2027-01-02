import { createStore } from 'zustand/vanilla';
import { deviceNowMs } from './device-clock.timer';
import type { ServerClockState } from './server-clock.types';
import { offsetFrom } from './server-offset';

// The Date header rounds to whole seconds and each answer has its own trip time: only a real
// skew moves the offset, or every answer would shift «now» and re-key the reads built on it.
const SKEW_MS = 60_000;
// Each answer measures the server's time a little late, never early: the quickest one is the best.
// One further back than a slow trip means the device's own clock was set anew.
const SLOW_TRIP_MS = 5_000;

export const serverClock = createStore<ServerClockState>(() => ({ offsetMs: 0, slipMs: null }));

const isSlowTrip = (slip: number, gap: number): boolean => gap < slip && slip - gap <= SLOW_TRIP_MS;

const slipAfter = (slip: number | null, gap: number): number =>
  slip !== null && isSlowTrip(slip, gap) ? slip : gap;

const measuredOffset = ({ offsetMs, slipMs }: ServerClockState): number => offsetMs + (slipMs ?? 0);

/** Takes the server time an answer carried, read at `receivedAtMs` on this device. */
export function learnServerTime(dateHeader: string | null, receivedAtMs: number): void {
  const { offsetMs, slipMs } = serverClock.getState();
  const next = offsetFrom(dateHeader, receivedAtMs);
  if (next === null) return;
  const gap = next - offsetMs;
  const skewed = Math.abs(gap) >= SKEW_MS;
  serverClock.setState(skewed ? { offsetMs: next, slipMs: 0 } : { slipMs: slipAfter(slipMs, gap) });
}

/** The server's time at the device time `localMs` (docs/57 R16). */
export function serverNow(localMs: number): Date {
  return new Date(localMs + serverClock.getState().offsetMs);
}

/** The server's time now, read when a handler or a mutation runs rather than at render. */
export function currentServerNow(): Date {
  return serverNow(deviceNowMs());
}

/**
 * currentServerNow to the second, never ahead of the server once an answer came: for a screen that
 * ticks, where a minute too early would offer a door the server still keeps shut.
 */
export function measuredServerNow(): Date {
  return new Date(deviceNowMs() + measuredOffset(serverClock.getState()));
}

/** Calls `listener` when an answer corrected measuredServerNow; returns how to stop. */
export function watchServerClock(listener: () => void): () => void {
  return serverClock.subscribe((state, before) => {
    if (measuredOffset(state) !== measuredOffset(before)) listener();
  });
}
