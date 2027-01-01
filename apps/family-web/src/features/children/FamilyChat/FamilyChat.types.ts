import type { PortalStudent } from '@ab/shared';

export interface Props {
  student: PortalStudent;
}

/** A meeting pressed on its card or on the bar, whose own start is not told. */
export interface MeetingJoin {
  meetingId: string;
  startsAt: string | null;
}

/** The last meeting pressed and how it went. */
export interface MeetingAttemptState {
  join: MeetingJoin | undefined;
  error: Error | null;
  refusedAtMs: number;
}

/** What the lesson bar opens; the last refusal of each, or null. */
export interface ChatFailures {
  lesson: Error | null;
  resource: Error | null;
}
