import { EmptyState } from '@ab/web-kit';
import { ViewState } from '@/features/teaching/schedule/calendar';
import { ScheduleFilters } from '@/features/teaching/schedule/filters/ScheduleFilters';
import type { BodyProps } from '@/features/teaching/schedule/grid/WeekSchedule/WeekSchedule.types';
import { useOverviewBody } from './use-overview-body';

/** The day board, the week table or the week calendar of the filtered teachers. */
export function OverviewBody(props: BodyProps) {
  const o = useOverviewBody(props);
  return (
    <>
      <ScheduleFilters
        search={props.search}
        teachers={o.all}
        onSearch={props.onSearch}
        resultCount={o.count}
      />
      <ViewState query={props.overview}>
        {o.empty ? <EmptyState title={o.emptyTitle} /> : o.content}
      </ViewState>
    </>
  );
}
