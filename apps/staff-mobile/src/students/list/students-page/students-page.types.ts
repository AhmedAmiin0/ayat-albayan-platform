import type { StudentFilters } from '@/students/list/student-filters';

export interface EmptyList {
  filters: StudentFilters;
  search: string;
  /** The girls' filter is on, but the academy no longer uses it: the list is everybody's. */
  isGone: boolean;
}
