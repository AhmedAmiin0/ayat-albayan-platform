import { Field, Input, t } from '@ab/web-kit';
import type { NameFieldProps } from './NameField.types';

/** Asked only when the link does not name its student. */
export function NameField({ known, name, missing, onName }: NameFieldProps) {
  if (known) return null;
  return (
    <Field label={t.classroom.guest.name} required {...(missing && { error: t.common.required })}>
      {(p) => (
        <Input
          {...p}
          value={name}
          maxLength={30}
          autoComplete="off"
          placeholder={t.classroom.guest.namePlaceholder}
          onChange={(e) => onName(e.target.value)}
        />
      )}
    </Field>
  );
}
