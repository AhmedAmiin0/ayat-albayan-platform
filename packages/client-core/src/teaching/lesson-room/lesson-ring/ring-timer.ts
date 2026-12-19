import type { RingState } from '@ab/shared';
import type { RingTimes } from './lesson-ring.types';

// Server instants only: «now» is the answer's server_now, never the device clock.

const at = (instant: string): number => Date.parse(instant);

export const msLeft = (times: RingTimes): number =>
  Math.max(0, at(times.expires_at) - at(times.server_now));

const ringingUntil = (state: RingState): string[] =>
  state.callees.flatMap((c) => (c.last?.status === 'ringing' ? [c.last.expires_at] : []));

/** Ms from server_now to the next window edge or ring expiry; null when none is ahead. */
export function nextEdgeMs(state: RingState): number | null {
  const now = at(state.server_now);
  const ahead = [state.starts_at, ...ringingUntil(state), state.ends_at]
    .map(at)
    .filter((edge) => edge > now);
  return ahead.length === 0 ? null : Math.min(...ahead) - now;
}
