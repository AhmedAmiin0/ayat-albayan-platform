import { currentServerNow } from '../../../core/clock';
import type { TeacherJoinRead } from './teacher-join.types';

const SECOND_MS = 1_000;
/** The server may still say «not yet» just after the hour: its clock is behind this phone's. */
const AGAIN_MS = 5 * SECOND_MS;
/** A link may be pressed weeks ahead, and a timer longer than 24 days fires at once. */
const LONGEST_MS = 3_600 * SECOND_MS;

/**
 * When an open link screen asks again: just after its room opens, so whoever waits there is let in.
 * A read that failed waits for its reader instead.
 */
export function untilRoomOpens({ state: { data, status } }: TeacherJoinRead): number | false {
  const opensAt = data?.where === 'external' ? data.opens_at : undefined;
  if (opensAt === undefined || status === 'error') return false;
  const wait = Date.parse(opensAt) - currentServerNow().getTime() + SECOND_MS;
  return Math.min(Math.max(wait, AGAIN_MS), LONGEST_MS);
}
