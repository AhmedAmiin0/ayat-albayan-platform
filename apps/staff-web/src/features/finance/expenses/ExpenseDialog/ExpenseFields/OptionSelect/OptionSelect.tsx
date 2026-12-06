import { Field, Select } from '@ab/web-kit';
import type { OptionSelectProps } from './OptionSelect.types';

/** A labelled select of one expense value. */
export function OptionSelect({ label, value, options, onChange }: OptionSelectProps) {
  return (
    <Field label={label}>
      {(p) => (
        <Select {...p} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
