import { Field, Input } from '@ab/web-kit';
import type { GuardianTextProps } from './GuardianText.types';

export function GuardianText({ label, hint, error, value, onChange }: GuardianTextProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(p) => <Input {...p} value={value} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}
