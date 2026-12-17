import type { LessonCallButtonProps as SharedCallProps } from '@ab/client-core';

/** The shared call button contract (the phone kit takes the same). */
export type LessonCallButtonProps = SharedCallProps;

export interface LessonCallButtonView {
  label: string;
  note: string | null;
  noteId: string;
  disabled: boolean;
  press: () => void;
}
