import type { ThreadStudentView } from '@ab/shared';

export interface StudentFoldProps {
  student: ThreadStudentView;
  /** The package's full lines are shown under the row. */
  open: boolean;
  onToggle: () => void;
}
