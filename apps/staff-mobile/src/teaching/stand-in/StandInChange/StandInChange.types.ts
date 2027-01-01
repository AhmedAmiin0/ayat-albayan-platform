import type { LessonView } from '@ab/schedule';

export interface StandInChangeProps {
  lesson: LessonView;
  /** Saved, with who is told. */
  onDone: (message: string) => void;
  /** The changed lesson is another row now, so the sheet of this one closes. */
  onLeave?: (() => void) | undefined;
}
