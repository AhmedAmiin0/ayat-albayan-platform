import { cn } from '@ab/web-kit/lib/utils';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { dayNumber, openDayLabel } from '@ab/web-kit/schedule/calendar/calendar-text';
import { QUIET } from '@ab/web-kit/schedule/calendar/CalendarMonth/MonthCell/month-cell.helpers';
import type { DayButtonProps } from './DayButton.types';

/** A month day's number opens that day; phones see its lesson count here. */
export function DayButton({ cell, onDay }: DayButtonProps) {
  return (
    <button
      type="button"
      aria-label={openDayLabel(cell.date, cell.total)}
      aria-current={cell.today ? 'date' : undefined}
      onClick={() => onDay(cell.date)}
      className={cn(QUIET, 'flex min-h-11 items-center justify-between gap-1 text-xs sm:min-h-8')}
    >
      <span className="font-semibold tabular-nums">{dayNumber(cell.date)}</span>
      {cell.today && <span className="truncate text-2xs max-sm:sr-only">{t.schedule.today}</span>}
      {cell.total > 0 && (
        <span className="rounded-full bg-gold-wash px-1.5 text-2xs font-semibold text-ink tabular-nums sm:hidden">
          {cell.total}
        </span>
      )}
    </button>
  );
}
