import type { CourseCardLesson } from '@ab/shared';

export interface CardLessonsProps {
  studentId: string;
  lessons: readonly CourseCardLesson[];
  /** After a write from a lesson's drawer: what it did. */
  onDone: (message: string) => void;
}
