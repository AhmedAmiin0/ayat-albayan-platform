import { SheetLines } from '@/students/course-actions/SheetLines';
import type { ListedStudentProps } from './ListedStudent.types';

/** Whose teacher is changed; nothing over the student's own file, which says it already. */
export function ListedStudent({ listed }: ListedStudentProps) {
  if (!listed) return null;
  const line = [listed.name, listed.code].filter(Boolean).join(' · ');
  return <SheetLines lines={[line]} />;
}
