import { Field, Input } from '@ab/web-kit';
import type { ExpenseTextProps } from './ExpenseText.types';

export function ExpenseText({ label, value, onChange, input, ...rest }: ExpenseTextProps) {
  return (
    <Field label={label} error={rest.error}>
      {(p) => (
        <Input
          {...p}
          {...input}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={rest.required}
        />
      )}
    </Field>
  );
}
