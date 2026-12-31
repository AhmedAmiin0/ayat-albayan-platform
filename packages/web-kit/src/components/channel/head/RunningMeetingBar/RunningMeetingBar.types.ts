import type { MeetingBarLines, RunningMeetingBarProps as SharedProps } from '@ab/client-core';

/** Which meeting `busy` and `error` are about: a card beside the bar joins its own. */
export interface MeetingAttempt {
  meetingId: string;
  /** `error` naming its meeting, for a bar of another one. */
  namedError: string | null;
  /** A refusal for the hour alone, at this device time: a newer read of an open bar ends it. */
  outdatedFromMs: number | null;
}

/** The shared bar contract (the phone kit takes the same); no attempt: about the bar's meeting. */
export interface RunningMeetingBarProps extends SharedProps {
  attempt?: MeetingAttempt | null | undefined;
}

/** The bar's words, or null while there is no meeting to join. */
export interface RunningMeetingBarView {
  bar: MeetingBarLines | null;
  busy: boolean;
  error: string | null;
}
