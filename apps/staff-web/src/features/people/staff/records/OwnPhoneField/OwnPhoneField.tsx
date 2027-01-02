import { formErrorText, PhoneNumberField, t } from '@ab/web-kit';
import { heardBy } from './own-phone-field.helpers';
import type { OwnPhoneFieldProps } from './OwnPhoneField.types';

/** The number that the file holds itself, of somebody without an account. */
export function OwnPhoneField({ entry, hint, field }: OwnPhoneFieldProps) {
  return (
    <PhoneNumberField
      entry={heardBy(entry, field.handleChange)}
      label={t.hr.newPerson.phone}
      hint={hint}
      error={formErrorText(field.state.meta.errors)}
    />
  );
}
