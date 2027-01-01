import type { LessonView, OverviewTeacher, ScheduleMonth } from '@ab/schedule';
import type { ScheduleSearch } from '@/features/teaching/schedule/filters/search';
import { filterLessons } from '@/features/teaching/schedule/lesson/lessons';
import { filterTeachers } from '@/features/teaching/schedule/overview';

type FilterTeacher = Pick<OverviewTeacher, 'id' | 'gender' | 'programs'>;
type FilterLesson = Pick<LessonView, 'status'> & { teacher: { id: string } };

/** The filters (R-SCH-01) on one answer: the teachers kept and their lessons shown. */
export function shownOf<T extends FilterTeacher, L extends FilterLesson>(
  data: { teachers: readonly T[]; lessons: readonly L[] } | undefined,
  search: ScheduleSearch,
) {
  const all = data?.teachers ?? [];
  const ids = search.teachers;
  const teachers = filterTeachers(all, { program: search.program, gender: search.gender, ids });
  const teacherIds = new Set(teachers.map((x) => x.id));
  const filter = { status: search.status, showClosed: search.closed, teacherIds };
  return { all, teachers, shown: filterLessons(data?.lessons ?? [], filter) };
}

/** The month's lessons with their teacher's names, for the filters and the lines. */
export function withTeachers(month: ScheduleMonth) {
  const byId = new Map(month.teachers.map((x) => [x.id, x]));
  const lessons = month.lessons.flatMap((l) => {
    const teacher = byId.get(l.teacher_id);
    return teacher ? [{ ...l, teacher }] : [];
  });
  return { teachers: month.teachers, lessons };
}
