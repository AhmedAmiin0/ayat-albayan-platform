import type { LessonView } from '@ab/schedule';

export interface StandInChangeProps {
  lesson: LessonView;
  /** Toast after the change; the drawer closes itself. */
  onDone: (message: string) => void;
}
