import { isOpenLesson } from '../../state-machine/state-machine';
import type { PlaceSeen } from './lesson-places.schemas';
import type { PlacedLesson } from './lesson-places.types';

const isSpecial = (lesson: PlacedLesson): boolean =>
  [lesson.trial, lesson.makeup, lesson.instant].includes(true);

const isReported = ({ students }: PlacedLesson): boolean =>
  students.some((s) => Boolean(s.report) || s.attendance !== null);

/** The button's own check; change_lesson_students decides again under its locks. */
export const mayAddStudent = (lesson: PlacedLesson, now: Date): boolean =>
  isOpenLesson(lesson.status) &&
  Date.parse(lesson.starts_at) > now.getTime() &&
  !isSpecial(lesson) &&
  !isReported(lesson);

/** The last student leaves by a cancellation. */
export const mayRemoveStudent = (lesson: PlacedLesson, now: Date): boolean =>
  lesson.students.length > 1 && mayAddStudent(lesson, now);

export const placeSeen = (lesson: PlacedLesson, lessons: number): PlaceSeen => ({
  startsAt: lesson.starts_at,
  endsAt: lesson.ends_at,
  teacherId: lesson.teacher.id,
  ruleId: lesson.rule_id,
  studentIds: lesson.students.map((s) => s.id),
  lessons,
});
