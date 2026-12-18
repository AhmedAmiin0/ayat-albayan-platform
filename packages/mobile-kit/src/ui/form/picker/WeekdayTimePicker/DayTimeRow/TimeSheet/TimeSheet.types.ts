import type { DayRow, RowContext } from '../../WeekdayTimePicker.types';

export interface TimeSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  row: DayRow;
  ctx: RowContext;
  onPick: (time: string) => void;
}
