import { PeriodGate } from '@/calendar/views/PeriodGate';
import type { WeekLesson } from '@/calendar/views/WeekPane';
import { CALENDAR_VIEWS } from './calendar-period.views';
import type { CalendarPeriodProps } from './CalendarPeriod.types';

/** The week or month once its read has answered; the last period stays while the next loads. */
export function CalendarPeriod<L extends WeekLesson>(props: CalendarPeriodProps<L>) {
  return <PeriodGate read={props.read}>{CALENDAR_VIEWS[props.period](props)}</PeriodGate>;
}
