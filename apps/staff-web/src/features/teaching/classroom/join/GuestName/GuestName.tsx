import { Field, Input, t } from '@ab/web-kit';
import type { GuestNameProps } from './GuestName.types';

/** The name a guest is called by in the room. */
export function GuestName({ value, onChange, missing }: GuestNameProps) {
  return (
    <Field label={t.classroom.guest.name} required {...(missing && { error: t.common.required })}>
      {(p) => (
        <Input
          {...p}
          value={value}
          maxLength={30}
          autoComplete="off"
          placeholder={t.classroom.guest.namePlaceholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}
