import type { LessonView } from '@ab/schedule';
import type { CoverRow, CoverTeacher } from '@ab/shared';
import { type AskedLesson, programsOf } from '@/modules/teaching/lessons/reschedule/stand-in/asked';

interface Shown {
  view: LessonView;
  proposed: CoverTeacher | null;
  now: Date;
}

/** From its very start a lesson can only be cancelled or stay as usual (docs/83 §5.8). */
export const hasStarted = ({ starts_at }: AskedLesson, now: Date): boolean => starts_at <= now;

export const coverRow = (lesson: AskedLesson, { view, proposed, now }: Shown): CoverRow => ({
  students: lesson.students.map(({ id, name, gender, guardian_id }) => ({
    ...{ id, name, gender, guardian_id },
  })),
  group: null,
  programs: programsOf(lesson),
  lesson: view,
  teacher_has_login: lesson.teacher_has_login,
  asked_time: lesson.asked_time === null ? null : new Date(lesson.asked_time).toISOString(),
  started: hasStarted(lesson, now),
  days: null,
  way: 'lesson',
  proposed,
});
