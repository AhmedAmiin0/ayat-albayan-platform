import { DURATIONS, type Duration } from '@ab/catalog';
import { Field, Select, t } from '@ab/web-kit';
import { durationText } from './duration-field.helpers';
import type { DurationFieldProps } from './DurationField.types';

/** How long the lesson that starts now takes. */
export function DurationField({ value, onChange }: DurationFieldProps) {
  return (
    <Field label={t.meetings.duration} required>
      {(p) => (
        <Select
          {...p}
          value={String(value)}
          onChange={(e) => onChange(Number(e.target.value) as Duration)}
        >
          {DURATIONS.map((d) => (
            <option key={d} value={d}>
              {durationText(d)}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
