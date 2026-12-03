import type { StudentRef, StudentLabel as PickedStudent } from '@ab/shared';

export interface PickedSiblingsProps {
  primary: PickedStudent;
  siblings: readonly StudentRef[];
  isPicked: (id: string) => boolean;
  onToggle: (sibling: StudentRef) => void;
}
