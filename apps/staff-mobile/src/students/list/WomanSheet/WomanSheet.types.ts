import type { StudentListItemView } from '@ab/shared';

export interface WomanSheetProps {
  choice: {
    /** The girl whose change of teacher is open. */
    girl: StudentListItemView | null;
    close: () => void;
    openFile: () => void;
  };
}
