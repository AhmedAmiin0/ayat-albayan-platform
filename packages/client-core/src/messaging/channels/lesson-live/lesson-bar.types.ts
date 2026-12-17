import type { ChannelLessonWindow, ChannelRunningLesson, RunningLesson } from '@ab/shared';
import type { CallButtonState, LessonChatRef, LiveReadAt } from './lesson-live.types';

/** The running lesson banner, the same on web and phone (docs/72 Part 7 item 4). */
export interface RunningLessonBannerProps {
  lesson: RunningLesson;
  /** The read's server_now and the UI time shown since it. */
  at: LiveReadAt;
  /** The viewer's zone: the end time reads in it. */
  tz: string;
  /** Whose lesson (a list of several); absent in the lesson's own chat. */
  name?: string | undefined;
  onJoin: (lessonId: string) => void;
  /** A join on its way. */
  busy?: boolean | undefined;
}

/** The chat's call button, the same on web and phone (docs/72 Part 7 item 3). */
export interface LessonCallButtonProps {
  /** callButtonState of the chat's lesson window. */
  state: CallButtonState;
  /** The viewer's zone: the next lesson's time reads in it. */
  tz: string;
  /** Opens the lesson's room: the only call there is (no direct ringing). */
  onCall: (lessonId: string) => void;
  busy?: boolean | undefined;
}

/** The bar under a chat's header: the banner while the room is live, else the call button. */
export interface ChannelLessonBarProps {
  /** The chat: the teacher's or the family's side of one student. */
  refs: LessonChatRef;
  tz: string;
  /** Opens the lesson's room in this app (its own route, room screen or the browser). */
  onJoin: (lessonId: string) => void;
  busy?: boolean | undefined;
  /** Why the last join was refused, in words. */
  error?: string | null | undefined;
}

export interface ChannelLessonBarView {
  /** The live lesson, or null: the call button shows instead. */
  running: { lesson: RunningLesson; at: LiveReadAt } | null;
  call: CallButtonState;
}

/** The bar's two reads and the UI time shown since each arrived. */
export interface LessonBarReads {
  running: ChannelRunningLesson | undefined;
  window: ChannelLessonWindow | undefined;
  runningMs: number;
  windowMs: number;
}
