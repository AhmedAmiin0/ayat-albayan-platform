import type { StudentRef, StudentLabel as PickedStudent } from '@ab/shared';

export interface StudentStepProps {
  /** The student the wizard opened for; null when it opened without one. */
  primary: PickedStudent | null;
  /** The primary's siblings (same guardian): tick them for a group lesson. */
  siblings: readonly StudentRef[];
  picked: readonly PickedStudent[];
  onPicked: (students: PickedStudent[]) => void;
  /** Reopens the wizard for another student (their profile carries tz, program, siblings). */
  onOpenStudent: (id: string) => void;
  /** A makeup is for one student: no siblings to tick. */
  single?: boolean;
}
