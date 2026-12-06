import type { LessonView } from '@ab/schedule';

export interface ProposeFormProps {
  lesson: LessonView;
  /** The teacher's zone: the date and time are picked on their own clock. */
  tz: string;
  onBack: () => void;
  onDone: (message: string) => void;
}

/** The proposal as picked: a date and a time on the teacher's clock, and an optional note. */
export interface ProposeDraft {
  date: string;
  time: string;
  note: string;
}
