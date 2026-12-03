import type { LessonView } from '@ab/schedule';

export interface TimeRowProps {
  lesson: LessonView;
  when: string;
  studentLines: string[];
  teacherLine: string | null;
  onEditTime?: (() => void) | undefined;
}
