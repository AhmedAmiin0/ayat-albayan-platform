import { teacherLabel } from '@ab/web-kit';
import type { DayLesson, TeacherDay } from './TeacherDayBoard.types';

const byName = (a: TeacherDay<DayLesson>, b: TeacherDay<DayLesson>) =>
  teacherLabel(a.teacher).localeCompare(teacherLabel(b.teacher), 'ar');

/** The day's lessons by teacher: teachers by name, each one's lessons in the order given. */
export function byTeacher<L extends DayLesson>(lessons: readonly L[]): TeacherDay<L>[] {
  const rows = new Map<string, TeacherDay<L>>();
  for (const lesson of lessons) {
    const fresh: TeacherDay<L> = { teacher: lesson.teacher, lessons: [] };
    const row = rows.get(lesson.teacher.id) ?? fresh;
    row.lessons.push(lesson);
    rows.set(lesson.teacher.id, row);
  }
  return [...rows.values()].sort(byName);
}
