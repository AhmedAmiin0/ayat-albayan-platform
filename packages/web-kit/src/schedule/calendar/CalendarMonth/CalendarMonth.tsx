import { t } from '@ab/web-kit/lib/i18n/i18n';
import { weekdayName, weekdayShort } from '@ab/web-kit/schedule/calendar/calendar-text';
import type { CalendarMonthProps } from './CalendarMonth.types';
import { MonthCell } from './MonthCell';
import { useCalendarMonth } from './use-calendar-month';

/**
 * The month in whole Saturday-to-Friday weeks, today marked; each day shows its first lessons
 * (time, students, teacher) then «+n», and opens that day. It fills the window's free height
 * without a scroll area of its own. Phones show the day and its count.
 */
export function CalendarMonth<L extends { id: string }>(props: CalendarMonthProps<L>) {
  const { root, heads, style } = useCalendarMonth(props);
  return (
    <div
      ref={root}
      style={style}
      data-testid="calendar-month"
      role="group"
      aria-label={props.label ?? t.teacherSchedule.monthGrid}
      className="flex flex-col gap-px overflow-hidden rounded-sm border border-rule bg-rule"
    >
      <div aria-hidden="true" className="grid grid-cols-7 gap-px">
        {heads.map((cell) => (
          <div
            key={cell.date}
            className="truncate bg-page px-1 py-1.5 text-2xs font-semibold text-ink-3"
          >
            <span className="sm:hidden">{weekdayShort(cell.date)}</span>
            <span className="max-sm:hidden">{weekdayName(cell.date)}</span>
          </div>
        ))}
      </div>
      <div className="grid flex-1 auto-rows-fr gap-px">
        {props.weeks.map((week) => (
          <div key={week[0]?.date} className="grid grid-cols-7 gap-px">
            {week.map((cell) => (
              <MonthCell
                key={cell.date}
                cell={cell}
                entry={props.entry}
                onLesson={props.onLesson}
                onDay={props.onDay}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
