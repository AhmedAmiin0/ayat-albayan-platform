import type { ChannelLessonWindow, ChannelRunningLesson } from '@ab/shared';
import type { CallButtonState } from '../../../messaging/channels';

/**
 * The student lesson screen's last section: nothing to offer, a request to make, or one waiting
 * for the teacher's answer (withdraw offered) with the start the family asked for.
 */
export type RescheduleState =
  | { kind: 'none' }
  | { kind: 'open' }
  | { kind: 'pending'; proposedStartsAt: string };

/** The pinned banner of a chat whose lesson room is live. */
export interface RunningLessonView {
  lessonId: string;
  /** Whole minutes since the room started, on the server's clock. */
  minutes: number;
  endsAt: string;
  /** The viewer's side is in the room now: back to the lesson rather than join. */
  inside: boolean;
}

export interface RunningViewInput {
  /** The last running-lesson read (undefined while loading). */
  read: ChannelRunningLesson | undefined;
  /** Milliseconds since that read arrived (a UI timer): added to its server_now. */
  elapsedMs: number;
}

export interface ChatLessonInput {
  running: ChannelRunningLesson | undefined;
  window: ChannelLessonWindow | undefined;
  /** The screen's tick (useNow): the server's clock as this device knows it. */
  now: Date;
}

/** The running lesson's banner when one is live; the call button's state otherwise. */
export interface ChatLessonState {
  view: RunningLessonView | null;
  button: CallButtonState;
}
