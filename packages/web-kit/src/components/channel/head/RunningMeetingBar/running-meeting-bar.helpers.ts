import type { MeetingAttempt, RunningMeetingBarProps } from './RunningMeetingBar.types';

/** The join on its way is the shown meeting's own, not a card's of another meeting. */
export const joiningShown = (p: RunningMeetingBarProps, shownId: string | undefined): boolean =>
  p.busy === true && (!p.attempt || p.attempt.meetingId === shownId);

interface OpenBar {
  meetingId: string;
  /** When its read arrived (device ms). */
  readAtMs: number;
}

const outdatedBy = (attempt: MeetingAttempt, open: OpenBar): boolean =>
  attempt.outdatedFromMs !== null && open.readAtMs >= attempt.outdatedFromMs;

/** What to say of the last refused join beside the open bar, or with none. */
export function refusalBeside(p: RunningMeetingBarProps, open: OpenBar | null): string | null {
  const { attempt, error = null } = p;
  if (!attempt || !open) return error;
  if (attempt.meetingId !== open.meetingId) return attempt.namedError;
  return outdatedBy(attempt, open) ? null : error;
}
