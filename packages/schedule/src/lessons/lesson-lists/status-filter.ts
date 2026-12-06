import { lessonStatusSchema, type LessonStatus } from '@ab/catalog';
import { z } from 'zod';
import { scheduleStatusSchema, type ScheduleStatus } from './status-filter.schemas';

/** Held, absent and moved lessons belong to no tab but all. */
const TAB_OF = z
  .record(lessonStatusSchema, scheduleStatusSchema.exclude(['all']).nullable())
  .readonly()
  .decode({
    scheduled: 'scheduled',
    confirmed: 'confirmed',
    completed: null,
    late: null,
    excused: null,
    no_show: null,
    cancelled_by_teacher: 'cancelled',
    cancelled_by_admin: 'cancelled',
    rescheduled: null,
  });

const inTab = (status: LessonStatus, tab: ScheduleStatus): boolean =>
  tab === 'all' || TAB_OF[status] === tab;

/** The day's lessons under one tab, in the order given. */
export function byScheduleStatus<L extends { status: LessonStatus }>(
  lessons: readonly L[],
  tab: ScheduleStatus,
): L[] {
  return lessons.filter((l) => inTab(l.status, tab));
}

/** Every tab's count, from the whole day. */
export function scheduleStatusCounts(
  lessons: readonly { status: LessonStatus }[],
): Record<ScheduleStatus, number> {
  const count = (tab: ScheduleStatus) => byScheduleStatus(lessons, tab).length;
  return {
    all: count('all'),
    scheduled: count('scheduled'),
    confirmed: count('confirmed'),
    cancelled: count('cancelled'),
  };
}
