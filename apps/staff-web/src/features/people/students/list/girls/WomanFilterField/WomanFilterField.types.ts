import type { StudentsFilters } from '@/features/people/students/list/filters';

export interface WomanFilterFieldProps {
  value: StudentsFilters;
  onChange: (next: StudentsFilters) => void;
}
