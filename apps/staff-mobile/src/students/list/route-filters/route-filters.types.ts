import type { StudentFilters } from '@/students/list/student-filters';

export interface RouteFilters {
  filters: StudentFilters;
  setFilters: (next: StudentFilters) => void;
  /** Opened by a link from another page, and nothing was picked here since. */
  isLinked: boolean;
}
