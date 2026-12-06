import type { Conflict } from '@ab/schedule';
import type { ReactNode } from 'react';

export interface MoveActionsProps {
  /** The clashes of the last send; the save hides while they show. */
  conflicts: Conflict[] | null;
  teacherTz: string;
  busy: boolean;
  onChangeSlot: () => void;
  onOverride: (reason: string) => void;
  onBack: () => void;
  /** The form's save, which sends it from outside the frame. */
  submit: ReactNode;
}
