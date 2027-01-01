import { cn } from '@ab/web-kit/lib/utils';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { dayMonthLabel } from '@ab/web-kit/schedule/tz';
import { fillSlots, openDayLabel, weekdayName } from '@ab/web-kit/schedule/calendar/calendar-text';
import type { DayHeadProps } from './DayHead.types';

/** A day's head opens that day; today's head is marked by word, ring and tint. */
export function DayHead({ day, now, onDay }: DayHeadProps) {
  const today = now?.date === day.date;
  const count = fillSlots(t.scheduleViews.lessonsCount, { n: String(day.count) });
  return (
    <button
      type="button"
      aria-label={openDayLabel(day.date, day.count)}
      aria-current={today ? 'date' : undefined}
      onClick={() => onDay(day.date)}
      className={cn(
        'grid min-h-11 min-w-0 content-center gap-0.5 px-1.5 py-1.5 text-start text-xs',
        'text-ink-2 transition-colors hover:bg-sunk',
        today && 'bg-gold-wash/40 font-semibold text-ink ring-1 ring-gold ring-inset',
      )}
    >
      <span className="truncate font-semibold">{weekdayName(day.date)}</span>
      <span className="truncate tabular-nums">
        {today ? t.schedule.today : dayMonthLabel(day.date)}
      </span>
      <span className="truncate text-2xs text-ink-3 tabular-nums">{count}</span>
    </button>
  );
}
