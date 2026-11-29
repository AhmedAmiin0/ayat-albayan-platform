import { classroomErrorText, opensAtOf, ApiError, t } from '@ab/web-kit';
import { errorCode } from '@/features/teaching/schedule';
import { whenText } from '@/features/teaching/meetings/scheduled/meeting-when';
import type { Clock } from '@ab/web-kit';

const R = t.meetings.internal.refusal;

interface Refusal {
  error: unknown;
  clock: Clock;
  tz: string;
}

const isBare403 = (error: unknown) => error instanceof ApiError && error.status === 403;
const joinCode = (error: unknown) => errorCode(error) ?? (isBare403(error) ? 'forbidden' : null);

function notOpenText({ error, clock, tz }: Refusal): string {
  const opens = opensAtOf(error);
  return opens ? R.notOpenAt.replace('{when}', whenText(opens, tz, clock)) : R.notOpen;
}

const BY_CODE: Partial<Record<string, (r: Refusal) => string>> = {
  join_not_open_yet: notOpenText,
  join_closed: () => R.closed,
  forbidden: () => R.forbidden,
};

/**
 * A refused meeting join (/meeting/:id, /m/:token) in a meeting's words, never a lesson's: not open
 * yet names the day and time the room opens (opens_at, from the settings' window) on the viewer's
 * clock in `tz` (useViewerTz()); closed and forbidden (also a bare 403: the guard or the join role
 * check) have their own lines; anything else the classroom's line.
 */
export function meetingJoinProblem(error: unknown, clock: Clock, tz: string): string {
  const text = BY_CODE[joinCode(error) ?? ''];
  return text ? text({ error, clock, tz }) : classroomErrorText(error);
}
