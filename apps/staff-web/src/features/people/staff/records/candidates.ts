import type { StaffCandidate } from '@ab/shared';
import { t } from '@ab/web-kit';

/** One candidate: a teacher with a login is one person, so either id names them. */
export const candidateKey = ({ teacher_id, profile_id }: Links): string =>
  teacher_id ?? profile_id ?? '';

type Links = Pick<StaffCandidate, 'teacher_id' | 'profile_id'>;

/** What they are, and whether they left or cannot sign in any more. */
export const roleText = ({ role, active }: Pick<StaffCandidate, 'role' | 'active'>): string =>
  [t.activity.roles[role], ...(active ? [] : [t.hr.existing.inactive])].join(' · ');

/** Everybody who can be chosen, under the words for somebody without an account. */
export const whoOptions = (people: readonly StaffCandidate[], nobody: string) => [
  { value: '', label: nobody },
  ...people.map((one) => ({
    value: candidateKey(one),
    label: `${one.name} (${roleText(one)})`,
  })),
];
