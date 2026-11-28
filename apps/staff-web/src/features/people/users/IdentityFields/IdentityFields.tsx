import { Field, Input, t } from '@ab/web-kit';
import type { IdentityFieldsProps } from './IdentityFields.types';

/** Name, email and phone of a login, shared by the create and edit forms. */
export function IdentityFields({
  value,
  errors,
  onChange,
  disabled,
  autoComplete,
}: IdentityFieldsProps) {
  return (
    <>
      <Field label={t.users.form.fullName} required error={errors.full_name}>
        {(p) => (
          <Input
            {...p}
            disabled={disabled}
            value={value.full_name}
            autoComplete={autoComplete}
            onChange={(e) => onChange({ full_name: e.target.value })}
          />
        )}
      </Field>
      <Field label={t.users.form.email} required error={errors.email}>
        {(p) => (
          <Input
            {...p}
            type="email"
            dir="ltr"
            disabled={disabled}
            autoComplete={autoComplete}
            value={value.email}
            onChange={(e) => onChange({ email: e.target.value })}
          />
        )}
      </Field>
      <Field label={t.users.form.phone} error={errors.phone}>
        {(p) => (
          <Input
            {...p}
            type="tel"
            dir="ltr"
            disabled={disabled}
            autoComplete={autoComplete}
            value={value.phone}
            onChange={(e) => onChange({ phone: e.target.value })}
          />
        )}
      </Field>
    </>
  );
}
