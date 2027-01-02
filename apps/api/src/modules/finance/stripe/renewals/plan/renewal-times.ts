import { hhmmIn, localDateIn, wallInstant } from '@ab/time';

/** When a renewal message may leave, in the family's zone; none is left in the queue at `ends`. */
const DAY = { opens: '09:00', closes: '20:30', ends: '21:00' } as const;

const HOUR_MS = 3_600_000;
/** The last outcome is often corrected at once, so the message waits. */
const FIRST_WAIT_HOURS = 2;
/** An answer within this time reads as a conversation, whatever the hour. */
const PROMPT_MS = HOUR_MS;

/** True once `hours` have passed since the instant `from`. */
export const passed = (from: string, hours: number, now: Date): boolean =>
  now.getTime() - Date.parse(from) >= hours * HOUR_MS;

export function isDaytime(tz: string, now: Date): boolean {
  const clock = hhmmIn(now, tz);
  return clock >= DAY.opens && clock < DAY.closes;
}

/** The instant today's sending hours end in this zone, when what is still queued expires. */
export const dayEnd = (tz: string, now: Date): string =>
  wallInstant(localDateIn(now, tz), DAY.ends, tz).toISOString();

export const waited = (foundAt: string, now: Date): boolean =>
  passed(foundAt, FIRST_WAIT_HOURS, now);

/** `at`: the family's own message. */
export const mayReply = (at: string, tz: string, now: Date): boolean =>
  now.getTime() - Date.parse(at) <= PROMPT_MS || isDaytime(tz, now);
