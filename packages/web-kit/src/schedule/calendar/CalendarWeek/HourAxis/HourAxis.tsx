import { hourText } from '@ab/web-kit/schedule/calendar/calendar-text';
import { hourMarks } from '@ab/web-kit/schedule/calendar/week-geometry';
import type { HourAxisProps } from './HourAxis.types';

/** The hours on the inline start; visual only, every block speaks its own time. */
export function HourAxis({ hours, ref }: HourAxisProps) {
  const marks = hourMarks(hours);
  return (
    <div ref={ref} aria-hidden="true" className="w-14 shrink-0">
      {marks.map((hour) => (
        <div
          key={hour}
          data-hour={hour}
          className="h-22 border-t border-rule pe-1 pt-0.5 text-2xs text-ink-3 tabular-nums"
        >
          {hourText(hour)}
        </div>
      ))}
    </div>
  );
}
