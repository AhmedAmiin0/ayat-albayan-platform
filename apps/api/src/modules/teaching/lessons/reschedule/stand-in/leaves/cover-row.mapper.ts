import type { LessonView } from '@ab/schedule';
import type { CoverRow, CoverTeacher } from '@ab/shared';
import { type AskedLesson, programsOf } from '@/modules/teaching/lessons/reschedule/stand-in/asked';

interface Shown {
  view: LessonView;
  proposed: CoverTeacher | null;
}

export const coverRow = (lesson: AskedLesson, { view, proposed }: Shown): CoverRow => ({
  students: lesson.students.map(({ id, name, gender }) => ({ id, name, gender })),
  group: null,
  programs: programsOf(lesson),
  lesson: view,
  asked_time: lesson.asked_time === null ? null : new Date(lesson.asked_time).toISOString(),
  started: false,
  days: null,
  way: 'lesson',
  proposed,
});
