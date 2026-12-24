import { clockOfParts } from '@ab/time';
import { locale, t } from '@ab/mobile-kit';
import { useClockCycle } from '@/core/lib/clock';
import type { CompactLesson } from '@/calendar/compact/CompactLessonRow';
import type { GroupSheetProps } from './GroupSheet.types';

const byStart = (a: CompactLesson, b: CompactLesson) => a.starts_at.localeCompare(b.starts_at);

/** The sheet's title (the hours the block covers) and its lessons by start. */
export function useGroupSheet<L extends CompactLesson>({ group }: GroupSheetProps<L>) {
  const cycle = useClockCycle();
  const clock = (minute: number) =>
    clockOfParts(Math.floor(minute / 60), minute % 60, { cycle, locale });
  return {
    open: group !== null,
    title: group
      ? t.scheduleViews.atTime
          .replace('{from}', clock(group.start))
          .replace('{to}', clock(group.end))
      : '',
    lessons: [...(group?.items ?? [])].sort(byStart),
  };
}
