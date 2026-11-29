import { weekdayOf } from '@ab/time';
import { t, cn, dayMonthLabel } from '@ab/web-kit';
import type { WeekGridHeadProps } from './WeekGridHead.types';

export function WeekGridHead({ days, today, wide }: WeekGridHeadProps) {
  const weekday: Record<string, string> = t.enums.weekday;
  return (
    <thead>
      <tr className="border-y border-rule">
        <th
          scope="col"
          className={cn(
            'px-2 py-2 text-start text-xs font-semibold text-ink-3',
            wide ? 'w-[184px]' : 'w-[132px]',
          )}
        >
          {t.schedule.teacher}
        </th>
        {days.map((day) => (
          <th
            key={day}
            scope="col"
            aria-current={day === today ? 'date' : undefined}
            className={cn(
              'px-1.5 py-2 text-start text-xs font-semibold text-ink-3',
              day === today && 'bg-gold-wash/40 text-ink',
            )}
          >
            <span className="block">{weekday[String(weekdayOf(day))]}</span>
            <span className="block font-medium tabular-nums">
              {day === today ? t.schedule.today : dayMonthLabel(day)}
            </span>
          </th>
        ))}
      </tr>
    </thead>
  );
}
