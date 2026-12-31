import type { MeetingBarLines, RunningMeetingBarProps as SharedProps } from '@ab/client-core';

/** The shared bar contract (the phone kit takes the same). */
export type RunningMeetingBarProps = SharedProps;

/** The bar's words, or null while there is no meeting to join. */
export interface RunningMeetingBarView {
  bar: MeetingBarLines | null;
}
