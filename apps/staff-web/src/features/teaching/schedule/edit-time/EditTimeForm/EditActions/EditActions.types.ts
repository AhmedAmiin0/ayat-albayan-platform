import type { Conflict } from '@ab/schedule';
import type { ReactNode } from 'react';
import type { HeldAlertProps } from '@/features/teaching/schedule/edit-time/EditTimeForm/HeldAlert/HeldAlert.types';

export interface EditActionsProps extends HeldAlertProps {
  conflicts: Conflict[] | null;
  teacherTz: string;
  busy: boolean;
  initialReason: string;
  studentNames: Record<string, string>;
  onChangeSlot: () => void;
  onOverride: (reason: string) => void;
  /** The form's save; hidden while a clash asks how to go on. */
  submit: ReactNode;
  onBack: () => void;
}
