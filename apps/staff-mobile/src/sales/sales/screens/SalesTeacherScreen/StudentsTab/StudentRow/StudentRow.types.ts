import type { SalesTeacherStudent } from '@ab/shared';
import type { ClockCycle } from '@ab/time';

export interface StudentRowProps {
  item: SalesTeacherStudent;
  cycle: ClockCycle;
  tz: string;
  onOpen: (studentId: string) => void;
}
