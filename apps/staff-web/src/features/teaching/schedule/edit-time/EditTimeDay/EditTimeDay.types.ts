export interface EditTimeDayProps {
  /** A move picks the day; a correction keeps it and only shows it. */
  move: boolean;
  /** Move: today and the next six days. */
  days: readonly string[];
  date: string;
  onDate: (date: string) => void;
}
