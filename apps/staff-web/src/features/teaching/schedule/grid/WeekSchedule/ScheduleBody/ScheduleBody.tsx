import { CompactDay } from '@/features/teaching/schedule/grid/CompactDay';
import type { BodyProps } from '@/features/teaching/schedule/grid/WeekSchedule/WeekSchedule.types';
import { MonthBody } from '@/features/teaching/schedule/grid/WeekSchedule/MonthBody';
import { OverviewBody } from '@/features/teaching/schedule/grid/WeekSchedule/OverviewBody';

/** The compact day keeps its own teacher filter and tabs; the month reads its own answer. */
export function ScheduleBody(props: BodyProps) {
  if (props.mode === 'compact') {
    return (
      <CompactDay
        query={props.overview}
        search={props.search}
        onSearch={props.onSearch}
        onOpen={props.onOpen}
      />
    );
  }
  if (props.mode === 'month') return <MonthBody {...props} />;
  return <OverviewBody {...props} />;
}
