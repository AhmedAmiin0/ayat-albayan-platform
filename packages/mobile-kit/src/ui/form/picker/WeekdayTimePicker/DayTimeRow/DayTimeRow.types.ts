import type { DayRow, RowContext } from '../WeekdayTimePicker.types';

export interface DayTimeRowProps {
  row: DayRow;
  ctx: RowContext;
  onPick: (weekday: number, time: string) => void;
}
