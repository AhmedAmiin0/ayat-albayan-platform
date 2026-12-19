import type { LessonStudentView } from '@ab/schedule';

export interface StaffRingsProps {
  /** The lesson's join window is open: outside it, nothing is read or shown. */
  open: boolean;
  lessonId: string;
  students: readonly Pick<LessonStudentView, 'id' | 'name'>[];
}
