import { countsOnPackage, isOpenLesson, type LessonView } from '@ab/schedule';
import type { LessonRow } from '@/modules/teaching/lessons/store/lesson-row';

/** A lesson that has not started yet and can still happen: the only ones R-SUB-02 flags. */
function upcoming(lesson: { status: LessonRow['status']; starts_at: string }, now: number): boolean {
  return isOpenLesson(lesson.status) && Date.parse(lesson.starts_at) > now;
}

/** Students on upcoming lessons: the ones UnpaidFlags needs to look at. */
export function upcomingStudentIds(rows: readonly LessonRow[], now: number): string[] {
  return rows
    .filter((r) => countsOnPackage(r.rule) && upcoming(r, now))
    .flatMap((r) => r.lesson_students.map((s) => s.student_id));
}

const NOBODY: ReadonlySet<string> = new Set();

/** The flags that hold on this lesson: none on a group course, which is paid by the seat. */
export const flaggedOn = (
  row: Pick<LessonRow, 'rule'>,
  flagged: ReadonlySet<string>,
): ReadonlySet<string> => (countsOnPackage(row.rule) ? flagged : NOBODY);

/**
 * Sets `unpaid: true` on flagged students of an upcoming lesson (R-SUB-02); others unchanged. A
 * makeup (R-SCH-10) is never marked: it consumes no package unit, so an unpaid package is no reason
 * to warn about it.
 */
export function markUnpaid(view: LessonView, flagged: ReadonlySet<string>, now: number): LessonView {
  if (flagged.size === 0 || view.makeup || !upcoming(view, now)) return view;
  if (!view.students.some((s) => flagged.has(s.id))) return view;
  return { ...view, students: view.students.map((s) => (flagged.has(s.id) ? { ...s, unpaid: true } : s)) };
}
