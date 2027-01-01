import type { MeetingBarLines, RunningMeetingBarProps as SharedProps } from '@ab/client-core';

/** The shared bar contract (the web kit takes the same). */
export type RunningMeetingBarProps = SharedProps;

/** The bar's words, or null while there is no meeting to join or a room is open on this phone. */
export interface RunningMeetingBarView {
  bar: MeetingBarLines | null;
}
