import type { TeacherListRow } from '@ab/shared';

export interface TeacherNameCellProps {
  teacher: TeacherListRow;
  onOpen: (teacherId: string) => void;
}
