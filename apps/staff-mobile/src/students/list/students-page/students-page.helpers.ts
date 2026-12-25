import { t } from '@ab/mobile-kit';
import { activeCount } from '@/students/list/student-filters';
import type { EmptyList } from './students-page.types';

/** Nobody waits for a woman only when nothing else narrows the list. */
export function emptyWords({ filters, search, isGone }: EmptyList): string {
  const isNarrowed = search !== '' || activeCount({ ...filters, woman: '' }) > 0;
  if (isNarrowed) return t.common.notFound;
  return filters.woman === '' || isGone ? t.students.empty : t.genderRule.noneWaiting;
}
