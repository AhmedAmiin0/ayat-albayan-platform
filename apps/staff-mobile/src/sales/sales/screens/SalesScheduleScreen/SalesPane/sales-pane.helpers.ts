import type { SalesScheduleLesson } from '@ab/shared';
import { teacherName } from '@ab/schedule';
import { locale, t } from '@ab/mobile-kit';
import { calendarProps } from '@/calendar';
import type { SalesPaneProps } from './SalesPane.types';

/** The empty day names the teacher filter when one is picked. */
export const emptyDayTitle = (teacherId: string): string =>
  teacherId ? t.sales.academySchedule.emptyTeacher : t.sales.academySchedule.empty;

const salesTeacher = (lesson: SalesScheduleLesson): string => teacherName(lesson.teacher, locale);

/** The week's and month's calendar from the range read; a block opens her lesson sheet. */
export const salesCalendar = (s: SalesPaneProps['s']) =>
  calendarProps(s, { read: s.range, lessons: s.range.data?.lessons ?? [], teacher: salesTeacher });
