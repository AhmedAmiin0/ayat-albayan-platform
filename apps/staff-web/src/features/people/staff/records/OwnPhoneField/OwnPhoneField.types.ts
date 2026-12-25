import type { PhoneEntry } from '@ab/web-kit';

export interface OwnPhoneFieldProps {
  entry: PhoneEntry;
  hint: string;
  /** The field of the form: it hears each change and holds what the last save found wrong. */
  field: {
    state: { meta: { errors: readonly unknown[] } };
    handleChange: (typed: string) => void;
  };
}
