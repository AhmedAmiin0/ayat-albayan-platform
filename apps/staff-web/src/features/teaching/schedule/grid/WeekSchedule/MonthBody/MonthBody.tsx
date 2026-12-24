import { LessonMonth, ViewState } from '@/features/teaching/schedule/calendar';
import { ScheduleFilters } from '@/features/teaching/schedule/filters/ScheduleFilters';
import type { BodyProps } from '@/features/teaching/schedule/grid/WeekSchedule/WeekSchedule.types';
import { useMonthBody } from './use-month-body';

/** The month of the filtered teachers; a day, its «+n» or one of its lines opens that day. */
export function MonthBody(props: BodyProps) {
  const m = useMonthBody(props);
  return (
    <>
      <ScheduleFilters
        search={props.search}
        teachers={m.all}
        onSearch={props.onSearch}
        resultCount={m.count}
      />
      <ViewState query={props.month}>
        <LessonMonth
          lessons={m.shown}
          date={props.view.date}
          today={props.today}
          onOpen={m.openDay}
          onDay={props.onDay}
        />
      </ViewState>
    </>
  );
}
