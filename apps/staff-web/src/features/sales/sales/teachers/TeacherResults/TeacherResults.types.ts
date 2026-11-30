import type { SalesTeacherFilter, SalesTeacherView } from '@ab/shared';

export interface TeacherResultsProps {
  all: SalesTeacherView[];
  filter: SalesTeacherFilter;
  onFilter: (filter: SalesTeacherFilter) => void;
  openId: string | null;
  onOpen: (id: string) => void;
}
