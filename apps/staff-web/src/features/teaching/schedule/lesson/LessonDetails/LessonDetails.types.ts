import type { LessonView } from '@ab/schedule';

export interface LessonDetailsProps {
  lesson: LessonView;
  onEditTime?: (() => void) | undefined;
}
