import { currentServerNow } from '../../../core/clock';
import { isNoAnswer } from '../../../core/http';
import type { TeacherJoinRead } from './teacher-join.types';

const SECOND_MS = 1_000;
/** The server may still say «not yet» just after the hour: its clock is behind this phone's. */
const AGAIN_MS = 5 * SECOND_MS;
/** After a read nobody answered: a server that restarts is back within a few of these. */
const UNANSWERED_MS = 15 * SECOND_MS;
/** A link may be pressed weeks ahead, and a timer longer than 24 days fires at once. */
const LONGEST_MS = 3_600 * SECOND_MS;
/** The reads of one open link that may go unanswered before its reader is asked to try again. */
const UNANSWERED_MAX = 5;

const opensAtOf = ({ data }: TeacherJoinRead): string | undefined =>
  data?.where === 'external' ? data.opens_at : undefined;

const mayAskAgain = ({ error, errorUpdateCount }: TeacherJoinRead): boolean =>
  isNoAnswer(error) && errorUpdateCount <= UNANSWERED_MAX;

/**
 * The room was not open yet and nobody has answered since (no connection, a 5xx): the last answer
 * still stands and the link asks again by itself, so whoever waits on its screen goes on waiting.
 */
export const stillAwaited = (read: TeacherJoinRead): boolean =>
  opensAtOf(read) !== undefined && read.error !== null && mayAskAgain(read);

/**
 * When an open link screen asks again: just after its room opens, so whoever waits there is let in.
 * The api's refusal ends the wait, and so do too many reads that nobody answered.
 */
export function untilRoomOpens({ state }: { state: TeacherJoinRead }): number | false {
  const opensAt = opensAtOf(state);
  const unanswered = stillAwaited(state);
  if (opensAt === undefined || (state.error !== null && !unanswered)) return false;
  const wait = Date.parse(opensAt) - currentServerNow().getTime() + SECOND_MS;
  return Math.min(Math.max(wait, unanswered ? UNANSWERED_MS : AGAIN_MS), LONGEST_MS);
}
