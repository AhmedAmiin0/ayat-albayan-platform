import type { StudentFilters } from '@/students/list/student-filters';

export interface RouteFilters {
  filters: StudentFilters;
  setFilters: (next: StudentFilters) => void;
}
