import type { LessonView } from '@ab/schedule';

export interface StandInChangeProps {
  lesson: LessonView;
  /** Saved, with who is told: the lesson is another row now, so whoever shows this one closes. */
  onDone: (message: string) => void;
}
