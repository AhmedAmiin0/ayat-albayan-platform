import type { TimedItem } from '@ab/schedule';
import { useRef, useState } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { useScrollToHour } from '@ab/web-kit/schedule/calendar/use-scroll-to-hour';
import type { CalendarWeekProps, OpenGroup } from './CalendarWeek.types';

export function useCalendarWeek<L extends TimedItem>(props: CalendarWeekProps<L>) {
  const { view, onLesson } = props;
  const [group, setGroup] = useState<OpenGroup<L> | null>(null);
  const axis = useRef<HTMLDivElement>(null);
  useScrollToHour(axis, { hour: Math.floor(view.scrollTo / 60), week: view.days[0]?.date ?? '' });
  return {
    label: props.label ?? t.scheduleViews.weekGrid,
    axis,
    group,
    openGroup: (next: OpenGroup<L>) => setGroup(next),
    closeGroup: () => setGroup(null),
    pick: (item: L) => {
      setGroup(null);
      onLesson(item);
    },
  };
}
