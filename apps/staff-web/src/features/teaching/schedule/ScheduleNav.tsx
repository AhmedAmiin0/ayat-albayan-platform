import { addDays, weekdayOf, weekStart } from '@ab/time';
import { Button, Icon, SegmentedControl, t, dayMonthLabel } from '@ab/web-kit';
import type { ScheduleSearch } from './filters/search';

export interface ScheduleNavProps {
  search: ScheduleSearch;
  /** Today's date in the viewer's zone. */
  today: string;
  onSearch: (patch: Partial<ScheduleSearch>) => void;
}

type View = NonNullable<ScheduleSearch['view']> | 'week';
const VIEWS: { value: View; label: string }[] = [
  { value: 'day', label: t.schedule.viewDay },
  { value: 'week', label: t.schedule.viewWeek },
  { value: 'compact', label: t.schedule.viewCompact },
];
const weekday: Record<string, string> = t.enums.weekday;

/** Today's day / this week are the defaults, so they stay out of the URL. */
const orDefault = (value: string, fallback: string) => (value === fallback ? undefined : value);

/**
 * Viewer's zone (R-SCH-01); a day view to week opens that week; week to a day view opens today or
 * Saturday; between the day board and the compact day the day stays.
 */
export function ScheduleNav({ search, today, onSearch }: ScheduleNavProps) {
  const thisWeek = weekStart(today);
  const isDay = search.view !== undefined;
  const day = search.day ?? today;
  const week = search.week ?? thisWeek;
  const openDay = isDay ? search.day : orDefault(week, thisWeek);
  const step = (n: number) =>
    isDay
      ? onSearch({ day: orDefault(addDays(day, n), today) })
      : onSearch({ week: orDefault(addDays(week, 7 * n), thisWeek) });
  const show = (view: View) =>
    view === 'week'
      ? onSearch({ view: undefined, day: undefined, week: orDefault(weekStart(day), thisWeek) })
      : onSearch({ view, day: openDay, week: undefined });
  const atToday = isDay ? day === today : week === thisWeek;
  const label = isDay
    ? `${weekday[String(weekdayOf(day))] ?? ''} ${dayMonthLabel(day)}`
    : t.schedule.weekOf.replace('{date}', dayMonthLabel(week));

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SegmentedControl
        label={t.schedule.viewLabel}
        options={VIEWS}
        value={search.view ?? 'week'}
        onChange={show}
      />
      <Button type="button" variant="secondary" size="sm" onClick={() => step(-1)}>
        <Icon name="chevron-right" />
        {isDay ? t.schedule.prevDay : t.schedule.prevWeek}
      </Button>
      <Button type="button" variant="secondary" size="sm" disabled={atToday} onClick={() => onSearch({ day: undefined, week: undefined })}>
        {isDay ? t.schedule.today : t.schedule.thisWeek}
      </Button>
      <Button type="button" variant="secondary" size="sm" onClick={() => step(1)}>
        {isDay ? t.schedule.nextDay : t.schedule.nextWeek}
        <Icon name="chevron-left" />
      </Button>
      <span aria-live="polite" className="ms-1 text-sm font-semibold tabular-nums">
        {label}
      </span>
      <span className="text-xs text-ink-3">{t.schedule.viewerTime}</span>
    </div>
  );
}
