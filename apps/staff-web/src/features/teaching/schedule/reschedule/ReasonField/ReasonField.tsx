import { Field, Input, t } from '@ab/web-kit';
import type { ReasonFieldProps } from './ReasonField.types';

export function ReasonField({ label, reason, missing, onChange }: ReasonFieldProps) {
  return (
    <Field
      label={label}
      hint={t.booking.overrideHint}
      error={missing ? t.common.required : undefined}
    >
      {(f) => (
        <Input
          {...f}
          value={reason}
          placeholder={t.booking.overridePlaceholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}
