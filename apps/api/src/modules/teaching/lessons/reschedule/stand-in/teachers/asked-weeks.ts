import type { StandInRow, UtcWindow } from '@ab/schedule';
import { addDays, dayRangeIn, localDateIn, weekStart } from '@ab/time';

/** The whole academy weeks, Saturday to Friday in `tz`, that hold every hour the rows ask for. */
export function askedWeeks(rows: readonly StandInRow[], tz: string): UtcWindow {
  const hours = rows.flatMap((row) => row.hours);
  const at = (times: readonly Date[], pick: (...all: number[]) => number) =>
    pick(...times.map((time) => time.getTime()));
  const first = at(
    hours.map((hour) => hour.starts_at),
    Math.min,
  );
  const last = at(
    hours.map((hour) => hour.starts_at),
    Math.max,
  );
  const weeks = dayRangeIn(
    { from: weekStart(localDateIn(first, tz)), to: addDays(weekStart(localDateIn(last, tz)), 6) },
    tz,
  );
  const lastEnd = at(
    hours.map((hour) => hour.ends_at),
    Math.max,
  );
  return { from: weeks.from, to: new Date(Math.max(weeks.to.getTime(), lastEnd)) };
}
