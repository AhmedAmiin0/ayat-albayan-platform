import { EditStaffDialog } from '@/features/people/staff/records/StaffFilePage/EditStaffDialog';
import { EndWorkDialog } from '@/features/people/staff/records/StaffFilePage/EndWorkDialog';
import { RemoveFileDialog } from '@/features/people/staff/records/StaffFilePage/RemoveFileDialog';
import { UndoEndDialog } from '@/features/people/staff/records/StaffFilePage/UndoEndDialog';
import type { FileDialogsProps } from './FileDialogs.types';

/** The one dialog that is open over the file, if any. */
export function FileDialogs({ person, task, onClose, onRemoved }: FileDialogsProps) {
  return (
    <>
      {task === 'edit' && <EditStaffDialog person={person} onClose={onClose} />}
      {task === 'end' && <EndWorkDialog person={person} onClose={onClose} />}
      {task === 'undo' && <UndoEndDialog person={person} onClose={onClose} />}
      {task === 'remove' && (
        <RemoveFileDialog person={person} onClose={onClose} onRemoved={onRemoved} />
      )}
    </>
  );
}
