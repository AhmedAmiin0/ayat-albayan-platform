import type { CallButtonState } from '@ab/client-core';

export interface LessonCallButtonProps {
  /** callButtonState of the chat's lesson window. */
  state: CallButtonState;
  /** The viewer's zone: the next lesson's time reads in it. */
  tz: string;
  /** Opens the lesson's room: the only call there is (no direct ringing). */
  onCall: (lessonId: string) => void;
  busy?: boolean | undefined;
}

export interface LessonCallButtonView {
  label: string;
  note: string | null;
  noteId: string;
  disabled: boolean;
  press: () => void;
}
