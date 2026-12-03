import type { LessonView } from '@ab/schedule';

export interface ProposeFormProps {
  lesson: LessonView;
  /** The teacher's zone: the date and time are picked on their own clock. */
  tz: string;
  onBack: () => void;
  onDone: (message: string) => void;
  /** Inside a Dialog (phones): the dialog carries the title and the frame. */
  bare?: boolean;
}

export interface ProposeInput {
  date: string;
  time: string;
  note: string;
  tz: string;
}
