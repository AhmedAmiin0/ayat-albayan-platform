import type { StudentLabel } from '@ab/shared';

export interface PickedStudentProps {
  student: StudentLabel | null;
  /** Preset from the student profile: it cannot be changed here. */
  fixed: boolean;
  onPick: (student: StudentLabel | null) => void;
}
