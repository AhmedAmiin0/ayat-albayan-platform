import type { Gender, LeadSource } from '@ab/catalog';
import type { ContactPillsProps } from './ContactPills.types';

/** An unpicked pill ('') stores null. */
export function pillHandlers(onChange: ContactPillsProps['onChange']) {
  const onGender = (g: Gender | '') => onChange({ studentGender: g || null });
  const onSource = (s: LeadSource | '') => onChange({ source: s || null });
  return { onGender, onSource };
}
