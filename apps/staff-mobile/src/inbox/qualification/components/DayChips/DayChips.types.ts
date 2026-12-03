export interface DayChipsProps {
  /** Sunday is 0; sorted. */
  value: readonly number[];
  onChange: (days: number[]) => void;
  /** The picked slot's weekday: always on, not a toggle (a series repeats on it), with a note. */
  locked?: number;
  accessibilityLabel?: string;
}
