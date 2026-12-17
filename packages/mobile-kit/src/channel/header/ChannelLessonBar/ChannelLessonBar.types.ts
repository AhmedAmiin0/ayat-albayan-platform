import type { CallButtonState, LessonChatRef, LiveReadAt } from '@ab/client-core';
import type { RunningLesson } from '@ab/shared';

export interface ChannelLessonBarProps {
  /** The chat: the teacher's or the family's side of one student. */
  refs: LessonChatRef;
  tz: string;
  /** Opens the lesson's room in this app (its room screen, or the browser). */
  onJoin: (lessonId: string) => void;
  /** A join on its way. */
  busy?: boolean | undefined;
  /** Why the last join was refused, in words. */
  error?: string | null | undefined;
}

export interface ChannelLessonBarView {
  /** The live lesson, or null: the call button shows instead. */
  running: { lesson: RunningLesson; at: LiveReadAt } | null;
  call: CallButtonState;
}
