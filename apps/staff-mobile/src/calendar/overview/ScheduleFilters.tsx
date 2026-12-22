import { FilterPills, t } from '@ab/mobile-kit';
import { dayLabel } from '@/calendar/lib/week';

export interface ScheduleFiltersProps {
  /** Day view: the week's days with their lesson counts; the picked one is `date`. */
  days: { date: string; count: number }[] | null;
  date: string;
  onDate: (date: string) => void;
}

/** The day strip over the list; the teacher filters live in ScheduleFilterSheet. */
export function ScheduleFilters({ days, date, onDate }: ScheduleFiltersProps) {
  if (!days) return null;
  return (
    <FilterPills
      accessibilityLabel={t.schedule.week}
      items={days.map((d) => ({ value: d.date, label: dayLabel(d.date), count: d.count }))}
      value={date}
      onChange={onDate}
    />
  );
}
