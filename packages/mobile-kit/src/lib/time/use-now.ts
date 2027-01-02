import { measuredServerNow, watchServerClock } from '@ab/client-core';
import { useTicker } from './use-ticker';

const MINUTE = 60_000;

/**
 * The server's «now» (docs/57 R16), refreshed every `everyMs` (a minute by default; the family
 * app's live countdown ticks every second) and at once when the app comes back to the foreground
 * (a background timer is paused, so a screen left open overnight would show yesterday until the
 * next tick) and when an answer corrects the clock. The timer and both listeners are removed on
 * unmount.
 */
export function useNow(everyMs = MINUTE): Date {
  return useTicker(measuredServerNow, everyMs, watchServerClock);
}
