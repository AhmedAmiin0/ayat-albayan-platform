import type { Conflict } from '@ab/schedule';
import type { ReactNode } from 'react';
import type { RescheduleFormProps } from '@/features/teaching/schedule/reschedule/RescheduleForm/RescheduleForm.types';

export interface MoveActionsProps {
  /** The clashes of the last send; the save hides while they show. */
  conflicts: Conflict[] | null;
  teacherTz: string;
  busy: boolean;
  onChangeSlot: () => void;
  onOverride: (reason: string) => void;
  back: Pick<RescheduleFormProps, 'onBack' | 'backLabel'>;
  /** The form's save, which sends it from outside the frame. */
  submit: ReactNode;
}
