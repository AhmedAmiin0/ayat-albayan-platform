import type { StudentsPageModel } from '@/features/people/students/list/StudentsPage/StudentsPage.types';

export interface StudentsTableProps {
  v: StudentsPageModel;
  onOpen: (studentId: string) => void;
}
