import { useState } from 'react';
import type { StudentToAddProps } from './StudentToAdd.types';

/** The lesson does not say whose family its students are: the search leaves them out by id. */
const NO_FAMILY = 'none';

/** Empty until the first search, so nothing is read before it. */
export function useStudentToAdd({ onLesson }: StudentToAddProps) {
  const [search, setSearch] = useState('');
  const members = onLesson.map((s) => ({ ...s, guardianName: '', guardianPhone: NO_FAMILY }));
  return { search, setSearch, members, family: NO_FAMILY };
}
