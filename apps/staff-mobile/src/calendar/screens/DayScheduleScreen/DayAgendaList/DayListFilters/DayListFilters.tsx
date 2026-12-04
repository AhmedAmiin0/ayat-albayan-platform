import { dayCounts } from '@/calendar/overview/overview';
import { ScheduleFilters } from '@/calendar/overview/ScheduleFilters';
import type { DayScheduleState } from '@/calendar/screens/DayScheduleScreen/DayScheduleScreen.types';

/** The day view counts each day's lessons on the date strip; the week view has none. */
export function DayListFilters({ s }: { s: DayScheduleState }) {
  const data = s.view === 'day' ? s.overview.data : undefined;
  return (
    <ScheduleFilters
      view={s.view}
      filter={s.filter}
      date={s.date}
      days={data ? dayCounts(data, { start: s.start, tz: s.tz }, s.filter) : null}
      onView={s.setView}
      onFilter={s.setFilter}
      onDate={s.setDate}
    />
  );
}
