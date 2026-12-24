import { t, useViewerTz } from '@ab/web-kit';
import type { BodyProps } from '@/features/teaching/schedule/grid/WeekSchedule/WeekSchedule.types';
import { boardRows } from '@/features/teaching/schedule/overview';
import { shownOf } from '@/features/teaching/schedule/view';
import { DRAW } from './overview-body.helpers';

export function useOverviewBody(props: BodyProps) {
  const tz = useViewerTz();
  const { all, teachers, shown } = shownOf(props.overview.data, props.search);
  const rows = boardRows(teachers, shown, tz);
  return {
    all,
    count: props.overview.data ? shown.length : undefined,
    empty: rows.length === 0,
    emptyTitle: all.length === 0 ? t.teachers.empty : t.booking.noTeachers,
    content: DRAW[props.mode]?.({ props, rows, teachers, shown }) ?? null,
  };
}
