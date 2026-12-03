import type { StudentLabel as PickedStudent } from '@ab/shared';

export interface StudentLineProps {
  student: PickedStudent | null;
  /** A preset student (from the profile) cannot be changed here. */
  preset: boolean;
  onPick: (student: PickedStudent | null) => void;
}
