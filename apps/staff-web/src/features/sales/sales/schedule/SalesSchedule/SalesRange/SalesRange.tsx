import { FormAlert, t } from '@ab/web-kit';
import { LessonMonth, LessonWeek, ViewState } from '@/features/teaching/schedule';
import type { SalesRangeProps } from './SalesRange.types';

/** The academy's week or month in the viewer's days; a lesson opens its details, a day the day. */
export function SalesRange(props: SalesRangeProps) {
  const lessons = props.query.data?.lessons ?? [];
  return (
    <ViewState query={props.query} error={<FormAlert>{t.sales.loadFailed}</FormAlert>}>
      {props.period === 'week' ? (
        <LessonWeek
          lessons={lessons}
          date={props.date}
          now={props.now}
          onOpen={props.onOpen}
          onDay={props.onDay}
        />
      ) : (
        <LessonMonth
          lessons={lessons}
          date={props.date}
          today={props.today}
          onOpen={props.onOpen}
          onDay={props.onDay}
        />
      )}
    </ViewState>
  );
}
