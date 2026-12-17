import type { LessonCallButtonProps as SharedCallProps } from '@ab/client-core';

/** The shared call button contract (the web kit takes the same). */
export type LessonCallButtonProps = SharedCallProps;

export interface LessonCallButtonView {
  label: string;
  note: string | null;
  disabled: boolean;
  press: () => void;
}
