import type { SalesTeacherStudent, SalesTeacherView, StudentListKind } from '@ab/shared';
import type { ClockCycle } from '@ab/time';

export interface StudentsTabProps {
  teacher: SalesTeacherView;
  name: string;
  kind: StudentListKind;
  onKind: (kind: StudentListKind) => void;
  rows: SalesTeacherStudent[];
  emptyTitle: string;
  cycle: ClockCycle;
  tz: string;
  onOpen: (studentId: string) => void;
}
