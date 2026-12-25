import type { TaughtChild } from '@ab/client-core';
import { existingIdOf } from '@/booking/group';
import type { StudentChoice, TrialDraft } from './draft';

/**
 * Whose lists of teachers the wizard asks for: the child typed in, or the one on file it is booked
 * as, and the group's others.
 */
export function studentsOf(
  { studentGender, group = [] }: Pick<TrialDraft, 'studentGender' | 'group'>,
  choice: StudentChoice,
): readonly TaughtChild[] {
  const onFile = existingIdOf(choice);
  const first = onFile === null ? { gender: studentGender } : { id: onFile };
  return [first, ...group.map(({ id }) => ({ id }))];
}
