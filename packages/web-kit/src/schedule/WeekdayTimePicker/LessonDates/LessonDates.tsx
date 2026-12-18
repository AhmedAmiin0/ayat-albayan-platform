import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import type { LessonDatesProps } from './LessonDates.types';

/**
 * The course's N dates, told again as the picks change: a clash date is marked by a sign and
 * named in the clash line, never by colour alone.
 */
export function LessonDates({ title, lines, clash }: LessonDatesProps) {
  return (
    <div
      aria-live="polite"
      className={cn('grid gap-1.5 text-sm', title && 'rounded-lg bg-sunk p-3.5')}
    >
      {title && <p className="font-semibold tabular-nums">{title}</p>}
      {lines.map((line) => (
        <p key={line.key} className="text-xs text-ink-2 tabular-nums">
          <span className="font-semibold text-ink">{line.label}: </span>
          {line.dates.map((day, i) => (
            <span key={day.date} className={cn(day.clash && 'font-semibold text-act')}>
              {i > 0 && t.common.listSeparator}
              {day.clash && <span aria-hidden="true">▲ </span>}
              {day.text}
            </span>
          ))}
        </p>
      ))}
      {clash && <p className="text-xs font-semibold text-act">{clash}</p>}
    </div>
  );
}
