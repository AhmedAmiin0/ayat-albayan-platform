import { t } from '@ab/web-kit';
import { staffWrites, useHrWrite } from '@/features/people/staff/api';
import { endedText } from '@/features/people/staff/records/StaffFilePage/EndedNote';
import type { UndoEndDialogProps } from './UndoEndDialog.types';

const F = t.hr.file;
const MESSAGES = { changed: F.changed.undo.replace('{button}', F.ending.undo) };

/** Takes back the end the dialog shows, and no other: after a refusal it shows the one of now. */
export function useUndoEndDialog({ person, onClose }: UndoEndDialogProps) {
  const undo = useHrWrite(staffWrites.undoEnd);
  const { id, version } = person;
  return {
    undo,
    end: endedText(person),
    messages: MESSAGES,
    onYes: () => undo.mutate({ id, version }, { onSuccess: onClose }),
  };
}
