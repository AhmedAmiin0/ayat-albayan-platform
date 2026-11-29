import { Field, Input, PhonePreview, t } from '@ab/web-kit';
import type { GuardianPhoneFieldProps } from './GuardianPhoneField.types';

export function GuardianPhoneField({ value, error, onChange }: GuardianPhoneFieldProps) {
  return (
    <Field label={t.guardians.phone} hint={t.guardians.phoneHint} error={error} required>
      {(p) => (
        <>
          <Input
            {...p}
            type="tel"
            dir="ltr"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
          <PhonePreview value={value} />
        </>
      )}
    </Field>
  );
}
