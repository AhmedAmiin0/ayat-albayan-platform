import type { StudentRef } from '@ab/shared';

export interface SiblingRowProps {
  sibling: StudentRef;
  onMerge: (sibling: StudentRef) => void;
}
