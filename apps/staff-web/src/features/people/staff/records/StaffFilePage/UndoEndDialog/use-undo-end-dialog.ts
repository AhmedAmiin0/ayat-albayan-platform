import { t } from '@ab/web-kit';
import { staffWrites, useHrWrite } from '@/features/people/staff/api';
import { endedText } from '@/features/people/staff/records/StaffFilePage/EndedNote';
import { useKnownVersion } from '@/features/people/staff/records/StaffFilePage/use-known-version';
import type { UndoEndDialogProps } from './UndoEndDialog.types';

const F = t.hr.file;
const MESSAGES = { changed: F.changed.undo.replace('{button}', F.ending.undo) };

/** Takes back the end the dialog was opened on: after a refusal, the one that it shows by now. */
export function useUndoEndDialog({ person, onClose }: UndoEndDialogProps) {
  const undo = useHrWrite(staffWrites.undoEnd);
  const { known, moveOn } = useKnownVersion(person);
  return {
    undo,
    end: endedText(person),
    messages: MESSAGES,
    onYes: () =>
      undo.mutate({ id: person.id, version: known }, { onSuccess: onClose, onError: moveOn }),
  };
}
