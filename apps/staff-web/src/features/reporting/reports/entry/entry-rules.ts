import { attended } from '@ab/shared';
import type { Grade } from '@ab/catalog';

type Attendance = Parameters<typeof attended>[0] | null;

/** The grades are required once the student attended (or while attendance is still open). */
export function gradesRequired(attendance: Attendance): boolean {
  return attendance === null || attended(attendance);
}

/** A required grade left empty after the API refused the send for missing grades. */
export function isGradeMissing(required: boolean, problem: string | null, grade: Grade | null) {
  return required && problem === 'missing_grades' && !grade;
}

/** A required text left blank after the API refused the send for missing text. */
export function isTextMissing(required: boolean, problem: string | null, text: string) {
  return required && problem === 'missing_text' && !text.trim();
}
