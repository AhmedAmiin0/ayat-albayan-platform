import type { Can } from '@ab/client-core';
import type { SalesScheduleLesson } from '@ab/shared';
import { byScheduleStatus, type SchedulePeriod, type ScheduleStatus } from '@ab/schedule';
import { t } from '@ab/web-kit';
import type { SalesScheduleSearch } from '@/features/sales/sales/schedule/schedule-search.schemas';
import { emptyTitle, scheduleTabs } from '@/features/teaching/schedule';

const LESSON_RIGHTS = ['lessons.confirm', 'lessons.reschedule', 'lessons.cancel'] as const;

export const headLine = (can: Can): string =>
  LESSON_RIGHTS.some((key) => can(key))
    ? t.sales.academySchedule.actHint
    : t.sales.academySchedule.readOnly;

export const tabSearch = (tab: ScheduleStatus): SalesScheduleSearch => ({
  tab: tab === 'all' ? undefined : tab,
});

/** Only the set keys go to the URL, so today and the all tab stay out of it. */
export const setOnly = (search: SalesScheduleSearch): SalesScheduleSearch =>
  Object.fromEntries(Object.entries(search).filter(([, v]) => v));

/** Whose clock the steps count in: the academy's Riyadh day, else the viewer's days. */
export const NAV_NOTE: Readonly<Record<SchedulePeriod, string>> = {
  day: t.sales.academySchedule.riyadhDay,
  week: t.schedule.viewerTime,
  month: t.schedule.viewerTime,
};

/** The day's status tabs, the lessons of the picked tab and the empty title. */
export function dayParts(o: {
  lessons: readonly SalesScheduleLesson[] | undefined;
  tab: ScheduleStatus;
  required: boolean;
  oneTeacher: boolean;
}) {
  const shown = byScheduleStatus(o.lessons ?? [], o.tab);
  return {
    tabs: scheduleTabs(o.lessons, o.required),
    shown,
    empty: emptyTitle({ day: o.lessons, shown: shown.length, oneTeacher: o.oneTeacher }),
  };
}
