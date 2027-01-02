import type { LessonView } from '@ab/schedule';

export interface StudentPlaceModeProps {
  /** The drawer's open form. */
  mode: string;
  lesson: LessonView;
  onBack: () => void;
  onDone: (message: string) => void;
}
