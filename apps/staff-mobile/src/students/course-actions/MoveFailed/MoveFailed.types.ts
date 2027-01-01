import type { Listed } from '@/students/course-actions/ListedStudent';

export interface MoveFailedProps {
  error: Error;
  /** Absent where the page is the student's file. */
  listed: Listed | undefined;
}
