import type { LessonStatus } from '@ab/catalog';
import type { StatusStyle } from '@ab/money';
import { SCHEDULE_STATUSES, scheduleStatusCounts, type ScheduleStatus } from '@ab/schedule';
import { t, type FilterPill } from '@ab/mobile-kit';
import type { LessonStatusText } from '@/core/ui/feedback/lesson-status';

const WORDS = t.sales.academySchedule.status;
/** The pending pill reads "to confirm" only while confirmation is required, else "upcoming". */
const PILL_WORDS: Record<'on' | 'off', Record<ScheduleStatus, string>> = {
  on: WORDS,
  off: { ...WORDS, scheduled: t.lessons.noConfirm.scheduledShort },
};
/** Cancelled takes the academy-cancelled dot. */
const PILL_STATUS: Record<Exclude<ScheduleStatus, 'all'>, LessonStatus> = {
  scheduled: 'scheduled',
  confirmed: 'confirmed',
  cancelled: 'cancelled_by_admin',
};

/** The all pill has no dot. */
export function statusPill(
  value: ScheduleStatus,
  text: Pick<LessonStatusText, 'required' | 'look'>,
): { label: string } & Partial<StatusStyle> {
  const label = PILL_WORDS[text.required ? 'on' : 'off'][value];
  return value === 'all' ? { label } : { label, ...text.look(PILL_STATUS[value]) };
}

/** Every status pill with the day's count once the day is read (never an invented 0). */
export function statusPills(
  lessons: readonly { status: LessonStatus }[],
  o: { loaded: boolean; text: Pick<LessonStatusText, 'required' | 'look'> },
): FilterPill<ScheduleStatus>[] {
  const counts = scheduleStatusCounts(lessons);
  return SCHEDULE_STATUSES.map((value) => ({
    value,
    count: o.loaded ? counts[value] : undefined,
    ...statusPill(value, o.text),
  }));
}
