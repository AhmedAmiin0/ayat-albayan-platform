import type { StudentListItemView } from '@ab/shared';

export interface WomanNeededRowProps {
  student: StudentListItemView;
  /** Absent for a viewer who may not change a teacher. */
  onChoose?: ((student: StudentListItemView) => void) | undefined;
}
