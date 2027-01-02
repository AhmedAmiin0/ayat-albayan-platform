import type { StaffCandidate } from '@ab/shared';
import { formErrorText, t } from '@ab/web-kit';
import { HR_ERROR_TEXT } from '@/features/people/staff/api';
import { candidateKey, choiceHint, whoOptions } from '@/features/people/staff/records/candidates';
import type { WhoSelect } from './WhoField.types';

/** Where a save says that the chosen one got a file meanwhile, found here or by the server. */
export const WHO_CODES = { person_taken: 'who' } as const;
export const WHO_GONE = [{ path: 'who', message: 'person_taken' }];
/**
 * The form keeps an error of a field until the field changes, and here it is the list that does:
 * each save asks anew.
 */
export const WHO_ASKED = { onSubmit: () => undefined };

/**
 * Whoever left the list while chosen stays the choice, by name, until somebody lets them go: a
 * select that fell back to nobody would say nothing of it.
 */
export function whoSelect({ accounts, nobody, value, onChange, issues }: WhoSelect) {
  const chosen: StaffCandidate | null = accounts.accountOf(value) ?? value;
  const isListed = chosen === null || accounts.people.includes(chosen);
  const people = isListed ? accounts.people : [...accounts.people, chosen];
  const found = formErrorText(issues, HR_ERROR_TEXT);
  return {
    label: t.hr.newPerson.who,
    options: whoOptions(people, nobody),
    value: chosen === null ? '' : candidateKey(chosen),
    hint: choiceHint(people, chosen),
    error: accounts.isGone(value) ? HR_ERROR_TEXT.person_taken : found,
    onChange: (key: string) => onChange(people.find((one) => candidateKey(one) === key) ?? null),
  };
}
