import { Field, Input } from '@ab/web-kit';
import { dateLabel } from '@/features/teaching/schedule';
import type { DayFieldProps } from './DayField.types';

/** The day that money was paid on, in words under the field. */
export function DayField({ label, day, today, error, onChange }: DayFieldProps) {
  return (
    <Field label={label} hint={dateLabel(day)} error={error ?? undefined}>
      {(p) => (
        <Input
          {...p}
          type="date"
          dir="ltr"
          max={today}
          value={day}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}
