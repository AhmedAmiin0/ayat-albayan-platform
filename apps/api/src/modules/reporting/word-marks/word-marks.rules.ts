import type { WordMarkInput } from '@ab/shared/mushaf';
import { z } from 'zod';
import { saveRefusalSchema, type SaveRefusal } from './word-marks.schemas';
import type { ReadCheck, SaveCheck } from './word-marks.types';

// docs/73 «Saving and the report»: who may save and read a lesson's marks. Pure.

/** A login with no teachers row (null) never equals the lesson's teacher id. */
const isLessonTeacher = (c: Pick<SaveCheck, 'teacherId' | 'lesson'>): boolean =>
  c.teacherId === c.lesson.teacher_id;

const isOnLesson = (c: SaveCheck): boolean => c.lesson.student_ids.includes(c.studentId);

/** Each refusal with the check that clears it, the teacher first. */
const CHECKS: readonly (readonly [SaveRefusal, (c: SaveCheck) => boolean])[] = [
  ['not_lesson_teacher', isLessonTeacher],
  ['student_not_on_lesson', isOnLesson],
];

/** The first refusal of this save, or null when the lesson's teacher saves for its student. */
export const saveRefusal = (c: SaveCheck): SaveRefusal | null =>
  CHECKS.find(([, clears]) => !clears(c))?.[0] ?? null;

const REFUSAL_STATUS = z.record(saveRefusalSchema, z.int()).readonly().decode({
  not_lesson_teacher: 403,
  student_not_on_lesson: 400,
});

export const refusalStatus = (refusal: SaveRefusal): number => REFUSAL_STATUS[refusal];

/** The report form's read: the lesson's teacher or an admin. */
export const mayReadMarks = (c: ReadCheck): boolean => c.admin || isLessonTeacher(c);

const markId = (m: WordMarkInput): string => `${m.word}|${m.kind}`;

/** One of each (word, kind), in the order first sent. */
export const dedupeMarks = (marks: readonly WordMarkInput[]): WordMarkInput[] => [
  ...new Map(marks.map((m) => [markId(m), m])).values(),
];
