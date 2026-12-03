import { MonthHeader } from '@/core/ui/form/date-picker';
import { canGoNext, shiftMonth } from './month';

interface MonthPickerProps {
  month: string;
  /** The newest month offered (`YYYY-MM`), ideally the server's; else this month in Riyadh. */
  latest?: string;
  onChange: (month: string) => void;
}

/** No date-picker dependency; it stops at `latest`. */
export function MonthPicker({ month, latest, onChange }: MonthPickerProps) {
  return (
    <MonthHeader
      month={month}
      can={{ prev: true, next: canGoNext(month, latest) }}
      onStep={(delta) => onChange(shiftMonth(month, delta))}
    />
  );
}
