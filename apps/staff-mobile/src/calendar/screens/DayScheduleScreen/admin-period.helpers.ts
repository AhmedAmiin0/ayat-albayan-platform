import type { LessonStatus } from '@ab/catalog';
import type { DayStyle } from '@ab/client-core';
import type {
  LessonView,
  MonthLesson,
  MonthTeacher,
  ScheduleMonth,
  ScheduleOverview,
  SchedulePeriod,
} from '@ab/schedule';
import { teacherName } from '@ab/schedule';
import { localDateIn } from '@ab/time';
import { locale } from '@ab/mobile-kit';
import { matches, type TeacherFilter } from '@/calendar/overview/overview';

export type AdminPane = 'detailed' | 'compact' | 'week' | 'month';

/** The day as its remembered style; the week and the month as calendars. */
export const paneOf = (period: SchedulePeriod, dayStyle: DayStyle): AdminPane =>
  period === 'day' ? dayStyle : period;

/** A moved-away lesson is the old place of a lesson the grid already shows at its new time. */
const shown = (status: LessonStatus) => status !== 'rescheduled';

const shownIds = (teachers: readonly MonthTeacher[], filter: TeacherFilter) =>
  new Set(teachers.filter((tc) => matches(tc, filter)).map((tc) => tc.id));

/** The week's lessons of the teachers the filters keep. */
export function weekLessonsOf(
  o: ScheduleOverview | undefined,
  filter: TeacherFilter,
): LessonView[] {
  if (!o) return [];
  const ids = shownIds(o.teachers, filter);
  return o.lessons.filter((l) => ids.has(l.teacher.id) && shown(l.status));
}

/** Their working windows, which widen the week's hours. */
export function weekWindowsOf(o: ScheduleOverview | undefined, filter: TeacherFilter) {
  return (o?.teachers ?? []).filter((tc) => matches(tc, filter)).flatMap((tc) => tc.windows);
}

/** The month's lessons of the teachers the filters keep. */
export function monthLessonsOf(o: ScheduleMonth | undefined, filter: TeacherFilter): MonthLesson[] {
  if (!o) return [];
  const ids = shownIds(o.teachers, filter);
  return o.lessons.filter((l) => ids.has(l.teacher_id) && shown(l.status));
}

/** The filter sheet's teachers, by name in the UI language. */
export const teacherOptions = (teachers: readonly MonthTeacher[]) =>
  teachers
    .map((tc) => ({ id: tc.id, name: teacherName(tc, locale) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));

/** A month lesson's teacher name; the names are built once, not per lesson line. */
export function monthTeacherName(teachers: readonly MonthTeacher[]) {
  const names = new Map(teachers.map((tc) => [tc.id, teacherName(tc, locale)]));
  return (lesson: { teacher_id: string }): string => names.get(lesson.teacher_id) ?? '';
}

/** The compact day: the filtered teachers' lessons on the viewer's day `date`. */
export const compactDayOf = (
  o: ScheduleOverview | undefined,
  at: { date: string; tz: string; filter: TeacherFilter },
): LessonView[] | undefined =>
  o &&
  weekLessonsOf(o, at.filter).filter((l) => localDateIn(new Date(l.starts_at), at.tz) === at.date);
