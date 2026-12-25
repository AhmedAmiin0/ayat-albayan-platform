import type { PhoneCheck } from '@ab/client-core';
import type { PhoneEntry } from '@ab/web-kit';

const UNFINISHED: readonly PhoneCheck['state'][] = ['bad', 'typing'];

/** A number that is not one yet is refused where it stands; none at all is allowed. */
export const phoneIssues = ({ state }: PhoneCheck) =>
  UNFINISHED.includes(state) ? [{ path: 'own_phone', message: 'invalid_length' }] : [];

/** The entry, with the form told of each change: it then lets go of what it said of the number. */
export const heardBy = (entry: PhoneEntry, onChange: (typed: string) => void): PhoneEntry => ({
  ...entry,
  setTyped: (text) => {
    entry.setTyped(text);
    onChange(text);
  },
  setCountry: (country) => {
    entry.setCountry(country);
    onChange(entry.typed);
  },
});
