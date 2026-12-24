import type { SalesScheduleLesson } from '@ab/shared';
import { teacherName } from '@ab/schedule';
import { locale, t } from '@ab/mobile-kit';

/** The empty day names the teacher filter when one is picked. */
export const emptyDayTitle = (teacherId: string): string =>
  teacherId ? t.sales.academySchedule.emptyTeacher : t.sales.academySchedule.empty;

export const salesTeacher = (lesson: SalesScheduleLesson): string =>
  teacherName(lesson.teacher, locale);
