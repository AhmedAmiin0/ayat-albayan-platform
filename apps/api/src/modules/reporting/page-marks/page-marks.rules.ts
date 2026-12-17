import type { PageMarkInput } from '@ab/shared';
import { z } from 'zod';
import { pageSaveRefusalSchema, type PageSaveRefusal } from './page-marks.schemas';
import type { PageReadCheck, PageSaveCheck } from './page-marks.types';

// docs/74 «Report»: who may save and read a lesson's book marks. Pure.

/** A login with no teachers row (null) never equals the lesson's teacher id. */
const teachesLesson = (c: Pick<PageSaveCheck, 'teacherId' | 'lesson'>): boolean =>
  c.teacherId === c.lesson.teacher_id;

const studentOnLesson = (c: PageSaveCheck): boolean => c.lesson.student_ids.includes(c.studentId);

/** Each refusal with the check that clears it; the teacher first, so others learn nothing. */
const PAGE_CHECKS: readonly (readonly [PageSaveRefusal, (c: PageSaveCheck) => boolean])[] = [
  ['not_lesson_teacher', teachesLesson],
  ['student_not_on_lesson', studentOnLesson],
];

export const saveRefusal = (c: PageSaveCheck): PageSaveRefusal | null =>
  PAGE_CHECKS.find(([, clears]) => !clears(c))?.[0] ?? null;

/** A batch marking any book the lesson's teacher may not open (may_open_book) is refused whole. */
export const bookRefusal = (
  marked: readonly string[],
  open: readonly string[],
): PageSaveRefusal | null => (marked.every((b) => open.includes(b)) ? null : 'book_not_open');

const PAGE_REFUSAL_STATUS = z.record(pageSaveRefusalSchema, z.int()).readonly().decode({
  not_lesson_teacher: 403,
  student_not_on_lesson: 400,
  book_not_open: 400,
});

export const refusalStatus = (refusal: PageSaveRefusal): number => PAGE_REFUSAL_STATUS[refusal];

/** The report form's read: the lesson's teacher or an admin. */
export const mayReadPageMarks = (c: PageReadCheck): boolean => c.admin || teachesLesson(c);

/** Each marked book once, in first-seen order. */
export const booksOf = (marks: readonly PageMarkInput[]): string[] => [
  ...new Set(marks.map((m) => m.book_id)),
];

/** The first of each mark id (the room's uuid), in the order sent. */
export const dedupePageMarks = (marks: readonly PageMarkInput[]): PageMarkInput[] =>
  marks.filter((m, i) => marks.findIndex((o) => o.id === m.id) === i);
