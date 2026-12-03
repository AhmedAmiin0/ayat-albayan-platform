import type { StudentsSearch } from '@/features/people/students/list/search';
import type { useStudentsPage } from './use-students-page';

export type StudentsPageProps = StudentsSearch & {
  /** Writes search/page/filters to the URL (server-side paging, R-NFR-08). */
  onChange: (next: StudentsSearch) => void;
  onOpen: (studentId: string) => void;
};

export type StudentsPageModel = ReturnType<typeof useStudentsPage>;

export interface ListPage<T> {
  items: T[];
  total: number;
  pageSize: number;
}
