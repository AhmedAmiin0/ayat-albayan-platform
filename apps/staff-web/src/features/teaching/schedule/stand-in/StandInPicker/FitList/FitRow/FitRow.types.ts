import type { StandInTeacherRow } from '@ab/shared';

export interface FitRowProps {
  teacher: StandInTeacherRow;
  reason: string;
  onPick: (teacher: StandInTeacherRow) => void;
}
