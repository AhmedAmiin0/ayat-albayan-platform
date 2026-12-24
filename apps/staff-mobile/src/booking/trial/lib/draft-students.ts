import type { TaughtChild } from '@ab/client-core';
import type { TrialDraft } from './draft';

/** Whose lists of teachers the wizard asks for: the child typed in, and the group's others. */
export const studentsOf = ({
  studentGender,
  group = [],
}: Pick<TrialDraft, 'studentGender' | 'group'>): readonly TaughtChild[] => [
  { gender: studentGender },
  ...group.map(({ id }) => ({ id })),
];
