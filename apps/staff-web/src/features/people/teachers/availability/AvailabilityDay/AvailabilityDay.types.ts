import type { Weekday } from '@ab/catalog';
import type { Range } from '@/features/people/teachers/availability/grid';

export interface AvailabilityDayProps {
  day: Weekday;
  ranges: Range[];
  /** Minute of the day when this row is today (in the grid tz), else null. */
  now: number | null;
  onChange: (ranges: Range[]) => void;
}
