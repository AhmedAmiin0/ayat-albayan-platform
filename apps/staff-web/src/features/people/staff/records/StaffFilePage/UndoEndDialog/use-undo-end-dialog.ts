import { staffWrites, useHrWrite } from '@/features/people/staff/api';
import type { UndoEndDialogProps } from './UndoEndDialog.types';

export function useUndoEndDialog({ personId, onClose }: UndoEndDialogProps) {
  const undo = useHrWrite(staffWrites.undoEnd);
  return { undo, onYes: () => undo.mutate(personId, { onSuccess: onClose }) };
}
