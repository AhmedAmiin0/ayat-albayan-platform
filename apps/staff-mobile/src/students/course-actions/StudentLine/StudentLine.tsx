import { SheetLines } from '@/students/course-actions/SheetLines';
import { namedWithCode } from './student-line.helpers';
import type { StudentLineProps } from './StudentLine.types';

/** Whose teacher is changed; nothing over the student's own file, which says it already. */
export function StudentLine({ listed }: StudentLineProps) {
  if (!listed) return null;
  return <SheetLines lines={[namedWithCode(listed)]} />;
}
