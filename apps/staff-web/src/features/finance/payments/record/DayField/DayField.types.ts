export interface DayFieldProps {
  label: string;
  /** Local day (YYYY-MM-DD); empty once it is cleared. */
  day: string;
  /** The latest day that can be picked. */
  today: string;
  error?: string | null | undefined;
  onChange: (day: string) => void;
}
